import { useRef, useState, type ReactNode } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View, type ViewInstance } from 'react-native';
import { useAccessibility } from '../../shared/accessibility/AccessibilityProvider';
import { plantDisplayName, daysUntil, type Caretaker, type Plant } from '../../shared/model';
import { DisclosureMark } from '../../shared/ui/DisclosureMark';
import { ActionButton } from '../../shared/ui/ActionButton';
import { fonts, palette, space, useReadableStyles } from '../../shared/ui/theme';
import { ExposureDetails } from '../home/HomeScreen';
import { estimatePlacement, type HomePlan } from '../home/home';
import { LightSummary } from '../light/LightMeasure';
import { botanicalLabel, preferredPhotoMode } from './botanical';
import { wateringPlan } from './irrigation';
import { CareJournal } from './CareJournal';
import { currentSubstrate } from './careRecords';
import { PlantVisual } from './PlantVisual';
import { CountUp, Reveal, SplitHeading, springs, useMotionEnabled } from '../../shared/ui/motion';
import { DewRipple } from '../../shared/ui/flourishes';
import { takePortrait } from './portraitMorph';

/** Grows the sheet's photo out of the carousel portrait that was tapped (FLIP). */
function MorphPortrait({ id, children, onDone }: { id: string; children: ReactNode; onDone: () => void }) {
  const enabled = useMotionEnabled();
  const [origin] = useState(() => { const rect = takePortrait(id); return enabled ? rect : null; });
  const progress = useRef(new Animated.Value(origin ? 0 : 1)).current;
  const [delta, setDelta] = useState<{ dx: number; dy: number; sx: number; sy: number } | null>(null);
  const node = useRef<ViewInstance>(null);
  function measure() {
    if (!origin || delta) { if (!origin) onDone(); return; }
    node.current?.measureInWindow((x, y, width, height) => {
      if (!width || !height) { onDone(); return; }
      setDelta({ dx: origin.x + origin.width / 2 - (x + width / 2), dy: origin.y + origin.height / 2 - (y + height / 2), sx: origin.width / width, sy: origin.height / height });
      Animated.spring(progress, { toValue: 1, ...springs.soft, useNativeDriver: false }).start(() => onDone());
    });
  }
  const from = (value: number, rest: number) => progress.interpolate({ inputRange: [0, 1], outputRange: [value, rest] });
  return <Animated.View ref={node} collapsable={false} onLayout={measure} style={origin ? delta ? { zIndex: 10, transform: [
    { translateX: from(delta.dx, 0) }, { translateY: from(delta.dy, 0) }, { scaleX: from(delta.sx, 1) }, { scaleY: from(delta.sy, 1) },
  ] } : { opacity: 0 } : undefined}>{children}</Animated.View>;
}
import { wateringTolerance } from './tolerance';

const dateLabel = (date: Date) => date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', ...(date.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) });
const fullDate = (value: string) => new Date(value).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
type Props = {
  plant: Plant;
  home?: HomePlan;
  caretaker?: Caretaker;
  disabled: boolean;
  pendingCare?: 'water' | 'moist' | 'dry';
  onBack: () => void;
  onEdit: () => void;
  onPlan: () => void;
  onCaretaker: () => void;
  onWatered: () => void;
  onObserve: (moisture: 'dry' | 'moist') => void;
  onDelete: () => void;
  onArchive: () => void;
  onSavePlant: (next: Plant, message: string) => Promise<boolean>;
};

function DetailSection({ title, summary, children }: { title: string; summary: string; children: ReactNode }) {
  const styles = useReadableStyles(baseStyles);
  const [expanded, setExpanded] = useState(false);
  return <View style={styles.detailSection}>
    <Pressable accessibilityRole="button" accessibilityLabel={title} aria-expanded={expanded} accessibilityState={{ expanded }} onPress={() => setExpanded(value => !value)}
      style={({ pressed }) => [styles.disclosure, pressed && { opacity: .65 }]}>
      <View style={styles.disclosureCopy}><Text style={styles.disclosureTitle}>{title}</Text><Text style={styles.small}>{summary}</Text></View>
      <DisclosureMark expanded={expanded} style={styles.disclosureMark} />
    </Pressable>
    {expanded && <Reveal distance={8} blur={false}><View style={styles.disclosureContent}>{children}</View></Reveal>}
  </View>;
}
function Fact({ label, value }: { label: string; value: string }) {
  const styles = useReadableStyles(baseStyles);
  return <View style={styles.fact}><Text style={styles.small}>{label}</Text><Text style={styles.factValue}>{value}</Text></View>;
}

export function PlantDetailScreen({ plant, home, caretaker, disabled, pendingCare, onBack, onEdit, onPlan, onCaretaker, onWatered, onObserve, onDelete, onArchive, onSavePlant }: Props) {
  const styles = useReadableStyles(baseStyles);
  const { width } = useWindowDimensions();
  const { settings } = useAccessibility();
  const twoColumns = Platform.OS === 'web' && width >= 1000 && settings.textScale < 1.5;
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [morphing, setMorphing] = useState(true);
  const plan = wateringPlan(plant);
  const tolerance = wateringTolerance(plant);
  const days = daysUntil(plan.nextCheck);
  const wateredToday = !!plant.lastWatered && daysUntil(new Date(plant.lastWatered)) === 0;
  const exposure = home && plant.position ? estimatePlacement(home, plant.position, plant.species) : null;
  const lightSummary = exposure?.score != null ? `Compatibilité estimée : ${exposure.score}/100` : plant.lightReading ? 'Un relevé de lumière enregistré' : 'Estimation à compléter';
  const photoLabel = preferredPhotoMode(plant) === 'personal' ? 'Votre photo personnelle' : botanicalLabel(plant).replace(`${plant.species} · `, '');
  const identity = <View style={styles.identity}>
    <View style={styles.roomChip}><Text style={styles.roomText}>{plant.room}</Text></View>
    <SplitHeading text={plantDisplayName(plant)} style={styles.title} delay={120} />
    {plant.species.trim().toLocaleLowerCase('fr') !== plantDisplayName(plant).toLocaleLowerCase('fr') && <Text style={styles.species}>{plant.species}</Text>}
  </View>;
  return <View style={styles.screen}>
    <View style={styles.toolbar}>
      <Pressable accessibilityRole="button" onPress={onBack} style={styles.back}><Text style={styles.backText}>← Mes plantes</Text></Pressable>
      <ActionButton title="Modifier la fiche" secondary disabled={disabled} onPress={onEdit} />
    </View>
    {plant.archivedAt && <View style={styles.note}><Text style={styles.body}>Plante archivée le {fullDate(plant.archivedAt)}. Historique conservé ; soins, rappels et accès des invités suspendus.</Text><ActionButton title="Restaurer cette plante" disabled={disabled} onPress={onArchive} /></View>}
    {!twoColumns && identity}
    <View style={[styles.hero, twoColumns && styles.heroWide, morphing && { overflow: 'visible' }]}>
      <View style={[styles.photoPanel, twoColumns && styles.photoWide]}><MorphPortrait id={plant.id} onDone={() => setMorphing(false)}><View><PlantVisual plant={plant} reveal credit style={{ height: twoColumns ? 330 : 200, aspectRatio: undefined }} /><DewRipple trigger={plant.lastWatered} /></View></MorphPortrait><Text style={styles.photoLabel}>{photoLabel}</Text></View>
      <View style={[styles.heroCopy, twoColumns && styles.heroCopyWide]}>
        {twoColumns && identity}
        <View style={styles.nextCare}>{!plant.archivedAt && <>
          <View style={styles.careHeading}><Text style={styles.eyebrow}>Prochaine vérification</Text><Text style={[styles.status, days <= 0 && styles.statusDue]}>{days < 0 ? `Retard de ${Math.abs(days)} j` : days === 0 ? 'Aujourd’hui' : days === 1 ? 'Demain' : `Dans ${days} jours`}</Text></View>
          <Text style={styles.careDate}>{dateLabel(plan.nextCheck)}</Text>
          <Text style={styles.body}>{plan.instruction}</Text>
          {plan.amount > 0 && <Text style={styles.dose}>{plan.amount} ml indicatifs · seulement si le terreau a besoin d’eau</Text>}
        </>}</View>
        {!plant.archivedAt && <View style={[styles.actions, !twoColumns && { flexDirection: 'column', flexWrap: 'nowrap', width: '100%' }]}>
          <ActionButton pending={pendingCare === 'water'} title={pendingCare === 'water' ? 'Enregistrement…' : wateredToday ? 'Arrosage enregistré aujourd’hui' : 'J’ai arrosé'} fullWidth={!twoColumns} disabled={disabled || wateredToday} onPress={onWatered} />
          <ActionButton pending={pendingCare === 'moist'} title={pendingCare === 'moist' ? 'Enregistrement…' : 'Terreau encore humide'} secondary fullWidth={!twoColumns} disabled={disabled} onPress={() => onObserve('moist')} />
        </View>}
        <Text style={styles.small}>{plant.lastWatered ? `Dernier arrosage : ${fullDate(plant.lastWatered)}` : 'Aucun arrosage enregistré pour le moment.'}</Text>
      </View>
    </View>
    <View style={styles.stats}>
      {[
        ['Hauteur', plant.height, 'cm'], ['Diamètre du pot', plant.pot, 'cm'], ['Température', plant.temperature, '°C'],
      ].map(([label, value, unit], index) => <Reveal key={label} index={index} delay={180} style={[styles.stat, settings.textScale >= 1.5 && { minWidth: 180 }]}><Text style={styles.small}>{label}</Text><Text style={styles.statValue}><CountUp value={Number(value)} delay={180 + index * 80} format={n => (Number.isInteger(Number(value)) ? Math.round(n) : Math.round(n * 10) / 10).toLocaleString('fr-FR')} /> <Text style={styles.statUnit}>{unit}</Text></Text></Reveal>)}
    </View>
    <View style={[styles.detailsLayout, twoColumns && styles.detailsWide]}>
      <View style={[styles.essentials, twoColumns && styles.essentialsWide]}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Ses repères</Text>
        <Fact label="Substrat actuel" value={currentSubstrate(plant).name} />
        <Text style={styles.small}>{currentSubstrate(plant).composition}</Text>
        <Fact label="Terreau conseillé" value={plant.soil || 'À renseigner'} />
        <Fact label="Rythme de vérification" value={`Tous les ${plan.interval} jours`} />
        <Fact label="Rempotage à vérifier" value={fullDate(plant.repotDate)} />
        <Text style={styles.small}>Ces repères sont indicatifs. L’état du terreau guide toujours l’arrosage.</Text>
      </View>
      <View style={styles.sections}>
        <DetailSection title="Comprendre l’arrosage" summary="Calcul, observations et marge de retard">
          {!!plant.irrigation?.checkedAt && <Text style={styles.body}>Dernière observation : terreau {plant.irrigation.moisture === 'moist' ? 'humide' : 'sec'}, le {fullDate(plant.irrigation.checkedAt)}.</Text>}
          <ActionButton pending={pendingCare === 'dry'} title={pendingCare === 'dry' ? 'Enregistrement…' : 'Signaler un terreau sec'} secondary disabled={disabled || !!plant.archivedAt} onPress={() => onObserve('dry')} />
          <Text style={styles.detailHeading}>Comment le conseil est calculé</Text>
          {plan.reasons.map(reason => <Text key={reason} style={styles.body}>{reason}</Text>)}
          {!!plant.wateringAdvice && <><Text style={styles.detailHeading}>Conseil de plant.id</Text><Text style={styles.body}>{plant.wateringAdvice}</Text></>}
          <View style={styles.note}><Text style={styles.detailHeading}>Marge de retard indicative</Text><Text style={styles.body}>{tolerance.message}</Text>{tolerance.deadline && <Text style={styles.small}>Limite indicative : {tolerance.deadline.toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}{tolerance.hours != null ? ` · marge de ${tolerance.hours} h` : ''}.</Text>}<Text style={styles.small}>Ne compensez pas un retard par une dose plus forte.</Text></View>
        </DetailSection>
        <DetailSection title="Emplacement et lumière" summary={`${plant.room} · ${lightSummary}`}>
          {home && plant.position ? <ExposureDetails home={home} position={plant.position} species={plant.species} /> : <Text style={styles.body}>Placez votre plante sur le plan pour retrouver ici l’estimation de sa lumière.</Text>}
          {plant.lightReading && <LightSummary reading={plant.lightReading} />}
          <ActionButton title="Ouvrir le plan de ma maison" secondary onPress={onPlan} />
        </DetailSection>
        <DetailSection title="À propos de cette plante" summary={plant.family || plant.species}>
          <Fact label="Espèce" value={plant.species} />
          {!!plant.family && <Fact label="Famille" value={plant.family} />}
          {!!plant.description && <><Text style={styles.body}>{plant.description}</Text><Text style={styles.small}>Description fournie par plant.id.</Text></>}
          {plant.identificationSource === 'plant.id' && plant.identificationConfidence != null && <Text style={styles.small}>Identification plant.id · confiance {Math.round(plant.identificationConfidence * 100)} %</Text>}
          {plant.width != null && <Fact label="Largeur de la plante" value={`${plant.width} cm`} />}
          {plant.measurement && <Text style={styles.small}>Dimensions estimées sur photo le {fullDate(plant.measurement.measuredAt)}, avec un repère de {plant.measurement.referenceCm} cm.</Text>}
        </DetailSection>
        <CareJournal plant={plant} disabled={disabled} onSave={onSavePlant} />
        {!!(caretaker || plant.caretaker) && <DetailSection title="Personne de confiance" summary={caretaker?.name || plant.caretaker}>
          {!!plant.caretaker && <Fact label="Note personnelle" value={plant.caretaker} />}
          {caretaker && <><Fact label="Contact" value={[caretaker.name, caretaker.phone, caretaker.email].filter(Boolean).join(' · ')} /><ActionButton title="Coordonnées et consignes" secondary onPress={onCaretaker} /></>}
        </DetailSection>}
      </View>
    </View>
    <View style={styles.footer}>
      {!plant.archivedAt && <><Text style={styles.small}>Archiver conserve la fiche, la photo et les soins, en suspendant les rappels.</Text><ActionButton title="Archiver cette plante" secondary disabled={disabled} onPress={onArchive} /></>}
      <View style={styles.deletePanel}>
        {confirmDelete ? <>
          <Text accessibilityRole="header" style={styles.detailHeading}>Supprimer {plantDisplayName(plant)} ?</Text>
          <Text style={styles.body}>Sa fiche et son historique seront supprimés définitivement.</Text>
          <View style={styles.actions}><ActionButton title="Conserver la plante" secondary disabled={disabled} onPress={() => setConfirmDelete(false)} /><ActionButton title="Confirmer la suppression" danger disabled={disabled} onPress={onDelete} /></View>
        </> : <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={() => setConfirmDelete(true)} style={({ pressed }) => [styles.deleteLink, pressed && { opacity: .65 }]}><Text style={styles.deleteText}>Supprimer cette plante</Text></Pressable>}
      </View>
    </View>
  </View>;
}

const baseStyles = StyleSheet.create({
  screen: { gap: 24 }, toolbar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }, back: { minHeight: 48, justifyContent: 'center', paddingVertical: 10, paddingRight: 12 }, backText: { fontSize: 14, color: palette.olive },
  identity: { gap: 10 }, roomChip: { alignSelf: 'flex-start', backgroundColor: palette.sage, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20 }, roomText: { color: palette.olive, fontSize: 12 }, title: { fontFamily: fonts.editorial, color: palette.ink, fontSize: 40, lineHeight: 46, letterSpacing: -1.2 }, species: { fontSize: 15, fontStyle: 'italic', color: palette.muted, lineHeight: 22 },
  hero: { overflow: 'hidden', backgroundColor: palette.surface, borderRadius: 22, borderWidth: 1, borderColor: palette.line }, heroWide: { flexDirection: 'row', alignItems: 'stretch' }, photoPanel: { backgroundColor: palette.paper, justifyContent: 'center' }, photoWide: { flex: .9, minWidth: 0, padding: 20 }, photoLabel: { fontSize: 10, lineHeight: 16, textAlign: 'center', color: palette.muted, padding: 12 }, heroCopy: { padding: 20, gap: 18 }, heroCopyWide: { flex: 1.2, minWidth: 0, padding: 28, gap: 22 },
  nextCare: { gap: 10 }, careHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }, eyebrow: { fontSize: 10, letterSpacing: 1.1, color: palette.olive, fontFamily: fonts.annotation }, status: { backgroundColor: palette.sage, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, color: palette.olive, fontSize: 11 }, statusDue: { backgroundColor: palette.paper, color: palette.terracotta, borderLeftWidth: 3, borderColor: palette.terracotta }, careDate: { fontFamily: fonts.editorial, fontSize: 28, lineHeight: 34, color: palette.ink }, body: { color: palette.muted, fontSize: 14, lineHeight: 22 }, dose: { fontSize: 13, lineHeight: 21, color: palette.olive, fontWeight: '600' }, small: { fontSize: 12, lineHeight: 19, color: palette.muted }, actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, stat: { flexBasis: '25%', flexGrow: 1, minWidth: 80, padding: space.lg, gap: space.xs, borderRadius: 14, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.surface }, statValue: { textAlign: 'right', fontVariant: ['tabular-nums'], fontSize: 24, color: palette.ink }, statUnit: { fontSize: 14, color: palette.muted },
  detailsLayout: { gap: 24 }, detailsWide: { flexDirection: 'row', alignItems: 'flex-start' }, essentials: { backgroundColor: palette.surface, padding: 24, borderWidth: 1, borderColor: palette.line, borderRadius: 18, gap: 18 }, essentialsWide: { width: 320 }, sectionTitle: { fontFamily: fonts.editorial, fontSize: 26, color: palette.ink }, fact: { gap: 5 }, factValue: { color: palette.ink, fontSize: 14, lineHeight: 22 },
  sections: { flex: 1, minWidth: 0, gap: 12 }, detailSection: { backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.line, borderRadius: 16, overflow: 'hidden' }, disclosure: { minHeight: 80, flexDirection: 'row', alignItems: 'center', padding: 20, gap: 16 }, disclosureCopy: { flex: 1, minWidth: 0, gap: 6 }, disclosureTitle: { color: palette.ink, fontSize: 16, fontWeight: '600', lineHeight: 23 }, disclosureMark: { fontSize: 23, color: palette.olive }, disclosureContent: { padding: 20, paddingTop: 0, gap: 16 }, detailHeading: { color: palette.ink, fontSize: 14, lineHeight: 22, fontWeight: '600' }, note: { padding: 16, gap: 10, backgroundColor: palette.paper, borderRadius: 12 },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderTopWidth: 1, borderColor: palette.line }, historyDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: palette.olive }, historyCopy: { flex: 1, minWidth: 0, gap: 3 }, historyCheck: { fontSize: 18, color: palette.olive },
  footer: { borderTopWidth: 1, borderColor: palette.line, paddingTop: 12 }, deleteLink: { minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start', paddingVertical: 12 }, deleteText: { fontSize: 14, color: palette.danger }, deletePanel: { marginTop: 16, borderTopWidth: 1, borderColor: palette.line, paddingTop: 16, gap: 12 },
});
