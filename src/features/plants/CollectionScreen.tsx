import { useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useAccessibility } from '../../shared/accessibility/AccessibilityProvider';
import { plantDisplayName, daysUntil, dueDate, sortPlantsByUrgency, type Plant } from '../../shared/model';
import { ActionButton } from '../../shared/ui/ActionButton';
import { botanicalPhoto, fonts, palette, space, useReadableStyles, useThemePalette } from '../../shared/ui/theme';
import { botanicalLabel, preferredPhotoMode } from './botanical';
import { filterCollection } from './collection';
import { PlantVisual } from './PlantVisual';
import { CountUp, Float, Pulse, Reveal, ScalePressable, SplitHeading } from '../../shared/ui/motion';

export function CollectionScreen({ plants, disabled, onAdd, onOpen, onTasks }: {
  plants: Plant[]; disabled: boolean; onAdd: () => void; onOpen: (plant: Plant) => void; onTasks: () => void;
}) {
  const styles = useReadableStyles(baseStyles);
  const colors = useThemePalette();
  const { width } = useWindowDimensions();
  const { settings } = useAccessibility();
  const wide = Platform.OS === 'web' && width >= 860;
  const [archived, setArchived] = useState(false);
  const scope = plants.filter(plant => !!plant.archivedAt === archived);
  const [query, setQuery] = useState('');
  const [room, setRoom] = useState<string | null>(null);
  const [onlyDue, setOnlyDue] = useState(false);
  const [sort, setSort] = useState<'urgency' | 'name'>('urgency');
  const [gridWidth, setGridWidth] = useState(0);
  const rooms = [...new Set(scope.map(plant => plant.room))].sort((a, b) => a.localeCompare(b, 'fr'));
  const activeRoom = room && rooms.includes(room) ? room : null;
  const due = plants.filter(plant => !plant.archivedAt && daysUntil(dueDate(plant)) <= 0).length;
  const ordered = sort === 'urgency' ? sortPlantsByUrgency(plants) : [...plants].sort((a, b) => plantDisplayName(a).localeCompare(plantDisplayName(b), 'fr'));
  const visible = filterCollection(ordered, query, activeRoom, archived ? false : onlyDue, new Date(), archived);
  const columns = Math.min(settings.textScale >= 1.75 ? 1 : settings.textScale >= 1.3 ? 2 : 3, Math.max(1, Math.floor((gridWidth + 20) / 290)));
  function reset() { setQuery(''); setRoom(null); setOnlyDue(false); }
  return <View style={styles.screen}>
    <View style={[styles.heading, wide && settings.textScale < 1.5 && styles.headingWide]}>
      <View style={styles.headingCopy}><SplitHeading text="Mes plantes" style={styles.title} />{!!plants.length && <Text style={styles.body}>{plants.length} plante{plants.length > 1 ? 's' : ''} dans votre collection</Text>}</View>
      {!!plants.length && <ActionButton title="Ajouter une plante" onPress={onAdd} disabled={disabled} fullWidth={!wide} />}
    </View>
    {!!plants.length && <View style={styles.sortRow}>{[false, true].map(value => <ActionButton key={String(value)} title={`${value ? 'Archivées' : 'Actives'} (${plants.filter(p => !!p.archivedAt === value).length})`} selected={archived === value} onPress={() => { setArchived(value); reset(); }} />)}</View>}
    {!!scope.length && !archived && <View style={[styles.overview, wide && settings.textScale < 1.5 && styles.overviewWide]}>
      {wide && <View style={styles.metrics}><View style={styles.metric}><CountUp value={scope.length} style={styles.metricValue} /><Text style={styles.small}>plante{plants.length > 1 ? 's' : ''}</Text></View><View style={[styles.metric, styles.metricBorder]}><CountUp value={rooms.length} delay={120} style={styles.metricValue} /><Text style={styles.small}>pièce{rooms.length > 1 ? 's' : ''}</Text></View></View>}
      <ScalePressable containerStyle={styles.careContainer} pressScale={.98} lift={3} accessibilityRole="button" accessibilityLabel={`${due} plantes à vérifier aujourd’hui. Ouvrir À faire`} onPress={onTasks} style={({ pressed }) => [styles.care, pressed && { opacity: .85 }]}>
        <Pulse active={due > 0} style={styles.careMark}>{due ? <CountUp value={due} style={styles.careNumber} /> : <Text style={styles.careNumber}>✓</Text>}</Pulse><View style={styles.careCopy}><Text style={styles.careTitle}>{due ? 'Les soins du jour vous attendent' : 'Tout est à jour aujourd’hui'}</Text><Text style={styles.small}>{due ? `${due} plante${due > 1 ? 's' : ''} à vérifier · Voir les soins` : 'Consulter les prochaines vérifications'}</Text></View><Text style={styles.arrow}>→</Text>
      </ScalePressable>
    </View>}
    {!!plants.length && <View style={styles.tools}>
      <View style={styles.sectionHeading}><Text accessibilityRole="header" style={styles.sectionTitle}>{archived ? 'Plantes archivées' : 'Mon herbier'}</Text><Text accessibilityLiveRegion="polite" style={styles.small}>{visible.length} sur {scope.length} plante{plants.length > 1 ? 's' : ''}</Text></View>
      <Text style={styles.label}>Rechercher dans la collection</Text>
      <View style={styles.search}><Text accessible={false} style={styles.searchIcon}>⌕</Text><TextInput accessibilityLabel="Rechercher une plante, une espèce ou une pièce" placeholder="Rechercher une plante, une espèce…" placeholderTextColor={colors.muted} value={query} onChangeText={setQuery} autoCorrect={false} returnKeyType="search" style={styles.searchInput} />{!!query && <Pressable accessibilityRole="button" accessibilityLabel="Effacer la recherche" onPress={() => setQuery('')} style={styles.clear}><Text style={styles.body}>×</Text></Pressable>}</View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters} accessibilityLabel="Filtrer par pièce">
        {[null, ...rooms].map(value => <Pressable key={value ?? '__all'} accessibilityRole="button" aria-pressed={activeRoom === value} accessibilityState={{ selected: activeRoom === value }} onPress={() => setRoom(value)} style={[styles.chip, activeRoom === value && styles.chipActive]}><Text style={[styles.chipText, activeRoom === value && styles.chipActiveText]}>{value ?? 'Toutes les pièces'}</Text></Pressable>)}
      </ScrollView>
      <View style={styles.sortRow}>{!archived && <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: onlyDue }} onPress={() => setOnlyDue(value => !value)} style={styles.sortButton}><Text style={styles.sortText}>{onlyDue ? '☑' : '☐'} À vérifier aujourd’hui</Text></Pressable>}<Pressable accessibilityRole="button" accessibilityLabel={`Tri : ${sort === 'urgency' ? 'priorité aux soins' : 'nom de A à Z'}. Changer le tri`} onPress={() => setSort(value => value === 'urgency' ? 'name' : 'urgency')} style={styles.sortButton}><Text style={styles.sortText}>↕ {sort === 'urgency' ? 'Priorité aux soins' : 'Nom de A à Z'}</Text></Pressable></View>
    </View>}
    {!plants.length && <View style={styles.empty}>
      <Float style={styles.emptyFloat}><Image source={botanicalPhoto} accessibilityLabel="Composition botanique de monstera en pot" resizeMode="contain" style={styles.emptyPhoto} /></Float>
      <Text accessibilityRole="header" style={styles.emptyTitle}>Un carnet prêt à grandir.</Text><Text style={[styles.body, styles.emptyText]}>Prenez une photo pour identifier votre plante, ou renseignez sa fiche à la main. Ses prochains soins apparaîtront ici.</Text>
      <ActionButton title="Ajouter ma première plante" onPress={onAdd} disabled={disabled} />
    </View>}
    {!!plants.length && !visible.length && <View style={styles.noResults}><Text accessibilityRole="header" style={styles.sectionTitle}>{scope.length ? 'Aucune plante trouvée' : archived ? 'Aucune plante archivée' : 'Aucune plante active'}</Text><Text style={styles.body}>{scope.length ? 'Essayez un autre nom ou élargissez vos filtres.' : archived ? 'Les plantes que vous archiverez resteront accessibles ici.' : 'Ajoutez une plante ou restaurez une fiche depuis les archives.'}</Text><ActionButton title={scope.length ? 'Réinitialiser les filtres' : archived ? 'Voir les plantes actives' : 'Voir les plantes archivées'} secondary onPress={() => { if (!scope.length) setArchived(!archived); reset(); }} /></View>}
    <View style={styles.grid} onLayout={event => setGridWidth(event.nativeEvent.layout.width)}>{visible.map((plant, index) => {
      const days = daysUntil(dueDate(plant));
      const cardWidth = columns === 1 ? '100%' as const : (gridWidth - 20 * (columns - 1)) / columns;
      return <Reveal key={plant.id} index={index} style={{ width: cardWidth }}><ScalePressable lift={6} pressScale={.98} accessibilityRole="button" accessibilityLabel={`Ouvrir ${plantDisplayName(plant)}, ${plant.room}, ${plant.archivedAt ? 'archivée' : days <= 0 ? 'à vérifier' : `vérification dans ${days} jours`}`} onPress={() => onOpen(plant)} style={({ pressed }) => [styles.card, pressed && { opacity: .85 }]}>
        <PlantVisual plant={plant} style={styles.cardPhoto} />
        <View style={styles.cardCopy}><View style={styles.cardHeading}><Text style={styles.room}>{plant.room}</Text><Text accessible={false} style={styles.arrow}>↗</Text></View><Text style={styles.plantName}>{plantDisplayName(plant)}</Text>{plant.species.trim() !== plantDisplayName(plant) && <Text style={styles.small}>{plant.species}</Text>}<View style={[styles.status, !plant.archivedAt && days <= 0 && styles.statusDue]}><Text style={[styles.statusText, !plant.archivedAt && days <= 0 && styles.statusDueText]}>{plant.archivedAt ? 'Archivée · ouvrir pour restaurer' : days < 0 ? `À vérifier · ${Math.abs(days)} j de retard` : days === 0 ? 'À vérifier aujourd’hui' : days === 1 ? 'Prochaine vérification demain' : `À vérifier dans ${days} jours`}</Text></View><Text style={styles.caption}>{preferredPhotoMode(plant) === 'personal' ? 'Votre photo personnelle' : botanicalLabel(plant)}</Text></View>
      </ScalePressable></Reveal>;
    })}</View>
  </View>;
}
const baseStyles = StyleSheet.create({
  screen: { gap: space.xl }, heading: { gap: space.lg }, headingWide: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, headingCopy: { gap: space.xs, flexShrink: 1 },
  title: { fontFamily: fonts.editorial, fontSize: 48, lineHeight: 52, letterSpacing: -1.8, color: palette.ink }, body: { fontSize: 15, lineHeight: 23, color: palette.muted }, small: { fontSize: 12, lineHeight: 19, color: palette.muted },
  overview: { gap: 20 }, overviewWide: { flexDirection: 'row', alignItems: 'stretch' }, metrics: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 }, metric: { paddingHorizontal: 24, gap: 3 }, metricBorder: { borderLeftWidth: 1, borderColor: palette.line }, metricValue: { textAlign: 'right', fontVariant: ['tabular-nums'], fontSize: 30, color: palette.ink },
  careContainer: { flex: 1 }, care: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 16, padding: 20, backgroundColor: palette.surface, borderColor: palette.line, borderWidth: 1, borderRadius: 18, minHeight: 96 }, careMark: { minWidth: 44, minHeight: 48, borderRadius: 22, backgroundColor: palette.sage, alignItems: 'center', justifyContent: 'center', padding: 8 }, careNumber: { fontSize: 20, color: palette.olive }, careCopy: { flex: 1, gap: 5 }, careTitle: { fontSize: 15, fontWeight: '600', color: palette.ink }, arrow: { fontSize: 21, color: palette.olive },
  tools: { gap: 16 }, sectionHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }, sectionTitle: { fontFamily: fonts.editorial, fontSize: 28, color: palette.ink },
  label: { fontSize: 14, color: palette.ink, fontWeight: '600', marginBottom: -space.sm },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.line, borderRadius: 12, paddingLeft: 16 }, searchIcon: { fontSize: 26, color: palette.olive }, searchInput: { flex: 1, minWidth: 0, padding: 14, paddingLeft: 0, minHeight: 50, color: palette.ink, fontSize: 16 }, clear: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  filters: { flexDirection: 'row', gap: 8, paddingVertical: 2 }, chip: { minHeight: 48, justifyContent: 'center', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 24, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.surface }, chipActive: { backgroundColor: palette.sage, borderColor: palette.olive }, chipText: { color: palette.olive, fontSize: 13 }, chipActiveText: { color: palette.ink, fontWeight: '600' },
  sortRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }, sortButton: { minHeight: 48, justifyContent: 'center', paddingVertical: 8, paddingHorizontal: 2 }, sortText: { fontSize: 13, color: palette.olive },
  empty: { backgroundColor: palette.surface, borderRadius: 24, padding: space.xl, alignItems: 'flex-start', gap: space.lg, borderWidth: 1, borderColor: palette.line }, emptyFloat: { width: '100%', alignItems: 'center' }, emptyPhoto: { width: '100%', maxWidth: 300, height: 210, borderRadius: 100, alignSelf: 'center' }, emptyTitle: { fontFamily: fonts.editorial, fontSize: 30, color: palette.ink, lineHeight: 34 }, emptyText: { maxWidth: 460, textAlign: 'left' }, noResults: { gap: 16, paddingVertical: 28, alignItems: 'flex-start' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 }, card: { overflow: 'hidden', borderRadius: 18, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.surface }, cardPhoto: { aspectRatio: 4 / 3 }, cardCopy: { padding: 20, gap: 7 }, cardHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: space.sm }, room: { fontSize: 12, color: palette.olive, flexShrink: 1 }, plantName: { fontFamily: fonts.editorial, fontSize: 26, color: palette.ink }, status: { alignSelf: 'flex-start', marginTop: 10, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8, backgroundColor: palette.sage }, statusDue: { backgroundColor: palette.paper, borderLeftWidth: 3, borderColor: palette.terracotta }, statusText: { fontSize: 11, color: palette.olive }, statusDueText: { color: palette.terracotta }, caption: { fontSize: 10, lineHeight: 16, color: palette.muted, marginTop: 4 },
});
