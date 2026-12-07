// Plant carousel: cards snap to the centre; the centred card is full size and lit,
// its neighbours recede in depth (scale, tilt, dim) as you scroll, swipe or use the arrows.
// Pressing a side card brings it to the centre; pressing the centred card opens its sheet.
import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View, type ScrollViewInstance, type ViewInstance } from 'react-native';
import { daysUntil, dueDate, plantDisplayName, type Plant } from '../../shared/model';
import { springs, useMotionEnabled } from '../../shared/ui/motion';
import { fonts, palette, useReadableStyles } from '../../shared/ui/theme';
import { PlantVisual } from './PlantVisual';
import { rememberPortrait, takeReturning } from './portraitMorph';

const native = Platform.OS !== 'web';
const GAP = 20;

function statusOf(plant: Plant) {
  const days = daysUntil(dueDate(plant));
  if (plant.archivedAt) return { due: false, text: 'Archivée · ouvrir pour restaurer' };
  if (days < 0) return { due: true, text: `À vérifier · ${Math.abs(days)} j de retard` };
  if (days === 0) return { due: true, text: 'À vérifier aujourd’hui' };
  return { due: false, text: days === 1 ? 'Prochaine vérification demain' : `À vérifier dans ${days} jours` };
}

export function PlantCarousel({ plants, onOpen }: { plants: Plant[]; onOpen: (plant: Plant) => void }) {
  const styles = useReadableStyles(baseStyles);
  const enabled = useMotionEnabled();
  const scroll = useRef<ScrollViewInstance>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const [width, setWidth] = useState(0);
  // Coming back from a sheet: start on that plant and let its card settle into place.
  const [returning] = useState(() => { const id = takeReturning(); return id && plants.some(p => p.id === id) ? id : null; });
  const [index, setIndex] = useState(() => Math.max(0, plants.findIndex(p => p.id === returning)));
  const settle = useRef(new Animated.Value(returning && enabled ? 0 : 1)).current;
  const portraits = useRef<Record<string, ViewInstance | null>>({});
  const cardWidth = Math.max(220, Math.min(360, width * (width < 600 ? .78 : .34)));
  const step = cardWidth + GAP;
  const side = Math.max(0, (width - cardWidth) / 2);
  const current = Math.min(index, Math.max(0, plants.length - 1));
  useEffect(() => {
    if (!width) return;
    if (index > 0) requestAnimationFrame(() => scroll.current?.scrollTo({ x: index * step, animated: false }));
    if (returning && enabled) Animated.spring(settle, { toValue: 1, ...springs.soft, useNativeDriver: native }).start();
  }, [width > 0]);
  function open(plant: Plant) {
    const node = portraits.current[plant.id];
    if (!node || !enabled) { onOpen(plant); return; }
    node.measureInWindow((x, y, width, height) => { rememberPortrait(plant.id, { x, y, width, height }); onOpen(plant); });
  }
  useEffect(() => { if (index > plants.length - 1) go(Math.max(0, plants.length - 1), false); }, [plants.length]);
  function go(target: number, animated = enabled) {
    const next = Math.max(0, Math.min(plants.length - 1, target));
    setIndex(next);
    scroll.current?.scrollTo({ x: next * step, animated });
  }
  return <View style={styles.wrap} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
    {width > 0 && <Animated.ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false}
      snapToInterval={step} decelerationRate="fast" disableIntervalMomentum
      contentContainerStyle={{ paddingHorizontal: side, gap: GAP, paddingVertical: 18 }}
      scrollEventThrottle={16}
      onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
        useNativeDriver: native,
        listener: (event: { nativeEvent: { contentOffset: { x: number } } }) => {
          const next = Math.round(event.nativeEvent.contentOffset.x / step);
          if (next !== index && next >= 0 && next < plants.length) setIndex(next);
        },
      })}
      accessibilityLabel="Carrousel de vos plantes">
      {plants.map((plant, i) => {
        const range = [(i - 1) * step, i * step, (i + 1) * step];
        const status = statusOf(plant);
        const name = plantDisplayName(plant);
        const centred = i === current;
        return <Animated.View key={plant.id} style={[{ width: cardWidth }, enabled && {
          opacity: scrollX.interpolate({ inputRange: range, outputRange: [.45, 1, .45], extrapolate: 'clamp' }),
          transform: [
            { perspective: 1200 },
            { translateY: scrollX.interpolate({ inputRange: range, outputRange: [18, 0, 18], extrapolate: 'clamp' }) },
            { rotateY: scrollX.interpolate({ inputRange: range, outputRange: ['16deg', '0deg', '-16deg'], extrapolate: 'clamp' }) },
            { scale: scrollX.interpolate({ inputRange: range, outputRange: [.86, 1, .86], extrapolate: 'clamp' }) },
          ],
        }]}>
          <Pressable accessibilityRole="button"
            accessibilityLabel={centred ? `Ouvrir ${name}, ${plant.room}, ${status.text}` : `Afficher ${name} au centre du carrousel`}
            onPress={() => centred ? open(plant) : go(i)}
            style={({ pressed }) => [styles.card, centred && styles.cardCentred, pressed && { opacity: .9 }]}>
            <Animated.View ref={(node: ViewInstance | null) => { portraits.current[plant.id] = node; }} collapsable={false}
              style={plant.id === returning ? { opacity: settle, transform: [{ scale: settle.interpolate({ inputRange: [0, 1], outputRange: [1.12, 1] }) }] } : undefined}>
              <PlantVisual plant={plant} style={styles.photo} />
            </Animated.View>
            <View style={styles.copy}>
              <Text style={styles.room}>{plant.room}</Text>
              <Text numberOfLines={2} style={styles.name}>{name}</Text>
              {plant.species.trim() !== name && <Text numberOfLines={1} style={styles.species}>{plant.species}</Text>}
              <View style={[styles.status, status.due && styles.statusDue]}><View style={[styles.dot, status.due && styles.dotDue]} /><Text style={[styles.statusText, status.due && styles.statusDueText]}>{status.text}</Text></View>
            </View>
          </Pressable>
        </Animated.View>;
      })}
    </Animated.ScrollView>}
    {plants.length > 1 && <View style={styles.controls}>
      <Pressable accessibilityRole="button" accessibilityLabel="Plante précédente" disabled={current === 0} accessibilityState={{ disabled: current === 0 }} onPress={() => go(current - 1)} style={[styles.arrow, current === 0 && styles.arrowOff]}><Text style={styles.arrowText}>‹</Text></Pressable>
      <View style={styles.dots} accessible accessibilityLabel={`Plante ${current + 1} sur ${plants.length}`}>
        {plants.map((plant, i) => <Pressable key={plant.id} accessibilityElementsHidden importantForAccessibility="no" aria-hidden onPress={() => go(i)} style={styles.dotHit}><View style={[styles.pip, i === current && styles.pipOn]} /></Pressable>)}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Plante suivante" disabled={current === plants.length - 1} accessibilityState={{ disabled: current === plants.length - 1 }} onPress={() => go(current + 1)} style={[styles.arrow, current === plants.length - 1 && styles.arrowOff]}><Text style={styles.arrowText}>›</Text></Pressable>
    </View>}
  </View>;
}

const baseStyles = StyleSheet.create({
  wrap: { marginHorizontal: -8, gap: 6 },
  card: { overflow: 'hidden', borderRadius: 18, borderWidth: 1, borderColor: palette.sage, backgroundColor: palette.surface },
  cardCentred: { borderColor: palette.line, boxShadow: '0px 18px 48px rgba(0, 0, 0, .35), 0px 0px 0px 1px rgba(159, 220, 192, .08)' },
  photo: { aspectRatio: 4 / 3 },
  copy: { padding: 20, gap: 6 },
  room: { fontSize: 12, color: palette.olive },
  name: { fontFamily: fonts.editorial, fontSize: 26, fontWeight: '500', letterSpacing: -.8, color: palette.ink },
  species: { fontSize: 12, color: palette.muted },
  status: { marginTop: 8, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: palette.sage },
  statusDue: { backgroundColor: palette.paper, borderWidth: 1, borderColor: palette.terracotta },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: palette.dew },
  dotDue: { backgroundColor: palette.terracotta },
  statusText: { fontSize: 11, color: palette.olive },
  statusDueText: { color: palette.terracotta },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 },
  arrow: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: palette.line, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.surface },
  arrowOff: { opacity: .35 },
  arrowText: { fontSize: 24, lineHeight: 26, color: palette.ink },
  dots: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center', maxWidth: 260 },
  dotHit: { padding: 5 },
  pip: { width: 7, height: 7, borderRadius: 4, backgroundColor: palette.line },
  pipOn: { width: 22, backgroundColor: palette.olive },
});
