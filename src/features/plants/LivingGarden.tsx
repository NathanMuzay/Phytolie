// "Jardin vivant": every active plant drawn as a living silhouette in a glass pot.
// - the water line in the pot shows how much of the watering interval is left,
// - thirsty plants droop and fade toward straw; watering makes them spring back up,
// - plants lean toward the pointer, lift on hover and open their sheet on press,
// - every plant fits in the bed and can be dragged anywhere; the arrangement is remembered.
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { plantDisplayName, daysUntil, dueDate, type Plant } from '../../shared/model';
import { night } from '../../shared/ui/appearance';
import { springs, useMotionEnabled } from '../../shared/ui/motion';
import { useReadableStyles } from '../../shared/ui/theme';
import { botanicalFor } from './botanical';

const web = Platform.OS === 'web';
const PLANT_WIDTH = 118;
const PLANT_HEIGHT = 252;
const TOP = 10;
const LAYOUT_KEY = 'phytolie.garden.layout.v1';
/** Plant centre (x) and top (y), as fractions of the free space in the bed. */
type Spot = { x: number; y: number };
type Shape = 'broad' | 'oval' | 'spiky' | 'frond';

function shapeOf(plant: Plant): Shape {
  const key = botanicalFor(plant.species).key;
  return key === 'monstera' ? 'broad' : key === 'ficus' ? 'oval' : key === 'aloe' ? 'spiky' : 'frond';
}
/** 0 = just watered, 1 = check due today, above 1 = overdue. */
function thirstOf(plant: Plant) {
  if (!plant.lastWatered) return 1;
  const left = daysUntil(dueDate(plant));
  const interval = Math.max(1, plant.interval || 7);
  return Math.max(0, Math.min(1.4, 1 - left / interval));
}
function hash(text: string) {
  let value = 7;
  for (const char of text) value = (value * 31 + char.charCodeAt(0)) % 997;
  return value;
}

export function LivingGarden({ plants, onOpen }: { plants: Plant[]; onOpen: (plant: Plant) => void }) {
  const styles = useReadableStyles(baseStyles);
  const enabled = useMotionEnabled();
  // Pointer x in the bed (pixels) and whether it is over the garden.
  const pointer = useRef(new Animated.Value(0)).current;
  const presence = useRef(new Animated.Value(0)).current;
  const [width, setWidth] = useState(0);
  const [spots, setSpots] = useState<Record<string, Spot>>({});
  useEffect(() => {
    AsyncStorage.getItem(LAYOUT_KEY).then(raw => {
      const value = raw ? JSON.parse(raw) : null;
      if (value && typeof value === 'object') setSpots(value);
    }).catch(() => {});
  }, []);
  const shown = plants.slice(0, 8);
  // Shrink plants until a sensible grid fits, so none is ever cut off.
  const scale = width ? Math.max(.6, Math.min(1, width / (Math.min(shown.length, 5) * PLANT_WIDTH))) : 1;
  const plantWidth = PLANT_WIDTH * scale, plantHeight = PLANT_HEIGHT * scale;
  const columns = Math.max(1, Math.min(shown.length, Math.floor(width / plantWidth)));
  const rows = Math.ceil(shown.length / columns);
  // Extra room above the plants leaves space to move them up and down the bed.
  const height = TOP + Math.max(rows * plantHeight * .82 + plantHeight * .18, plantHeight * 1.4);
  const freeX = Math.max(0, width - plantWidth), freeY = Math.max(0, height - TOP - plantHeight);
  function defaultSpot(index: number): Spot {
    const row = Math.floor(index / columns), inRow = Math.min(columns, shown.length - row * columns);
    const col = index % columns;
    const span = inRow * plantWidth, offset = (width - span) / 2;
    return { x: freeX ? (offset + col * plantWidth) / freeX : .5, y: rows > 1 ? row / (rows - 1) : 1 };
  }
  const custom = shown.some(plant => spots[plant.id]);
  function move(id: string, spot: Spot) {
    setSpots(previous => {
      const next = { ...previous, [id]: spot };
      AsyncStorage.setItem(LAYOUT_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }
  function resetLayout() {
    setSpots({});
    AsyncStorage.removeItem(LAYOUT_KEY).catch(() => {});
  }
  function follow(x: number | null) {
    if (!enabled) return;
    if (x !== null) Animated.spring(pointer, { toValue: x, tension: 30, friction: 10, useNativeDriver: false }).start();
    Animated.spring(presence, { toValue: x === null ? 0 : 1, tension: 30, friction: 10, useNativeDriver: false }).start();
  }
  const pointerProps = web ? {
    onMouseMove: (event: { clientX: number; currentTarget: { getBoundingClientRect: () => DOMRect } }) => follow(event.clientX - event.currentTarget.getBoundingClientRect().left),
    onMouseLeave: () => follow(null),
  } : {};
  if (!shown.length) return null;
  return <View style={styles.garden}>
    <View style={[styles.bed, { height }]} onLayout={event => setWidth(event.nativeEvent.layout.width)} {...pointerProps as object} accessibilityLabel="Jardin vivant : vos plantes. Faites glisser une plante pour la déplacer.">
      {width > 0 && shown.map((plant, index) => {
        const spot = spots[plant.id] ?? defaultSpot(index);
        const left = Math.max(0, Math.min(1, spot.x)) * freeX, top = TOP + Math.max(0, Math.min(1, spot.y)) * freeY;
        return <GardenPlant key={plant.id} plant={plant} index={index} pointer={pointer} presence={presence} onOpen={() => onOpen(plant)}
          left={left} top={top} scale={scale}
          onDrop={(x, y) => move(plant.id, { x: freeX ? Math.max(0, Math.min(1, x / freeX)) : .5, y: freeY ? Math.max(0, Math.min(1, (y - TOP) / freeY)) : 1 })} />;
      })}
    </View>
    <View style={styles.footer}>
      <Text style={styles.more}>{plants.length > shown.length ? `Et ${plants.length - shown.length} autre${plants.length - shown.length > 1 ? 's' : ''} dans votre herbier. ` : ''}Faites glisser une plante pour la déplacer.</Text>
      {custom && <Pressable accessibilityRole="button" onPress={resetLayout} style={styles.reset}><Text style={styles.resetText}>Réaligner</Text></Pressable>}
    </View>
  </View>;
}

function GardenPlant({ plant, index, pointer, presence, onOpen, left, top, scale, onDrop }: {
  plant: Plant; index: number; pointer: Animated.Value; presence: Animated.Value; onOpen: () => void;
  left: number; top: number; scale: number; onDrop: (left: number, top: number) => void;
}) {
  const styles = useReadableStyles(baseStyles);
  const enabled = useMotionEnabled();
  const shape = shapeOf(plant);
  const thirst = thirstOf(plant);
  const days = daysUntil(dueDate(plant));
  const size = Math.max(.75, Math.min(1.05, (plant.height || 40) / 50));
  const seed = hash(plant.id);
  const thirstValue = useRef(new Animated.Value(thirst)).current;
  const grow = useRef(new Animated.Value(enabled ? 0 : 1)).current;
  const hover = useRef(new Animated.Value(0)).current;
  const wiggle = useRef(new Animated.Value(0)).current;
  const sway = useRef(new Animated.Value(0)).current;
  const drag = useRef(new Animated.ValueXY()).current;
  const [dragging, setDragging] = useState(false);
  // The browser still sends a click when the mouse is released after a drag: ignore it.
  const draggedAt = useRef(0);
  // Picking a pot up lifts it and widens its shadow; putting it down ends on a small spring.
  const lift = useRef(new Animated.Value(0)).current;
  const raise = (up: boolean) => { if (enabled) Animated.spring(lift, { toValue: up ? 1 : 0, ...(up ? springs.snappy : springs.bouncy), useNativeDriver: false }).start(); };
  const place = useRef({ left, top, onDrop });
  place.current = { left, top, onDrop };
  // Dragging takes over from the press only once the pointer really moves, so a tap still opens the sheet.
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_event, gesture) => Math.abs(gesture.dx) + Math.abs(gesture.dy) > 6,
    onPanResponderGrant: () => { draggedAt.current = Date.now(); setDragging(true); raise(true); drag.setValue({ x: 0, y: 0 }); },
    onPanResponderMove: Animated.event([null, { dx: drag.x, dy: drag.y }], { useNativeDriver: false }),
    onPanResponderRelease: (_event, gesture) => {
      place.current.onDrop(place.current.left + gesture.dx, place.current.top + gesture.dy);
      draggedAt.current = Date.now(); drag.setValue({ x: 0, y: 0 }); setDragging(false); raise(false);
    },
    onPanResponderTerminate: () => { drag.setValue({ x: 0, y: 0 }); setDragging(false); raise(false); },
    onPanResponderTerminationRequest: () => false,
  })).current;
  useEffect(() => {
    // Watering animates the water line up and the leaves back up.
    if (enabled) Animated.spring(thirstValue, { toValue: thirst, tension: 40, friction: 9, useNativeDriver: false }).start();
    else thirstValue.setValue(thirst);
  }, [thirst, enabled]);
  useEffect(() => {
    if (!enabled) { grow.setValue(1); return; }
    Animated.spring(grow, { toValue: 1, ...springs.soft, delay: 250 + index * 110, useNativeDriver: false }).start();
    const ease = Easing.inOut(Easing.sin);
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(sway, { toValue: 1, duration: 2400 + (seed % 7) * 260, easing: ease, useNativeDriver: false }),
      Animated.timing(sway, { toValue: 0, duration: 2400 + (seed % 5) * 300, easing: ease, useNativeDriver: false }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [enabled]);
  const to = (value: Animated.Value, target: number) => enabled ? Animated.spring(value, { toValue: target, ...springs.snappy, useNativeDriver: false }).start() : value.setValue(0);
  // Moving without dragging: arrow keys on the web, accessibility actions everywhere.
  function nudge(dx: number, dy: number) {
    place.current.onDrop(place.current.left + dx, place.current.top + dy);
    if (enabled) { lift.setValue(.6); raise(false); }
  }
  const moves: Record<string, [number, number]> = { moveLeft: [-40, 0], moveRight: [40, 0], moveUp: [0, -30], moveDown: [0, 30] };
  const keys: Record<string, string> = { ArrowLeft: 'moveLeft', ArrowRight: 'moveRight', ArrowUp: 'moveUp', ArrowDown: 'moveDown' };
  function press() {
    if (Date.now() - draggedAt.current < 400) return;
    if (enabled) {
      wiggle.setValue(0);
      Animated.timing(wiggle, { toValue: 1, duration: 520, easing: Easing.out(Easing.quad), useNativeDriver: false }).start();
    }
    setTimeout(onOpen, enabled ? 220 : 0);
  }
  // Leans toward the pointer: up to 6 degrees, only while the pointer is over the garden.
  const centre = left + PLANT_WIDTH * scale / 2;
  const lean = Animated.multiply(presence, pointer.interpolate({ inputRange: [centre - 200, centre, centre + 200], outputRange: [-6, 0, 6], extrapolate: 'clamp' }))
    .interpolate({ inputRange: [-6, 6], outputRange: ['-6deg', '6deg'] });
  const swayAngle = sway.interpolate({ inputRange: [0, 1], outputRange: ['-1.6deg', '1.6deg'] });
  const wiggleAngle = wiggle.interpolate({ inputRange: [0, .2, .45, .7, 1], outputRange: ['0deg', '-7deg', '5deg', '-2deg', '0deg'] });
  const status = plant.archivedAt ? 'archivée' : days < 0 ? `à vérifier, ${Math.abs(days)} jour${Math.abs(days) > 1 ? 's' : ''} de retard` : days === 0 ? 'à vérifier aujourd’hui' : `vérification dans ${days} jour${days > 1 ? 's' : ''}`;
  const name = plantDisplayName(plant);
  // Hover is shown by the plant lifting, so the generic hover outline is skipped (focus outline stays).
  // Lower plants sit in front, like a real bed seen from slightly above; the dragged one floats over all.
  return <Animated.View {...pan.panHandlers} style={[styles.slot, { left, top, width: PLANT_WIDTH * scale, height: PLANT_HEIGHT * scale, zIndex: dragging ? 1000 : Math.round(top),
    transform: [{ translateX: drag.x }, { translateY: drag.y }] }, web && { cursor: dragging ? 'grabbing' : 'grab', userSelect: 'none', touchAction: 'none' } as object]}>
  <Pressable {...{ dataSet: { hover: 'lift' } } as object} accessibilityRole="button" accessibilityLabel={`Ouvrir ${name}, ${status}`} accessibilityHint="Flèches ou actions pour déplacer la plante" onPress={press}
    accessibilityActions={[{ name: 'moveLeft', label: 'Déplacer à gauche' }, { name: 'moveRight', label: 'Déplacer à droite' }, { name: 'moveUp', label: 'Déplacer vers le haut' }, { name: 'moveDown', label: 'Déplacer vers le bas' }]}
    onAccessibilityAction={event => { const move = moves[event.nativeEvent.actionName]; if (move) nudge(...move); }}
    {...{ onKeyDown: (event: { key: string; preventDefault: () => void }) => { const move = moves[keys[event.key]]; if (move) { event.preventDefault(); nudge(...move); } } } as object}
    onHoverIn={() => to(hover, 1)} onHoverOut={() => to(hover, 0)} onFocus={() => to(hover, 1)} onBlur={() => to(hover, 0)}
    style={[styles.plant, { transformOrigin: 'top left', transform: [{ scale }] }, dragging && { opacity: .92 }]}>
    <Animated.View style={[styles.shadow, web && { filter: 'blur(5px)' } as object, { opacity: lift.interpolate({ inputRange: [0, 1], outputRange: [.35, .6] }), transform: [{ scaleX: lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.55] }) }, { scaleY: lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.3] }) }] }]} />
    <Animated.View style={[styles.stage, { transform: [{ translateY: Animated.add(hover.interpolate({ inputRange: [0, 1], outputRange: [0, -8] }), lift.interpolate({ inputRange: [0, 1], outputRange: [0, -14] })) }, { scale: Animated.add(hover.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }), lift.interpolate({ inputRange: [0, 1], outputRange: [0, .06] })) }] }]}>
      <View style={[styles.glow, { opacity: days <= 0 ? .22 : .12, backgroundColor: days <= 0 ? night.thirsty : night.glow }, web && { filter: 'blur(26px)' } as object]} />
      <Animated.View style={[styles.foliage, { opacity: grow, transformOrigin: 'bottom', transform: [{ rotate: lean }, { rotate: swayAngle }, { rotate: wiggleAngle }, { scale: Animated.multiply(grow, size) }] }]}>
        <Foliage shape={shape} thirst={thirstValue} seed={seed} />
      </Animated.View>
      <GlassPot thirst={thirstValue} />
    </Animated.View>
    <Text numberOfLines={1} style={styles.name}>{name}</Text>
    <View style={styles.statusRow}><View style={[styles.dot, { backgroundColor: days <= 0 ? night.thirsty : night.water }]} /><Text numberOfLines={1} style={styles.status}>{days < 0 ? `${Math.abs(days)} j de retard` : days === 0 ? 'Aujourd’hui' : `Dans ${days} j`}</Text></View>
  </Pressable>
  </Animated.View>;
}

function leafColor(thirst: Animated.Value, base: string) {
  return thirst.interpolate({ inputRange: [0, .9, 1.6], outputRange: [base, base, night.thirsty] });
}

function Foliage({ shape, thirst, seed }: { shape: Shape; thirst: Animated.Value; seed: number }) {
  const styles = baseStyles;
  // Droop widens every angle as the plant gets thirsty.
  const droop = (angle: number) => thirst.interpolate({ inputRange: [0, .7, 1.4], outputRange: [`${angle}deg`, `${angle}deg`, `${angle * 1.55 + Math.sign(angle) * 8}deg`] });
  if (shape === 'spiky') {
    return <>{[-38, -24, -10, 4, 18, 32].map((angle, i) => {
      const height = 70 + ((seed + i * 13) % 34);
      return <Animated.View key={i} style={[styles.anchor, { height, transformOrigin: 'bottom', transform: [{ rotate: droop(angle + (i % 2 ? 3 : -3)) }] }]}>
        <Animated.View style={[styles.spike, { height, backgroundColor: leafColor(thirst, night.leaves[i % 2 ? 3 : 2]) }]} />
      </Animated.View>;
    })}</>;
  }
  if (shape === 'frond') {
    return <>{[-58, -32, -10, 12, 34, 56].map((angle, i) => {
      const height = 64 + ((seed + i * 17) % 30);
      return <Animated.View key={i} style={[styles.anchor, { height, transformOrigin: 'bottom', transform: [{ rotate: droop(angle) }] }]}>
        <View style={[styles.rachis, { height }]} />
        {[0, 1, 2, 3, 4, 5].map(j => <Animated.View key={j} style={[styles.leaflet, { bottom: 10 + j * (height - 14) / 6, left: j % 2 ? 1 : -15, width: 15 - j * 1.4, transform: [{ rotate: j % 2 ? '-28deg' : '28deg' }], backgroundColor: leafColor(thirst, night.leaves[3]) }]} />)}
      </Animated.View>;
    })}</>;
  }
  const leaves = shape === 'broad' ? [-52, -20, 14, 46] : [-40, -16, 6, 28, 48];
  return <>{leaves.map((angle, i) => {
    const stem = (shape === 'broad' ? 54 : 46) + ((seed + i * 11) % 28);
    const blade = shape === 'broad' ? 58 : 34;
    return <Animated.View key={i} style={[styles.anchor, { height: stem + blade * .7, transformOrigin: 'bottom', transform: [{ rotate: droop(angle) }] }]}>
      <View style={[styles.petiole, { height: stem }]} />
      <Animated.View style={[styles.blade, {
        width: blade, height: shape === 'broad' ? blade * .82 : blade * .58, marginLeft: -blade / 2, top: -blade * .25,
        borderRadius: blade / 2, borderTopLeftRadius: 4, borderBottomRightRadius: 4,
        backgroundColor: leafColor(thirst, night.leaves[(i + seed) % 3 + 1]),
      }]}>
        {shape === 'broad' && <View style={styles.split} />}
      </Animated.View>
    </Animated.View>;
  })}</>;
}

function GlassPot({ thirst }: { thirst: Animated.Value }) {
  const level = thirst.interpolate({ inputRange: [0, 1, 1.4], outputRange: ['78%', '8%', '4%'] });
  return <View style={baseStyles.pot}>
    <Animated.View style={[baseStyles.water, { height: level }]}><View style={baseStyles.surface} /></Animated.View>
    <View style={baseStyles.soil} />
    <View style={baseStyles.shine} />
  </View>;
}

const baseStyles = StyleSheet.create({
  garden: { gap: 8, flexShrink: 1, width: '100%' },
  bed: { width: '100%', position: 'relative' },
  slot: { position: 'absolute' },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 12, flexWrap: 'wrap' },
  more: { fontSize: 12, color: night.soft, textAlign: 'right', flexShrink: 1 },
  reset: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(234, 244, 239, .28)' },
  resetText: { fontSize: 12, color: night.text },
  plant: { width: PLANT_WIDTH, height: PLANT_HEIGHT, alignItems: 'center', gap: 4, paddingTop: 8 },
  shadow: { position: 'absolute', top: 192, left: (PLANT_WIDTH - 70) / 2, width: 70, height: 12, borderRadius: 6, backgroundColor: '#000' },
  stage: { width: PLANT_WIDTH, height: 200, alignItems: 'center', justifyContent: 'flex-end' },
  glow: { position: 'absolute', bottom: 34, width: 96, height: 96, borderRadius: 48 },
  foliage: { position: 'absolute', bottom: 52, width: 2, height: 2, alignItems: 'center' },
  anchor: { position: 'absolute', bottom: 0, width: 2, alignItems: 'center' },
  petiole: { position: 'absolute', bottom: 0, width: 2, borderRadius: 1, backgroundColor: night.leaves[1] },
  blade: { position: 'absolute', left: 1, overflow: 'hidden' },
  split: { position: 'absolute', left: '48%', top: '40%', width: 3, height: '60%', backgroundColor: night.base, opacity: .55 },
  spike: { width: 13, borderTopLeftRadius: 13, borderTopRightRadius: 13, borderBottomLeftRadius: 3, borderBottomRightRadius: 3 },
  rachis: { position: 'absolute', bottom: 0, width: 2, backgroundColor: night.leaves[1] },
  leaflet: { position: 'absolute', height: 7, borderRadius: 4 },
  pot: { width: 62, height: 56, borderBottomLeftRadius: 16, borderBottomRightRadius: 16, borderTopLeftRadius: 4, borderTopRightRadius: 4, borderWidth: 1, borderColor: 'rgba(234, 244, 239, .28)', backgroundColor: 'rgba(234, 244, 239, .06)', overflow: 'hidden', justifyContent: 'flex-end' },
  water: { width: '100%', backgroundColor: 'rgba(127, 211, 230, .45)' },
  surface: { height: 2, backgroundColor: night.water },
  soil: { position: 'absolute', top: 0, left: 0, right: 0, height: 9, backgroundColor: night.soil },
  shine: { position: 'absolute', top: 6, left: 7, width: 4, height: 30, borderRadius: 2, backgroundColor: 'rgba(255, 255, 255, .18)' },
  name: { maxWidth: PLANT_WIDTH - 8, fontSize: 13, fontWeight: '600', color: night.text, textAlign: 'center' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  status: { fontSize: 11, color: night.soft },
});
