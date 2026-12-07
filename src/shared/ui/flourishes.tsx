// Small, moment-bound animations of the "Jardin de nuit" direction. Each one answers a
// person's action (a watering saved, a dose typed, a photo analysed, a first plant added)
// and has an immediate, motionless state when "Réduire les animations" is on.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { night } from './appearance';
import { GrowingPlant } from './GrowingPlant';
import { springs, useMotionEnabled } from './motion';
import { palette, useReadableStyles } from './theme';

const web = Platform.OS === 'web';
const native = !web;

/** Dew drop: when `trigger` changes (a new watering), a drop falls to the bottom of the
 * portrait it covers and a short ripple spreads, then fades. */
export function DewRipple({ trigger }: { trigger: string | null | undefined }) {
  const enabled = useMotionEnabled();
  const previous = useRef(trigger);
  const fall = useRef(new Animated.Value(0)).current;
  const ring = useRef(new Animated.Value(0)).current;
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (previous.current === trigger) return;
    previous.current = trigger;
    if (!enabled || !trigger) return;
    fall.setValue(0); ring.setValue(0); setPlaying(true);
    const animation = Animated.sequence([
      Animated.timing(fall, { toValue: 1, duration: 420, easing: Easing.in(Easing.quad), useNativeDriver: native }),
      Animated.timing(ring, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
    ]);
    animation.start(() => setPlaying(false));
    return () => animation.stop();
  }, [trigger, enabled]);
  if (!playing) return null;
  const ringStyle = (delay: number, size: number) => ({
    width: size, height: size * .28, marginLeft: -size / 2, borderRadius: size,
    opacity: ring.interpolate({ inputRange: [0, delay, delay + .1, 1], outputRange: [0, 0, .85, 0], extrapolate: 'clamp' }),
    transform: [{ scale: ring.interpolate({ inputRange: [delay, 1], outputRange: [.1, 1], extrapolate: 'clamp' }) }],
  });
  return <View pointerEvents="none" aria-hidden style={StyleSheet.absoluteFill}>
    <Animated.View style={[flourish.drop, {
      opacity: Animated.add(fall.interpolate({ inputRange: [0, .1, 1], outputRange: [0, 1, 1] }), ring.interpolate({ inputRange: [0, .05], outputRange: [0, -1], extrapolate: 'clamp' })),
      transform: [{ translateY: fall.interpolate({ inputRange: [0, 1], outputRange: [-160, 0] }) }, { scaleY: fall.interpolate({ inputRange: [0, .8, 1], outputRange: [.8, 1.25, 1] }) }, { rotate: '45deg' }],
    }]} />
    <Animated.View style={[flourish.ring, ringStyle(0, 160)]} />
    <Animated.View style={[flourish.ring, ringStyle(.18, 240)]} />
  </View>;
}

/** A vein grows, then the outline of a leaf draws around it: a light confirmation mark. */
export function LeafSketch({ size = 26 }: { size?: number }) {
  const enabled = useMotionEnabled();
  const vein = useRef(new Animated.Value(enabled ? 0 : 1)).current;
  const outline = useRef(new Animated.Value(enabled ? 0 : 1)).current;
  useEffect(() => {
    if (!enabled) { vein.setValue(1); outline.setValue(1); return; }
    const animation = Animated.sequence([
      Animated.timing(vein, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
      Animated.spring(outline, { toValue: 1, ...springs.bouncy, useNativeDriver: native }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [enabled]);
  return <View aria-hidden accessible={false} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <Animated.View style={[flourish.leafOutline, { width: size * .72, height: size * .72, borderTopLeftRadius: size, borderBottomRightRadius: size,
      opacity: outline, transform: [{ rotate: '45deg' }, { scale: outline.interpolate({ inputRange: [0, 1], outputRange: [.5, 1] }) }] }]} />
    <Animated.View style={[flourish.leafVein, { height: size * .9, transform: [{ rotate: '45deg' }, { scaleY: vein }] }]} />
  </View>;
}

/** A small glass whose water level follows the typed dose. The indicative dose is a
 * separate tick, so what was poured and what is advised are never confused. */
export function DoseGauge({ value, advised }: { value: number | null; advised?: number }) {
  const styles = useReadableStyles(gaugeStyles);
  const enabled = useMotionEnabled();
  const reference = Math.max(advised ?? 0, 100);
  const top = Math.max(reference * 2, value ?? 0);
  const max = top <= 500 ? 500 : Math.ceil(top / 500) * 500;
  const level = useRef(new Animated.Value(value ? value / max : 0)).current;
  const slosh = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const target = value && value > 0 ? Math.min(1, value / max) : 0;
    if (!enabled) { level.setValue(target); return; }
    slosh.setValue(1);
    Animated.parallel([
      Animated.spring(level, { toValue: target, ...springs.soft, useNativeDriver: false }),
      Animated.spring(slosh, { toValue: 0, tension: 120, friction: 4, useNativeDriver: false }),
    ]).start();
  }, [value, max, enabled]);
  return <View style={styles.row} aria-hidden accessible={false}>
    <View style={styles.glass}>
      <Animated.View style={[styles.water, { height: level.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]}>
        <Animated.View style={[styles.surface, { transform: [{ rotate: slosh.interpolate({ inputRange: [-1, 1], outputRange: ['-9deg', '9deg'] }) }] }]} />
      </Animated.View>
      {!!advised && <View style={[styles.tick, { bottom: `${Math.min(100, advised / max * 100)}%` }]} />}
    </View>
    <View style={styles.scale}>
      <Text style={styles.label}>{max} ml</Text>
      {!!advised && <Text style={styles.advised}>— dose indicative {advised} ml</Text>}
      <Text style={styles.label}>0</Text>
    </View>
  </View>;
}
const gaugeStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'stretch', gap: 10, marginTop: 4 },
  glass: { width: 38, height: 64, borderWidth: 1, borderColor: palette.line, borderTopWidth: 0, borderBottomLeftRadius: 9, borderBottomRightRadius: 9, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: palette.paper },
  water: { width: '100%', backgroundColor: 'rgba(127, 211, 230, .42)' },
  surface: { position: 'absolute', top: -1, left: -4, right: -4, height: 3, backgroundColor: night.water },
  tick: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: palette.terracotta },
  scale: { justifyContent: 'space-between' },
  label: { fontSize: 10, color: palette.muted },
  advised: { fontSize: 10, color: palette.terracotta },
});

/** Greenhouse ray: a soft beam crossing one corner of the canopy, breathing very slowly. */
export function GreenhouseRay({ strength = 1 }: { strength?: number }) {
  const enabled = useMotionEnabled();
  const breath = useRef(new Animated.Value(.5)).current;
  useEffect(() => {
    if (!enabled) { breath.setValue(.5); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(breath, { toValue: 1, duration: 7000, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
      Animated.timing(breath, { toValue: 0, duration: 7000, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [enabled]);
  const beam = (width: number, offset: number, alpha: number) => <Animated.View style={[flourish.beam, { width, right: offset, opacity: breath.interpolate({ inputRange: [0, 1], outputRange: [alpha * .55 * strength, alpha * strength] }),
    transform: [{ rotate: '28deg' }, { translateX: breath.interpolate({ inputRange: [0, 1], outputRange: [-14, 14] }) }] },
    web ? { backgroundImage: 'linear-gradient(180deg, rgba(234, 244, 239, .55), rgba(159, 216, 196, .18) 55%, rgba(159, 216, 196, 0))', filter: 'blur(14px)' } as object : { backgroundColor: 'rgba(234, 244, 239, .12)' }]} />;
  return <View pointerEvents="none" aria-hidden style={flourish.rayBox}>
    {beam(120, 120, .55)}
    {beam(54, 40, .4)}
  </View>;
}

/** Photo frame whose corners close in while a photo is analysed, then settle when it ends. */
export function RefineFrame({ active, children, style }: { active: boolean; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const enabled = useMotionEnabled();
  const squeeze = useRef(new Animated.Value(0)).current;
  const shown = useRef(new Animated.Value(active ? 1 : 0)).current;
  useEffect(() => {
    if (!enabled) { squeeze.setValue(active ? .5 : 0); shown.setValue(active ? 1 : 0); return; }
    if (!active) {
      Animated.parallel([
        Animated.spring(squeeze, { toValue: 0, ...springs.bouncy, useNativeDriver: false }),
        Animated.timing(shown, { toValue: 0, duration: 700, delay: 350, useNativeDriver: false }),
      ]).start();
      return;
    }
    shown.setValue(1);
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(squeeze, { toValue: 1, duration: 650, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }),
      Animated.timing(squeeze, { toValue: .35, duration: 650, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [active, enabled]);
  const inset = squeeze.interpolate({ inputRange: [0, 1], outputRange: [6, 26] });
  const corner = (vertical: 'top' | 'bottom', horizontal: 'left' | 'right') => <Animated.View key={vertical + horizontal} style={[flourish.corner, {
    [vertical]: inset, [horizontal]: inset,
    [`border${vertical === 'top' ? 'Top' : 'Bottom'}Width`]: 2, [`border${horizontal === 'left' ? 'Left' : 'Right'}Width`]: 2,
  } as object]} />;
  return <View style={style}>
    {children}
    <Animated.View pointerEvents="none" aria-hidden style={[StyleSheet.absoluteFill, { opacity: shown }]}>
      {corner('top', 'left')}{corner('top', 'right')}{corner('bottom', 'left')}{corner('bottom', 'right')}
    </Animated.View>
  </View>;
}

/** First plant added: a seedling rises from its pot under a glass cloche and opens two leaves. */
export function SproutCloche({ name, onDone }: { name: string; onDone: () => void }) {
  const styles = useReadableStyles(clocheStyles);
  const enabled = useMotionEnabled();
  const [progress, setProgress] = useState(enabled ? 0 : .42);
  const enter = useRef(new Animated.Value(enabled ? 0 : 1)).current;
  useEffect(() => {
    if (!enabled) return;
    Animated.spring(enter, { toValue: 1, ...springs.soft, useNativeDriver: native }).start();
    const timers = [setTimeout(() => setProgress(.18), 450), setTimeout(() => setProgress(.3), 1100), setTimeout(() => setProgress(.42), 1700), setTimeout(onDone, 6500)];
    return () => timers.forEach(clearTimeout);
  }, [enabled]);
  return <Animated.View style={[styles.backdrop, web && { position: 'fixed' } as object, { opacity: enter }]}>
    <Animated.View accessibilityViewIsModal accessibilityLiveRegion="polite" style={[styles.card, { transform: [{ scale: enter.interpolate({ inputRange: [0, 1], outputRange: [.92, 1] }) }] }]}>
      <View style={styles.stage}>
        <View style={[styles.dome, web && { backgroundImage: 'linear-gradient(120deg, rgba(234, 244, 239, .14), rgba(234, 244, 239, .02) 45%)' } as object]} />
        <View style={styles.plant}><GrowingPlant progress={progress} height={190} /></View>
        <View style={styles.shine} />
      </View>
      <Text style={styles.title}>Votre jardin commence.</Text>
      <Text style={styles.body}>{name} est la première plante de votre herbier.</Text>
      <Pressable accessibilityRole="button" onPress={onDone} style={styles.button}><Text style={styles.buttonText}>Voir mon jardin</Text></Pressable>
    </Animated.View>
  </Animated.View>;
}
const clocheStyles = StyleSheet.create({
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 2000, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: 'rgba(5, 13, 10, .72)' },
  card: { width: '100%', maxWidth: 360, alignItems: 'center', gap: 10, padding: 28, borderRadius: 24, borderWidth: 1, borderColor: palette.line, backgroundColor: night.base },
  stage: { width: 200, height: 230, alignItems: 'center', justifyContent: 'flex-end', marginBottom: 6 },
  dome: { position: 'absolute', bottom: 0, width: 190, height: 220, borderTopLeftRadius: 95, borderTopRightRadius: 95, borderBottomLeftRadius: 8, borderBottomRightRadius: 8, borderWidth: 1, borderColor: 'rgba(234, 244, 239, .32)' },
  plant: { width: 160, alignItems: 'center' },
  shine: { position: 'absolute', top: 34, left: 38, width: 5, height: 70, borderRadius: 3, backgroundColor: 'rgba(255, 255, 255, .16)', transform: [{ rotate: '-18deg' }] },
  title: { fontSize: 24, fontWeight: '500', color: night.text, textAlign: 'center' },
  body: { fontSize: 14, color: night.soft, textAlign: 'center' },
  button: { marginTop: 8, paddingHorizontal: 18, paddingVertical: 11, borderRadius: 10, backgroundColor: palette.olive },
  buttonText: { fontSize: 14, fontWeight: '600', color: palette.onTerracotta },
});

const flourish = StyleSheet.create({
  drop: { position: 'absolute', left: '50%', bottom: 14, width: 12, height: 12, marginLeft: -6, borderRadius: 7, borderTopLeftRadius: 1, backgroundColor: night.water },
  ring: { position: 'absolute', left: '50%', bottom: 10, borderWidth: 1.5, borderColor: night.water },
  leafOutline: { position: 'absolute', borderWidth: 1.5, borderColor: palette.olive, backgroundColor: 'rgba(159, 220, 192, .16)' },
  leafVein: { position: 'absolute', width: 1.5, borderRadius: 1, backgroundColor: palette.olive, transformOrigin: 'bottom' },
  rayBox: { position: 'absolute', top: 0, right: 0, width: '55%', height: '100%', overflow: 'hidden' },
  beam: { position: 'absolute', top: '-30%', height: '160%' },
  corner: { position: 'absolute', width: 22, height: 22, borderColor: night.water, borderRadius: 3 },
});
