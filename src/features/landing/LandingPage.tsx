// Public home page, shown before signing in: what Phytolie does, how it looks, what people
// say about it, then a way in. Layout after Aceternity's dark product pages (centered hero,
// app preview tilting up into view, tabbed features), with igloo.inc-style scroll assembly.
import { useEffect, useRef, useState } from 'react';
import { Animated, Image, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View, type LayoutChangeEvent, type ScrollViewInstance, type ViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '../../shared/ui/ActionButton';
import { night } from '../../shared/ui/appearance';
import { botanicalPhoto, fonts, palette, space, useReadableStyles, useThemePalette } from '../../shared/ui/theme';
import { Reveal, SplitHeading, useMotionEnabled } from '../../shared/ui/motion';
import { ScrambleText, useInView } from '../../shared/ui/ScrambleText';
import { loadReviews, type ReviewList } from '../accounts/accountApi';
import { AssembledPlant } from './AssembledPlant';
import { LandingFooter } from './LandingFooter';

const native = Platform.OS !== 'web';

const features = [
  { id: 'water', title: 'Arroser juste', text: 'La dose d’eau suit le pot, le substrat et la saison. Phytolie vous prévient le jour où la plante en a besoin, pas avant.', points: ['Dose en millilitres', 'Rappels quotidiens', 'Historique des soins'] },
  { id: 'light', title: 'Lumière', text: 'Mesurez une pièce avec le téléphone ou lisez-la sur le plan, pour mettre chaque plante là où elle pousse vraiment.', points: ['Mesure en lux', 'Exposition des fenêtres', 'Conseil de placement'] },
  { id: 'home', title: 'Ma maison', text: 'Dessinez votre plan ou importez-en une photo, placez les fenêtres : chaque plante retrouve sa pièce et son exposition.', points: ['Plan à partir d’une photo', 'Fenêtres orientées', 'Jardin à faire glisser'] },
  { id: 'scan', title: 'En magasin', text: 'Avant d’acheter, photographiez l’étiquette. Phytolie reconnaît la plante et dit si elle se plaira chez vous, pièce par pièce.', points: ['Lecture d’étiquette', 'Besoins de l’espèce', 'Pièce idéale'] },
  { id: 'share', title: 'Partir en vacances', text: 'Confiez l’arrosage à un proche avec un lien limité dans le temps. Vous voyez ce qui a été fait, d’où que vous soyez.', points: ['Lien sans compte', 'Durée choisie', 'Suivi des arrosages'] },
] as const;

function Stars({ rating, size = 14 }: { rating: number; size?: number }) {
  const colors = useThemePalette();
  return <Text accessibilityLabel={`${rating} sur 5`} style={{ fontSize: size, letterSpacing: 2, color: colors.terracotta }}>{'★'.repeat(rating)}<Text style={{ color: colors.line }}>{'★'.repeat(5 - rating)}</Text></Text>;
}

/** A faithful miniature of the app's main screen, used as the hero's product shot. */
function AppPreview({ wide }: { wide: boolean }) {
  const styles = useReadableStyles(baseStyles);
  const rows = [['Monstera', 'Dans 2 jours', night.glow], ['Pothos doré', 'Aujourd’hui', '#F0B37E'], ['Calathea', 'Dans 5 jours', night.glow]] as const;
  return <View style={styles.preview}>
    <View style={styles.previewBar}>
      <Text style={styles.previewBrand}>Phytolie<Text style={{ color: night.water }}>.</Text></Text>
      <View style={styles.previewTabs}>{['Mes plantes', 'À faire', 'Ma maison'].map((tab, index) => <Text key={tab} style={[styles.previewTab, index === 0 && styles.previewTabActive]}>{tab}</Text>)}</View>
    </View>
    <View style={[styles.previewBody, !wide && { flexDirection: 'column' }]}>
      <View style={[styles.previewList, !wide && { width: 'auto' }]}>
        {rows.map(([name, due, dot], index) => <View key={name} style={[styles.previewRow, index === 0 && styles.previewRowActive]}>
          <View style={[styles.previewDot, { backgroundColor: dot }]} />
          <View style={{ flex: 1 }}><Text style={styles.previewName}>{name}</Text><Text style={styles.previewDue}>{due}</Text></View>
        </View>)}
      </View>
      <View style={styles.previewCard}>
        <Image source={botanicalPhoto} resizeMode="cover" style={styles.previewPhoto} aria-hidden />
        <View style={styles.previewCopy}>
          <Text style={styles.previewEyebrow}>Monstera deliciosa · Salon</Text>
          <Text style={styles.previewTitle}>Prochain arrosage dans 2 jours</Text>
          <View style={styles.previewGauge}><View style={styles.previewGaugeFill} /></View>
          <View style={styles.previewChips}>{['450 ml', 'Lumière vive indirecte', '21 °C'].map(chip => <Text key={chip} style={styles.previewChip}>{chip}</Text>)}</View>
        </View>
      </View>
    </View>
  </View>;
}

function Reviews({ onRegister }: { onRegister: () => void }) {
  const styles = useReadableStyles(baseStyles);
  const [list, setList] = useState<ReviewList | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    loadReviews().then(data => { if (active) setList(data); }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, []);
  if (failed) return <Text style={styles.muted}>Les avis ne peuvent pas être chargés pour le moment.</Text>;
  if (!list) return <Text accessibilityLiveRegion="polite" style={styles.muted}>Chargement des avis…</Text>;
  if (!list.reviews.length) return <View style={styles.emptyReviews}>
    <Text style={styles.body}>Aucun avis pour l’instant. Créez votre carnet, puis laissez le premier depuis Mon espace.</Text>
    <ActionButton title="Créer mon carnet" onPress={onRegister} />
  </View>;
  return <View style={{ gap: space.lg }}>
    <View style={styles.average}><Text style={styles.averageValue}>{list.average?.toLocaleString('fr-FR')}</Text><Stars rating={Math.round(list.average ?? 0)} size={18} /><Text style={styles.muted}>{list.count} avis</Text></View>
    <View style={styles.reviewGrid}>
      {list.reviews.map((review, index) => <Reveal key={`${review.name}-${review.createdAt}`} index={index} style={styles.reviewCard}>
        <Stars rating={review.rating} />
        <Text style={styles.reviewText}>« {review.text} »</Text>
        <Text style={styles.reviewName}>{review.name} · {new Date(review.createdAt).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</Text>
      </Reveal>)}
    </View>
  </View>;
}

export function LandingPage({ onLogin, onRegister, onPrivacy, onPreferences }: { onLogin: () => void; onRegister: () => void; onPrivacy: () => void; onPreferences: () => void }) {
  const styles = useReadableStyles(baseStyles);
  const colors = useThemePalette();
  const motion = useMotionEnabled();
  const { width, height } = useWindowDimensions();
  const wide = width >= 900;
  const scroll = useRef<ScrollViewInstance>(null);
  const scrollY = useRef(new Animated.Value(0)).current;
  const still = useRef(new Animated.Value(1).interpolate({ inputRange: [0, 1], outputRange: [0, 1] })).current;
  const [sections, setSections] = useState<Record<string, number>>({});
  const [tab, setTab] = useState<(typeof features)[number]['id']>('water');
  const badge = useRef<ViewInstance>(null);
  const badgeSeen = useInView(badge);
  const place = (key: string) => (event: LayoutChangeEvent) => { const y = event.nativeEvent.layout.y; setSections(current => current[key] === y ? current : { ...current, [key]: y }); };
  const goTo = (key: string) => scroll.current?.scrollTo({ y: Math.max(0, (sections[key] ?? 0) - 16), animated: motion });

  const tilt = motion ? scrollY.interpolate({ inputRange: [0, height * .6], outputRange: [1, 0], extrapolate: 'clamp' }) : null;
  const assemblyTop = sections.assembly ?? height * 1.6;
  const assembly = motion ? scrollY.interpolate({ inputRange: [assemblyTop - height * .95, assemblyTop - height * .2], outputRange: [0, 1], extrapolate: 'clamp' }) : still;
  const drift = motion ? scrollY.interpolate({ inputRange: [0, height], outputRange: [0, -height * .25], extrapolate: 'clamp' }) : 0;
  const plantSize = Math.min(width - 48, wide ? 520 : 420);
  const feature = features.find(item => item.id === tab) ?? features[0];

  return <SafeAreaView style={styles.page}>
    <Animated.ScrollView ref={scroll as never} scrollEventThrottle={16} contentContainerStyle={styles.scroll}
      onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: native })}>
      {/* Hero */}
      <View style={styles.hero}>
        <Animated.View aria-hidden pointerEvents="none" style={[styles.grid, { transform: [{ translateY: drift }] }]}>
          {Array.from({ length: 9 }, (_, i) => <View key={`v${i}`} style={[styles.gridLine, { left: `${(i + 1) * 10}%`, top: 0, bottom: 0, width: 1 }]} />)}
          {Array.from({ length: 7 }, (_, i) => <View key={`h${i}`} style={[styles.gridLine, { top: (i + 1) * 120, left: 0, right: 0, height: 1 }]} />)}
        </Animated.View>
        <View style={styles.nav}>
          <Text style={styles.brand}>Phytolie<Text style={{ color: colors.dew }}>.</Text></Text>
          <View style={styles.navLinks}>
            {wide && <Pressable accessibilityRole="link" onPress={() => goTo('features')} style={styles.navLink}><Text style={styles.navText}>Fonctionnalités</Text></Pressable>}
            {wide && <Pressable accessibilityRole="link" onPress={() => goTo('reviews')} style={styles.navLink}><Text style={styles.navText}>Avis</Text></Pressable>}
            <ActionButton title="Se connecter" secondary onPress={onLogin} />
          </View>
        </View>
        <View style={styles.heroCopy}>
          <View ref={badge} style={styles.badge}><Text style={styles.badgeNew}>Nouveau</Text><ScrambleText text="scanner une plante en magasin" active={badgeSeen} delay={300} style={styles.badgeText} /></View>
          <SplitHeading center text="Vos plantes, enfin comprises." style={[styles.heroTitle, !wide && styles.heroTitleNarrow]} delay={150} />
          <Text style={styles.heroLead}>Phytolie retient chaque arrosage, lit la lumière de votre maison et vous dit quand agir, avant que les feuilles ne jaunissent.</Text>
          <View style={styles.heroActions}>
            <ActionButton title="Créer mon carnet" onPress={onRegister} />
            <ActionButton title="J’ai déjà un compte" secondary onPress={onLogin} />
          </View>
        </View>
        <Animated.View style={[styles.previewStage, tilt && {
          transform: [
            { perspective: 1400 },
            { rotateX: tilt.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '22deg'] }) },
            { scale: tilt.interpolate({ inputRange: [0, 1], outputRange: [1, .92] }) },
          ],
          opacity: tilt.interpolate({ inputRange: [0, 1], outputRange: [1, .75] }),
        }]}>
          <AppPreview wide={wide} />
        </Animated.View>
      </View>

      {/* Assembly */}
      <View onLayout={place('assembly')} style={[styles.section, styles.assembly, wide && styles.assemblyWide]}>
        <View style={[styles.assemblyCopy, wide && { maxWidth: 380 }]}>
          <ScrambleText text="/// ce que phytolie observe" style={styles.mono} active={sections.assembly !== undefined} />
          <Text accessibilityRole="header" style={styles.sectionTitle}>Une plante, quatre repères.</Text>
          <Text style={styles.body}>La lumière qu’elle reçoit, la température de sa pièce, la taille de son pot et son rythme d’arrosage. Phytolie assemble ces repères pour chaque plante et ajuste ses conseils au fil des saisons.</Text>
        </View>
        <AssembledPlant progress={assembly} size={plantSize} />
      </View>

      {/* Features */}
      <View onLayout={place('features')} style={styles.section}>
        <ScrambleText text="/// ce que vous pouvez faire" style={styles.mono} active={sections.features !== undefined} />
        <Text accessibilityRole="header" style={styles.sectionTitle}>Tout le soin, au même endroit.</Text>
        <View accessibilityRole="tablist" style={styles.tabs}>
          {features.map(item => <Pressable key={item.id} accessibilityRole="tab" aria-selected={tab === item.id} accessibilityState={{ selected: tab === item.id }} onPress={() => setTab(item.id)}
            style={[styles.tab, tab === item.id && styles.tabActive]}><Text style={[styles.tabText, tab === item.id && styles.tabTextActive]}>{item.title}</Text></Pressable>)}
        </View>
        <Reveal key={feature.id} distance={10} style={[styles.featureCard, wide && { flexDirection: 'row' }]}>
          <View style={[styles.featureCopy, wide && { flex: 1 }]}><Text style={styles.featureTitle}>{feature.title}</Text><Text style={styles.body}>{feature.text}</Text></View>
          <View style={[styles.featurePoints, wide && { width: 280 }]}>{feature.points.map(point => <View key={point} style={styles.point}><View style={styles.pointDot} /><Text style={styles.pointText}>{point}</Text></View>)}</View>
        </Reveal>
      </View>

      {/* Reviews */}
      <View onLayout={place('reviews')} style={styles.section}>
        <ScrambleText text="/// avis" style={styles.mono} active={sections.reviews !== undefined} />
        <Text accessibilityRole="header" style={styles.sectionTitle}>Ce qu’en disent les jardiniers.</Text>
        <Reviews onRegister={onRegister} />
      </View>

      {/* Call to action */}
      <View style={[styles.section, styles.cta]}>
        <Text accessibilityRole="header" style={[styles.ctaTitle, !wide && styles.heroTitleNarrow]}>Votre première plante vous attend.</Text>
        <Text style={[styles.heroLead, { textAlign: 'center' }]}>Un compte suffit pour retrouver vos plantes et leurs soins sur tous vos appareils.</Text>
        <View style={styles.heroActions}><ActionButton title="Créer mon carnet" onPress={onRegister} /><ActionButton title="Se connecter" secondary onPress={onLogin} /></View>
      </View>

      <LandingFooter onTop={() => scroll.current?.scrollTo({ y: 0, animated: motion })} onPrivacy={onPrivacy} onPreferences={onPreferences} />
    </Animated.ScrollView>
  </SafeAreaView>;
}

const baseStyles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.paper },
  scroll: { flexGrow: 1 },
  hero: { overflow: 'hidden', paddingHorizontal: 24, paddingBottom: 64, alignItems: 'center' },
  grid: { position: 'absolute', left: 0, right: 0, top: 0, height: 1200 },
  gridLine: { position: 'absolute', backgroundColor: palette.line, opacity: .18 },
  nav: { alignSelf: 'stretch', maxWidth: 1180, width: '100%', marginHorizontal: 'auto', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md, paddingVertical: 18 },
  brand: { fontFamily: fonts.editorial, fontSize: 26, fontWeight: '600', color: palette.ink, letterSpacing: -1 },
  navLinks: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  navLink: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  navText: { fontSize: 14, color: palette.muted },
  heroCopy: { alignItems: 'center', gap: 22, maxWidth: 760, paddingTop: 64, paddingBottom: 48 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 5, paddingRight: 14, paddingVertical: 5, borderRadius: 999, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.surface },
  badgeNew: { fontSize: 12, fontWeight: '600', color: palette.surface, backgroundColor: palette.forest, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, overflow: 'hidden' },
  badgeText: { fontFamily: fonts.mono, fontSize: 12, color: palette.muted },
  heroTitle: { fontFamily: fonts.editorial, fontSize: 68, lineHeight: 74, fontWeight: '400', color: palette.ink, letterSpacing: -2.6, textAlign: 'center' },
  heroTitleNarrow: { fontSize: 42, lineHeight: 46, letterSpacing: -1.4 },
  heroLead: { fontSize: 17, lineHeight: 27, color: palette.muted, textAlign: 'center', maxWidth: 560 },
  heroActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.md },
  previewStage: { width: '100%', maxWidth: 1040, transformOrigin: 'center top' } as object,
  preview: { borderRadius: 22, borderWidth: 1, borderColor: 'rgba(159, 216, 196, .22)', backgroundColor: night.deep, padding: 14, gap: 14, boxShadow: '0px 40px 120px rgba(0, 0, 0, .45), 0px 0px 0px 6px rgba(159, 216, 196, .05)' } as object,
  previewBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', paddingHorizontal: 6 },
  previewBrand: { fontFamily: fonts.editorial, fontSize: 18, fontWeight: '600', color: night.text },
  previewTabs: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  previewTab: { fontSize: 12, color: night.soft, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  previewTabActive: { color: night.base, backgroundColor: night.glow, overflow: 'hidden' },
  previewBody: { flexDirection: 'row', gap: 14 },
  previewList: { width: 230, gap: 6 },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12 },
  previewRowActive: { backgroundColor: 'rgba(159, 216, 196, .1)' },
  previewDot: { width: 9, height: 9, borderRadius: 5 },
  previewName: { fontSize: 14, color: night.text, fontWeight: '600' },
  previewDue: { fontSize: 12, color: night.soft },
  previewCard: { flex: 1, minHeight: 240, borderRadius: 16, overflow: 'hidden', backgroundColor: night.base },
  previewPhoto: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, width: '100%', height: '100%', opacity: .55 } as object,
  previewCopy: { flex: 1, justifyContent: 'flex-end', gap: 10, padding: 20, ...(Platform.OS === 'web' ? { backgroundImage: 'linear-gradient(180deg, rgba(7,21,16,0) 20%, rgba(7,21,16,.92) 100%)' } : {}) } as object,
  previewEyebrow: { fontSize: 12, color: night.soft },
  previewTitle: { fontFamily: fonts.editorial, fontSize: 26, lineHeight: 30, color: night.text, letterSpacing: -.6 },
  previewGauge: { height: 6, borderRadius: 3, backgroundColor: 'rgba(234, 244, 239, .16)', overflow: 'hidden', maxWidth: 320 },
  previewGaugeFill: { width: '72%', height: '100%', borderRadius: 3, backgroundColor: night.water },
  previewChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  previewChip: { fontSize: 12, color: night.text, borderWidth: 1, borderColor: 'rgba(234, 244, 239, .28)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  section: { width: '100%', maxWidth: 1180, alignSelf: 'center', paddingHorizontal: 24, paddingVertical: 72, gap: 20 },
  assembly: { alignItems: 'center', overflow: 'hidden' },
  assemblyWide: { flexDirection: 'row', justifyContent: 'space-between', gap: 48 },
  assemblyCopy: { gap: 16, alignSelf: 'stretch', justifyContent: 'center' },
  mono: { fontFamily: fonts.mono, fontSize: 12, color: palette.olive, letterSpacing: .4 },
  sectionTitle: { fontFamily: fonts.editorial, fontSize: 40, lineHeight: 46, color: palette.ink, letterSpacing: -1.4, fontWeight: '400' },
  body: { fontSize: 16, lineHeight: 26, color: palette.muted },
  muted: { fontSize: 14, lineHeight: 22, color: palette.muted },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 5, borderRadius: 999, borderWidth: 1, borderColor: palette.line, alignSelf: 'flex-start', backgroundColor: palette.surface },
  tab: { minHeight: 40, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 999 },
  tabActive: { backgroundColor: palette.sage },
  tabText: { fontSize: 14, color: palette.muted },
  tabTextActive: { color: palette.ink, fontWeight: '600' },
  featureCard: { gap: 24, padding: 28, borderRadius: 22, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.surface },
  featureCopy: { gap: 12 },
  featureTitle: { fontFamily: fonts.editorial, fontSize: 28, color: palette.ink, letterSpacing: -.8 },
  featurePoints: { gap: 10, justifyContent: 'center' },
  point: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 12, backgroundColor: palette.sage },
  pointDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: palette.olive },
  pointText: { fontSize: 14, color: palette.ink },
  average: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  averageValue: { fontFamily: fonts.editorial, fontSize: 44, color: palette.ink, letterSpacing: -1.4 },
  reviewGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  reviewCard: { flexGrow: 1, flexBasis: 300, maxWidth: 560, gap: 12, padding: 22, borderRadius: 18, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.surface },
  reviewText: { fontSize: 16, lineHeight: 25, color: palette.ink },
  reviewName: { fontSize: 13, color: palette.muted },
  emptyReviews: { gap: 16, alignItems: 'flex-start', padding: 24, borderRadius: 18, borderWidth: 1, borderStyle: 'dashed', borderColor: palette.line },
  cta: { alignItems: 'center', paddingVertical: 110, gap: 22 },
  ctaTitle: { fontFamily: fonts.editorial, fontSize: 56, lineHeight: 62, color: palette.ink, letterSpacing: -2, textAlign: 'center', maxWidth: 820 },
});
