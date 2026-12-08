// "Mes plantes": the plant list on one side, the chosen plant on a large night card on the
// other, with its next watering, the water left until then, and its key readings.
// Same composition as the app preview on the landing page.
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type ViewInstance } from 'react-native';
import { ActionButton } from '../../shared/ui/ActionButton';
import { night } from '../../shared/ui/appearance';
import { Reveal, useMotionEnabled } from '../../shared/ui/motion';
import { useWaterSplash } from '../../shared/ui/WaterSplash';
import { fonts, useReadableStyles } from '../../shared/ui/theme';
import { daysUntil, dueDate, plantDisplayName, sortPlantsByUrgency, type Plant } from '../../shared/model';
import { wateringPlan } from './irrigation';
import { PlantVisual } from './PlantVisual';

const amber = '#F0B37E';

export function dueLabel(days: number) {
  if (days < -1) return `En retard de ${-days} jours`;
  if (days === -1) return 'En retard d’un jour';
  if (days === 0) return 'Aujourd’hui';
  if (days === 1) return 'Demain';
  return `Dans ${days} jours`;
}
function nextWateringTitle(days: number) {
  if (days < 0) return 'Arrosage à vérifier dès maintenant';
  if (days === 0) return 'Arrosage à vérifier aujourd’hui';
  if (days === 1) return 'Prochain arrosage demain';
  return `Prochain arrosage dans ${days} jours`;
}
const exposureLabel = { shade: 'Mi-ombre', indirect: 'Lumière vive indirecte', sun: 'Plein soleil' } as const;

export function MyPlantsScreen({ plants, disabled, watering, onOpen, onWater, onAdd }: {
  plants: Plant[]; disabled: boolean; watering?: string;
  onOpen: (plant: Plant) => void; onWater: (plant: Plant) => void; onAdd: () => void;
}) {
  const styles = useReadableStyles(baseStyles);
  const { width } = useWindowDimensions();
  const wide = width >= 860;
  const active = sortPlantsByUrgency(plants.filter(plant => !plant.archivedAt));
  const [chosenId, setChosenId] = useState<string>();
  const chosen = active.find(plant => plant.id === chosenId) ?? active[0];
  const motion = useMotionEnabled();
  const splash = useWaterSplash();
  const gauge = useRef<ViewInstance>(null);
  // The selection is pinned: watering re-sorts the list, but the card stays on its plant.
  useEffect(() => { if (chosen && chosen.id !== chosenId) setChosenId(chosen.id); }, [chosen?.id]);

  const days = chosen ? daysUntil(dueDate(chosen)) : 0;
  const plan = chosen ? wateringPlan(chosen) : null;
  const reserve = plan ? Math.min(Math.max(days / Math.max(plan.interval, 1), 0), 1) : 0;
  const fill = useRef(new Animated.Value(reserve)).current;
  const raining = useRef(false);
  const [settled, setSettled] = useState(0);
  useEffect(() => { if (!raining.current) fill.setValue(reserve); }, [reserve, chosen?.id, settled]);

  // Rain falls onto the water gauge; each drop that lands tops it up a little.
  function water(plant: Plant) {
    setChosenId(plant.id);
    const start = reserve;
    onWater(plant);
    if (!motion || !gauge.current) return;
    raining.current = true;
    gauge.current.measureInWindow((x, y, gaugeWidth) => {
      splash({ target: { x, y: y + 3, width: gaugeWidth }, onDrop: (landed, total) => {
        Animated.timing(fill, { toValue: start + (1 - start) * landed / total, duration: 180, easing: Easing.out(Easing.quad), useNativeDriver: false }).start();
        if (landed === total) setTimeout(() => { raining.current = false; setSettled(value => value + 1); }, 400);
      } });
    });
  }

  if (!chosen) return <View style={[styles.panel, styles.empty]}>
    <Text accessibilityRole="header" style={styles.emptyTitle}>Aucune plante pour l’instant</Text>
    <Text style={styles.soft}>Ajoutez votre première plante : elle apparaîtra ici avec son prochain arrosage.</Text>
    <ActionButton title="Ajouter une plante" onDark onPress={onAdd} />
  </View>;

  const chips = [
    plan && plan.amount > 0 ? `${plan.amount} ml` : null,
    chosen.irrigation ? exposureLabel[chosen.irrigation.exposure] : null,
    Number.isFinite(chosen.temperature) ? `${Math.round(chosen.temperature)} °C` : null,
  ].filter(Boolean) as string[];

  const list = active.map(plant => {
    const left = daysUntil(dueDate(plant));
    const selected = plant.id === chosen.id;
    return <Pressable key={plant.id} accessibilityRole="button" aria-current={selected ? 'true' : undefined} accessibilityState={{ selected }}
      accessibilityLabel={`${plantDisplayName(plant)}, arrosage ${dueLabel(left).toLowerCase()}`} onPress={() => setChosenId(plant.id)}
      style={({ pressed }) => [styles.row, !wide && styles.rowCompact, selected && styles.rowActive, pressed && { opacity: .75 }]}>
      <View style={[styles.dot, { backgroundColor: left <= 0 ? amber : night.glow }]} />
      <View style={styles.rowCopy}>
        <Text numberOfLines={1} style={styles.rowName}>{plantDisplayName(plant)}</Text>
        <Text numberOfLines={1} style={[styles.rowDue, left <= 0 && { color: amber }]}>{dueLabel(left)}</Text>
      </View>
    </Pressable>;
  });

  return <View style={styles.panel}>
    <View style={styles.bar}>
      <Text accessibilityRole="header" style={styles.title}>Mes plantes</Text>
      <Text style={styles.count}>{active.length} plante{active.length > 1 ? 's' : ''}</Text>
    </View>
    <View style={[styles.body, !wide && styles.bodyNarrow]}>
      {wide
        ? <ScrollView style={styles.list} contentContainerStyle={{ gap: 6 }}>{list}<AddRow onAdd={onAdd} /></ScrollView>
        : <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>{list}<AddRow onAdd={onAdd} compact /></ScrollView>}
      <Reveal key={chosen.id} distance={8} scale={.99} style={[styles.card, { minHeight: wide ? 440 : 400 }]}>
        <View aria-hidden style={styles.visual}>
          <PlantVisual plant={chosen} style={[styles.visualFrame, { height: wide ? 440 : 400 }]} />
        </View>
        <View style={styles.cardShade} pointerEvents="none" />
        <View style={styles.cardCopy}>
          <Text style={styles.eyebrow}>{[chosen.species, chosen.room].filter(Boolean).join(' · ')}</Text>
          <Text accessibilityRole="header" style={styles.cardTitle}>{nextWateringTitle(days)}</Text>
          <View accessibilityRole="progressbar" accessibilityLabel="Réserve d’eau estimée jusqu’au prochain arrosage" accessibilityValue={{ min: 0, max: 100, now: Math.round(reserve * 100) }} ref={gauge} style={styles.gauge}>
            <Animated.View style={[styles.gaugeFill, { width: fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }), backgroundColor: days <= 0 && !raining.current ? amber : night.water }]} />
          </View>
          {!!chips.length && <View style={styles.chips}>{chips.map(chip => <Text key={chip} style={styles.chip}>{chip}</Text>)}</View>}
          <View style={styles.actions}>
            <ActionButton title={watering === chosen.id ? 'Enregistrement…' : 'J’ai arrosé'} onDark pending={watering === chosen.id} disabled={disabled} onPress={() => water(chosen)} />
            <ActionButton title="Ouvrir la fiche" onDark secondary onPress={() => onOpen(chosen)} />
          </View>
        </View>
      </Reveal>
    </View>
  </View>;
}

function AddRow({ onAdd, compact = false }: { onAdd: () => void; compact?: boolean }) {
  const styles = useReadableStyles(baseStyles);
  return <Pressable accessibilityRole="button" onPress={onAdd} style={({ pressed }) => [styles.row, styles.addRow, compact && styles.rowCompact, pressed && { opacity: .75 }]}>
    <Text style={styles.addText}>+ Ajouter une plante</Text>
  </Pressable>;
}

const baseStyles = StyleSheet.create({
  panel: { borderRadius: 22, borderWidth: 1, borderColor: 'rgba(159, 216, 196, .22)', backgroundColor: night.deep, padding: 14, gap: 14, boxShadow: '0px 30px 90px rgba(0, 0, 0, .35)' } as object,
  bar: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, paddingHorizontal: 8, paddingTop: 4 },
  title: { fontFamily: fonts.editorial, fontSize: 22, fontWeight: '600', color: night.text, letterSpacing: -.4 },
  count: { fontSize: 13, color: night.soft },
  body: { flexDirection: 'row', gap: 14 },
  bodyNarrow: { flexDirection: 'column' },
  list: { width: 250, flexGrow: 0, maxHeight: 440 },
  strip: { gap: 6, paddingRight: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 12, minHeight: 56 },
  rowCompact: { minWidth: 150, maxWidth: 220 },
  rowActive: { backgroundColor: 'rgba(159, 216, 196, .1)' },
  dot: { width: 9, height: 9, borderRadius: 5 },
  rowCopy: { flex: 1, minWidth: 0, gap: 2 },
  rowName: { fontSize: 15, fontWeight: '600', color: night.text },
  rowDue: { fontSize: 13, color: night.soft },
  addRow: { borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(159, 216, 196, .3)', justifyContent: 'center' },
  addText: { fontSize: 14, color: night.glow, fontWeight: '600' },
  card: { flex: 1, minWidth: 0, borderRadius: 16, overflow: 'hidden', backgroundColor: night.base, justifyContent: 'flex-end' },
  visual: { position: 'absolute', top: 0, bottom: 0, right: 0, width: '68%' },
  visualFrame: { aspectRatio: undefined, width: '100%', backgroundColor: 'transparent' },
  cardShade: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, ...(Platform.OS === 'web'
    ? { backgroundImage: 'linear-gradient(90deg, rgba(14,34,25,.96) 0%, rgba(14,34,25,.6) 45%, rgba(14,34,25,0) 75%), linear-gradient(180deg, rgba(7,21,16,0) 40%, rgba(7,21,16,.85) 100%)' }
    : { backgroundColor: 'rgba(7, 21, 16, .45)' }) } as object,
  cardCopy: { gap: 12, padding: 24, maxWidth: 560 },
  eyebrow: { fontSize: 13, color: night.soft },
  cardTitle: { fontFamily: fonts.editorial, fontSize: 32, lineHeight: 38, color: night.text, letterSpacing: -.8 },
  gauge: { height: 6, borderRadius: 3, backgroundColor: 'rgba(234, 244, 239, .16)', overflow: 'hidden', maxWidth: 340 },
  gaugeFill: { height: '100%', borderRadius: 3 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { fontSize: 13, color: night.text, borderWidth: 1, borderColor: 'rgba(234, 244, 239, .28)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6 },
  empty: { alignItems: 'flex-start', padding: 28, gap: 14 },
  emptyTitle: { fontFamily: fonts.editorial, fontSize: 28, color: night.text },
  soft: { fontSize: 15, lineHeight: 23, color: night.soft },
});
