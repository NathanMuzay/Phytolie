import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useAccessibility } from '../../shared/accessibility/AccessibilityProvider';
import { plantDisplayName, daysUntil, dueDate, sortPlantsByUrgency, type Plant } from '../../shared/model';
import { ActionButton } from '../../shared/ui/ActionButton';
import { fonts, night, palette, space, useReadableStyles, useThemePalette } from '../../shared/ui/theme';
import { Canopy } from '../../shared/ui/Canopy';
import { LivingGarden } from './LivingGarden';
import { PlantCarousel } from './PlantCarousel';
import { botanicalLabel, preferredPhotoMode } from './botanical';
import { filterCollection } from './collection';
import { PlantVisual } from './PlantVisual';
import { Reveal, ScalePressable, SplitHeading, useAfterTransition } from '../../shared/ui/motion';

export function CollectionScreen({ plants, disabled, onAdd, onOpen, onTasks, onScan }: {
  plants: Plant[]; disabled: boolean; onAdd: () => void; onOpen: (plant: Plant) => void; onTasks: () => void; onScan: () => void;
}) {
  const styles = useReadableStyles(baseStyles);
  // The garden and the carousel are the heaviest blocks: build them once the page has arrived.
  const settled = useAfterTransition();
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
  const [layout, setLayout] = useState<'carousel' | 'grid'>('carousel');
  const [gridWidth, setGridWidth] = useState(0);
  const rooms = [...new Set(scope.map(plant => plant.room))].sort((a, b) => a.localeCompare(b, 'fr'));
  const activeRoom = room && rooms.includes(room) ? room : null;
  const due = plants.filter(plant => !plant.archivedAt && daysUntil(dueDate(plant)) <= 0).length;
  const ordered = sort === 'urgency' ? sortPlantsByUrgency(plants) : [...plants].sort((a, b) => plantDisplayName(a).localeCompare(plantDisplayName(b), 'fr'));
  const visible = filterCollection(ordered, query, activeRoom, archived ? false : onlyDue, new Date(), archived);
  const columns = Math.min(settings.textScale >= 1.75 ? 1 : settings.textScale >= 1.3 ? 2 : 3, Math.max(1, Math.floor((gridWidth + 20) / 290)));
  const numberWords = ['Aucune', 'Une', 'Deux', 'Trois', 'Quatre', 'Cinq', 'Six', 'Sept', 'Huit', 'Neuf', 'Dix'];
  const plural = (n: number, word: string) => `${word}${n > 1 ? 's' : ''}`;
  const activeCount = plants.filter(p => !p.archivedAt).length;
  const headline = !plants.length ? 'Votre jardin commence ici.' : due ? `${due <= 10 ? numberWords[due] : due} ${plural(due, 'plante')} à vérifier aujourd’hui.` : 'Tout le jardin est à jour aujourd’hui.';
  const summary = !plants.length ? 'Prenez une photo pour identifier votre plante, ou remplissez sa fiche à la main. Ses prochains soins apparaîtront ici.'
    : `${activeCount} ${plural(activeCount, 'plante')} dans ${rooms.length} ${plural(rooms.length, 'pièce')}. ${due ? 'Touchez le terreau avant d’arroser : il prime sur l’échéance.' : 'Les prochaines vérifications sont dans l’agenda.'}`;
  const todayLabel = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const today = todayLabel.charAt(0).toUpperCase() + todayLabel.slice(1);
  function reset() { setQuery(''); setRoom(null); setOnlyDue(false); }
  return <View style={styles.screen}>
    <Canopy side={wide ? 'right' : 'full'} dim={activeCount > 0 ? .45 : 1} seed={plants.length + 3} style={[styles.hero, wide && styles.heroWide]}>
      <View style={[styles.heroCopy, wide && activeCount > 0 && styles.heroCopyWide]}>
        <Text style={styles.heroDate}>{today}</Text>
        <SplitHeading key={headline} text={headline} style={styles.heroTitle} />
        <Text style={styles.heroText}>{summary}</Text>
        <View style={styles.heroActions}>
          {!plants.length ? <ActionButton onDark title="Ajouter ma première plante" onPress={onAdd} disabled={disabled} />
            : due ? <><ActionButton onDark title="Voir les soins du jour" onPress={onTasks} /><ActionButton onDark secondary title="Ajouter une plante" onPress={onAdd} disabled={disabled} /></>
            : <><ActionButton onDark title="Ajouter une plante" onPress={onAdd} disabled={disabled} /><ActionButton onDark secondary title="Voir l’agenda des soins" onPress={onTasks} /></>}
          <ActionButton onDark secondary title="Scanner en magasin" onPress={onScan} />
        </View>
      </View>
      {activeCount > 0 && <View style={[styles.heroGarden, wide && styles.heroGardenWide]}>{settled && <LivingGarden plants={sortPlantsByUrgency(plants.filter(p => !p.archivedAt))} onOpen={onOpen} />}</View>}
    </Canopy>
    {!!plants.length && <View style={styles.sortRow}>{[false, true].map(value => <ActionButton key={String(value)} title={`${value ? 'Archivées' : 'Actives'} (${plants.filter(p => !!p.archivedAt === value).length})`} selected={archived === value} onPress={() => { setArchived(value); reset(); }} />)}</View>}
    {!!plants.length && <View style={styles.tools}>
      <View style={styles.sectionHeading}><Text accessibilityRole="header" style={styles.sectionTitle}>{archived ? 'Plantes archivées' : 'Mon herbier'}</Text><Text accessibilityLiveRegion="polite" style={styles.small}>{visible.length} sur {scope.length} plante{plants.length > 1 ? 's' : ''}</Text></View>
      <Text style={styles.label}>Rechercher dans la collection</Text>
      <View style={styles.search}><Text accessible={false} style={styles.searchIcon}>⌕</Text><TextInput accessibilityLabel="Rechercher une plante, une espèce ou une pièce" placeholder="Rechercher une plante, une espèce…" placeholderTextColor={colors.muted} value={query} onChangeText={setQuery} autoCorrect={false} returnKeyType="search" style={styles.searchInput} />{!!query && <Pressable accessibilityRole="button" accessibilityLabel="Effacer la recherche" onPress={() => setQuery('')} style={styles.clear}><Text style={styles.body}>×</Text></Pressable>}</View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters} accessibilityLabel="Filtrer par pièce">
        {[null, ...rooms].map(value => <Pressable key={value ?? '__all'} accessibilityRole="button" aria-pressed={activeRoom === value} accessibilityState={{ selected: activeRoom === value }} onPress={() => setRoom(value)} style={[styles.chip, activeRoom === value && styles.chipActive]}><Text style={[styles.chipText, activeRoom === value && styles.chipActiveText]}>{value ?? 'Toutes les pièces'}</Text></Pressable>)}
      </ScrollView>
      <View style={styles.sortRow}>
        {!archived && <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: onlyDue }} aria-checked={onlyDue} onPress={() => setOnlyDue(value => !value)} style={styles.checkRow}><View style={[styles.checkBox, onlyDue && styles.checkBoxOn]}>{onlyDue && <Text style={styles.checkMark}>✓</Text>}</View><Text style={styles.sortText}>À vérifier aujourd’hui</Text></Pressable>}
        <View style={styles.sortTools}>
          <View style={styles.segment} accessibilityLabel="Affichage de l’herbier">{(['carousel', 'grid'] as const).map(value => <Pressable key={value} accessibilityRole="button" aria-pressed={layout === value} accessibilityState={{ selected: layout === value }} onPress={() => setLayout(value)} style={[styles.segmentItem, layout === value && styles.segmentOn]}><Text style={[styles.segmentText, layout === value && styles.segmentTextOn]}>{value === 'carousel' ? 'Carrousel' : 'Grille'}</Text></Pressable>)}</View>
          <Pressable accessibilityRole="button" accessibilityLabel={`Tri : ${sort === 'urgency' ? 'priorité aux soins' : 'nom de A à Z'}. Changer le tri`} onPress={() => setSort(value => value === 'urgency' ? 'name' : 'urgency')} style={styles.sortButton}><Text style={styles.sortText}>↕ {sort === 'urgency' ? 'Priorité aux soins' : 'Nom de A à Z'}</Text></Pressable>
        </View>
      </View>
    </View>}
    {!!plants.length && !visible.length && <View style={styles.noResults}><Text accessibilityRole="header" style={styles.sectionTitle}>{scope.length ? 'Aucune plante trouvée' : archived ? 'Aucune plante archivée' : 'Aucune plante active'}</Text><Text style={styles.body}>{scope.length ? 'Essayez un autre nom ou élargissez vos filtres.' : archived ? 'Les plantes que vous archiverez resteront accessibles ici.' : 'Ajoutez une plante ou restaurez une fiche depuis les archives.'}</Text><ActionButton title={scope.length ? 'Réinitialiser les filtres' : archived ? 'Voir les plantes actives' : 'Voir les plantes archivées'} secondary onPress={() => { if (!scope.length) setArchived(!archived); reset(); }} /></View>}
    {layout === 'carousel' && visible.length > 0 && (settled ? <PlantCarousel plants={visible} onOpen={onOpen} /> : <View style={{ height: 420 }} />)}
    <View style={[styles.grid, layout === 'carousel' && styles.gridHidden]} onLayout={event => setGridWidth(event.nativeEvent.layout.width)}>{visible.map((plant, index) => {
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
  hero: { borderRadius: 20, padding: 24, minHeight: 380, justifyContent: 'flex-end', borderWidth: 1, borderColor: 'rgba(159, 220, 192, .16)' }, heroWide: { borderRadius: 24, padding: 48, minHeight: 500, flexDirection: 'row', alignItems: 'flex-end', gap: 32 },
  heroCopy: { gap: 18, maxWidth: 580, flexShrink: 1 }, heroCopyWide: { flexGrow: 1, flexBasis: 0, minWidth: 300 }, heroGarden: { marginTop: 28 }, heroGardenWide: { marginTop: 0, flexGrow: 1.15, flexShrink: 1, flexBasis: 0, minWidth: 0, overflow: 'hidden' }, heroDate: { fontSize: 14, color: night.soft },
  heroTitle: { fontFamily: fonts.editorial, fontSize: 62, lineHeight: 64, fontWeight: '300', letterSpacing: -2.6, color: night.text },
  heroText: { fontSize: 16, lineHeight: 25, color: night.soft, maxWidth: 480 }, heroActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8 },
  screen: { gap: space.xl }, heading: { gap: space.lg }, headingWide: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, headingCopy: { gap: space.xs, flexShrink: 1 },
  title: { fontFamily: fonts.editorial, fontSize: 48, lineHeight: 52, letterSpacing: -1.8, color: palette.ink }, body: { fontSize: 15, lineHeight: 23, color: palette.muted }, small: { fontSize: 12, lineHeight: 19, color: palette.muted },
  overview: { gap: 20 }, overviewWide: { flexDirection: 'row', alignItems: 'stretch' }, metrics: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 }, metric: { paddingHorizontal: 24, gap: 3 }, metricBorder: { borderLeftWidth: 1, borderColor: palette.line }, metricValue: { textAlign: 'right', fontVariant: ['tabular-nums'], fontSize: 30, color: palette.ink },
  careContainer: { flex: 1 }, care: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 16, padding: 20, backgroundColor: palette.surface, borderColor: palette.line, borderWidth: 1, borderRadius: 18, minHeight: 96 }, careMark: { minWidth: 44, minHeight: 48, borderRadius: 22, backgroundColor: palette.sage, alignItems: 'center', justifyContent: 'center', padding: 8 }, careNumber: { fontSize: 20, color: palette.olive }, careCopy: { flex: 1, gap: 5 }, careTitle: { fontSize: 15, fontWeight: '600', color: palette.ink }, arrow: { fontSize: 21, color: palette.olive },
  tools: { gap: 16 }, sectionHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }, sectionTitle: { fontFamily: fonts.editorial, fontSize: 28, color: palette.ink },
  label: { fontSize: 14, color: palette.ink, fontWeight: '600', marginBottom: -space.sm },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.line, borderRadius: 10, paddingLeft: 16 }, searchIcon: { fontSize: 26, color: palette.olive }, searchInput: { flex: 1, minWidth: 0, padding: 14, paddingLeft: 0, minHeight: 50, color: palette.ink, fontSize: 16 }, clear: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  filters: { flexDirection: 'row', gap: 8, paddingVertical: 2 }, chip: { minHeight: 48, justifyContent: 'center', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 24, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.surface }, chipActive: { backgroundColor: palette.sage, borderColor: palette.olive }, chipText: { color: palette.olive, fontSize: 13 }, chipActiveText: { color: palette.ink, fontWeight: '600' },
  sortRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }, sortButton: { minHeight: 48, justifyContent: 'center', paddingVertical: 8, paddingHorizontal: 2 }, sortText: { fontSize: 13, color: palette.olive },
  empty: { backgroundColor: palette.surface, borderRadius: 24, padding: space.xl, alignItems: 'flex-start', gap: space.lg, borderWidth: 1, borderColor: palette.line }, emptyFloat: { width: '100%', alignItems: 'center' }, emptyPhoto: { width: '100%', maxWidth: 300, height: 210, borderRadius: 100, alignSelf: 'center' }, emptyTitle: { fontFamily: fonts.editorial, fontSize: 30, color: palette.ink, lineHeight: 34 }, emptyText: { maxWidth: 460, textAlign: 'left' }, noResults: { gap: 16, paddingVertical: 28, alignItems: 'flex-start' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 }, gridHidden: { display: 'none' },
  checkRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 4 }, checkBox: { width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: palette.line, alignItems: 'center', justifyContent: 'center' }, checkBoxOn: { backgroundColor: palette.olive, borderColor: palette.olive }, checkMark: { fontSize: 13, lineHeight: 16, fontWeight: '700', color: palette.paper },
  sortTools: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginLeft: 'auto' }, segment: { flexDirection: 'row', padding: 3, gap: 2, borderRadius: 10, borderWidth: 1, borderColor: palette.sage, backgroundColor: palette.surface },
  segmentItem: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 8 }, segmentOn: { backgroundColor: palette.sage }, segmentText: { fontSize: 13, color: palette.muted }, segmentTextOn: { color: palette.ink, fontWeight: '600' }, card: { overflow: 'hidden', borderRadius: 16, borderWidth: 1, borderColor: palette.sage, borderTopColor: 'rgba(234, 244, 239, .14)', backgroundColor: palette.surface }, cardPhoto: { aspectRatio: 4 / 3 }, cardCopy: { padding: 20, gap: 7 }, cardHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: space.sm }, room: { fontSize: 12, color: palette.olive, flexShrink: 1 }, plantName: { fontFamily: fonts.editorial, fontSize: 26, fontWeight: '500', letterSpacing: -.8, color: palette.ink }, status: { alignSelf: 'flex-start', marginTop: 10, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: palette.sage }, statusDue: { backgroundColor: palette.paper, borderWidth: 1, borderColor: palette.terracotta }, statusText: { fontSize: 11, color: palette.olive }, statusDueText: { color: palette.terracotta }, caption: { fontSize: 10, lineHeight: 16, color: palette.muted, marginTop: 4 },
});
