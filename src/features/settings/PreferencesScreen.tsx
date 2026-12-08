import { createElement, useEffect, useRef, useState } from 'react';
import { Animated, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import Slider from '@react-native-community/slider';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PanelEntrance } from '../../shared/ui/PanelEntrance';
import { ActionButton } from '../../shared/ui/ActionButton';
import { TEXT_SCALES } from '../../shared/accessibility/accessibility';
import { useAccessibility } from '../../shared/accessibility/AccessibilityProvider';
import { botanicalPhoto, fonts, palette, space, useReadableStyles, useThemePalette } from '../../shared/ui/theme';
import { themes, type ThemeName } from '../../shared/ui/appearance';
import { AccountSecurity } from '../accounts/AccountSecurity';
import type { AccountSession } from '../accounts/accountApi';

type AccountPreferences = { email: string; disabled: boolean; onDisconnect: () => void; session?: AccountSession; onRevoked?: () => void };
function CategoryChevron({ expanded, reduceMotion, color }: { expanded: boolean; reduceMotion: boolean; color: string }) {
  const progress = useRef(new Animated.Value(expanded ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) { progress.setValue(expanded ? 1 : 0); return; }
    const rotation = Animated.timing(progress, { toValue: expanded ? 1 : 0, duration: 210, useNativeDriver: Platform.OS !== 'web' });
    rotation.start();
    return () => rotation.stop();
  }, [expanded, progress, reduceMotion]);
  return <Animated.View aria-hidden style={{ transform: [{ rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '90deg'] }) }] }}><Text style={{ color, fontSize: 22 }}>›</Text></Animated.View>;
}

const themeChoices: { name: ThemeName; title: string; hint: string }[] = [
  { name: 'day', title: 'Jour', hint: 'Clair, pour lire en plein jour' },
  { name: 'night', title: 'Nuit', hint: 'Le jardin de nuit habituel' },
  { name: 'black', title: 'Nuit noire', hint: 'Noir profond, repose les yeux' },
];
// A miniature of the app in the theme's own colours, so each choice shows what it does.
function ThemeCard({ name, title, hint, selected, disabled, onPress }: { name: ThemeName; title: string; hint: string; selected: boolean; disabled: boolean; onPress: () => void }) {
  const styles = useReadableStyles(baseStyles);
  const colors = useThemePalette();
  const t = themes[name];
  return <Pressable accessibilityRole="radio" accessibilityLabel={title} accessibilityHint={hint} aria-checked={selected} accessibilityState={{ checked: selected, disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.themeCard, { borderColor: selected ? colors.olive : colors.line }, selected && { borderWidth: 2, padding: 7 }, pressed && styles.pressed]}>
    <View aria-hidden style={[styles.mini, { backgroundColor: t.paper, borderColor: t.line }]}>
      <View style={[styles.miniSun, { backgroundColor: name === 'day' ? t.terracotta : t.forest, opacity: name === 'black' ? .55 : .9 }]} />
      <View style={[styles.miniCard, { backgroundColor: t.surface, borderColor: t.line }]}>
        <View style={[styles.miniLine, { backgroundColor: t.ink, width: '70%' }]} />
        <View style={[styles.miniLine, { backgroundColor: t.muted, width: '48%' }]} />
        <View style={[styles.miniPill, { backgroundColor: t.forest }]} />
      </View>
    </View>
    <View style={styles.themeCopy}>
      <Text style={styles.themeTitle}>{title}</Text>
      {selected && <View aria-hidden style={[styles.check, { backgroundColor: colors.olive }]}><Text style={[styles.checkMark, { color: colors.paper }]}>✓</Text></View>}
    </View>
    <Text style={styles.themeHint}>{hint}</Text>
  </Pressable>;
}
function SettingRow({ label, hint, value, disabled, onChange, last }: { label: string; hint?: string; value: boolean; disabled: boolean; onChange: (value: boolean) => void; last?: boolean }) {
  const styles = useReadableStyles(baseStyles);
  const colors = useThemePalette();
  return <View style={[styles.row, !last && styles.rowDivider]}>
    <View style={styles.rowCopy}><Text style={styles.rowLabel}>{label}</Text>{!!hint && <Text style={styles.themeHint}>{hint}</Text>}</View>
    <Switch accessibilityLabel={label} disabled={disabled} value={value} onValueChange={onChange} trackColor={{ false: colors.line, true: colors.olive }} />
  </View>;
}

const categories = [
  { name: 'Apparence', mark: '◐', hint: 'Thème et couleurs' },
  { name: 'Lecture', mark: 'Aa', hint: 'Taille, contraste et confort' },
  { name: 'Animations', mark: '↝', hint: 'Transitions et aperçu' },
  { name: 'Compte', mark: '◎', hint: 'Session et sécurité' },
] as const;

export function PreferencesDrawer({ visible, onClose, account }: { visible: boolean; onClose: () => void; account?: AccountPreferences }) {
  const styles = useReadableStyles(baseStyles);
  return <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
    <View style={styles.overlay}>
      <Pressable aria-hidden accessible={false} focusable={false} style={StyleSheet.absoluteFill} onPress={onClose} />
      <View style={styles.drawer}>{visible && <PanelEntrance direction="right">
        <SafeAreaView accessibilityViewIsModal style={styles.drawerContent}><PreferencesScreen account={account} onClose={onClose} /></SafeAreaView>
      </PanelEntrance>}</View>
    </View>
  </Modal>;
}

function PreferencesScreen({ account, onClose }: { account?: AccountPreferences; onClose: () => void }) {
  const { settings, ready, error, update, reset } = useAccessibility();
  const styles = useReadableStyles(baseStyles);
  const colors = useThemePalette();
  const [category, setCategory] = useState<(typeof categories)[number]['name'] | null>('Apparence');
  const [preview, setPreview] = useState(0);
  const scaleIndex = TEXT_SCALES.indexOf(settings.textScale);
  const scaleLabel = `${Math.round(settings.textScale * 100)} %`;
  function setScale(index: number) {
    const textScale = TEXT_SCALES[Math.round(index)];
    if (textScale !== undefined && textScale !== settings.textScale) update({ textScale });
  }
  const categorySettings = <>
    {category === 'Compte' && account && <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>Mon compte</Text>
      <Text selectable style={styles.body}>{account.email}</Text>
      <Pressable accessibilityRole="button" disabled={account.disabled} accessibilityState={{ disabled: account.disabled }} onPress={account.onDisconnect} style={[styles.button, account.disabled && { opacity: .5 }]}><Text style={styles.buttonText}>Se déconnecter ↗</Text></Pressable>
      {account.session && account.onRevoked && <AccountSecurity session={account.session} disabled={account.disabled} onRevoked={account.onRevoked} />}
    </View>}
    {category === 'Apparence' && <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>Thème</Text>
      <View accessibilityRole="radiogroup" aria-label="Thème" style={styles.themeGrid}>
        {themeChoices.map(choice => <ThemeCard key={choice.name} {...choice} selected={settings.theme === choice.name} disabled={!ready} onPress={() => update({ theme: choice.name })} />)}
      </View>
      {settings.highContrast && <Text style={styles.hint}>Le contraste renforcé est activé : il remplace le thème tant qu’il reste allumé.</Text>}
    </View>}
    {category === 'Lecture' && <>
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>Taille du texte</Text>
      {Platform.OS === 'web' ? createElement('input', {
        type: 'range',
        'aria-label': 'Taille du texte',
        'aria-valuetext': scaleLabel,
        min: 0, max: TEXT_SCALES.length - 1, step: 1, value: scaleIndex, disabled: !ready,
        onChange: (event) => setScale(Number(event.currentTarget.value)),
        style: { width: '100%', height: 48, margin: 0, accentColor: colors.forest },
      }) : <Slider
        accessibilityLabel="Taille du texte"
        accessibilityValue={{ min: 0, max: TEXT_SCALES.length - 1, now: scaleIndex, text: scaleLabel }}
        minimumValue={0} maximumValue={TEXT_SCALES.length - 1} step={1}
        value={scaleIndex} disabled={!ready}
        minimumTrackTintColor={colors.forest} maximumTrackTintColor={colors.line} thumbTintColor={colors.olive}
        onValueChange={setScale}
        style={styles.slider}
      />}
      <View style={styles.sliderLabels}><Text style={styles.hint}>100 %</Text><Text style={styles.currentScale}>{scaleLabel}</Text><Text style={styles.hint}>200 %</Text></View>
    </View>
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>Lecture et confort</Text>
      <View>{([
        ['highContrast', 'Contraste renforcé', 'Noir sur blanc, bords marqués'],
        ['simpleFont', 'Police simple', 'Sans empattement, plus lisible'],
        ['spaciousText', 'Interlignes espacés', 'Plus d’air entre les lignes'],
      ] as const).map(([key, label, hint], index) => <SettingRow key={key} label={label} hint={hint} last={index === 2} disabled={!ready} value={settings[key]} onChange={value => update({ [key]: value })} />)}</View>
    </View>
    <View style={styles.card}><Text accessibilityRole="header" style={styles.heading}>Aperçu</Text><Text style={styles.body}>Votre plante aime une lumière douce. Vérifiez le terreau avant de l’arroser.</Text></View></>}
    {category === 'Animations' && <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>Animations</Text>
      <SettingRow label="Réduire les animations" hint={settings.reduceMotion ? 'Les transitions sont désactivées.' : 'Les fiches et les panneaux s’ouvrent avec une transition.'} last disabled={!ready} value={settings.reduceMotion} onChange={reduceMotion => { update({ reduceMotion }); setPreview(value => value + 1); }} />
      <View style={styles.previewZone}><PanelEntrance key={preview} direction="left" fill={false}><View style={styles.preview}><Text style={styles.body}>Aperçu de la transition</Text></View></PanelEntrance></View>
      <ActionButton title="Rejouer l’animation" secondary disabled={!ready || settings.reduceMotion} onPress={() => setPreview(value => value + 1)} />
    </View>}
    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    {category !== 'Compte' && <ActionButton title="Rétablir les réglages par défaut" secondary disabled={!ready} onPress={reset} />}
  </>;

  return <View style={styles.page}>
    <View style={styles.drawerHeader}>
      <View style={styles.headerCopy}><Text style={styles.brand}>Phytolie</Text><Text accessibilityRole="header" style={styles.title}>Paramètres</Text></View>
      <Image source={botanicalPhoto} resizeMode="cover" aria-hidden style={styles.headerImage} />
      <Pressable accessibilityRole="button" accessibilityLabel="Fermer" onPress={onClose}
        style={({ pressed }) => [styles.close, pressed && styles.pressed]}><Text aria-hidden style={styles.closeText}>×</Text></Pressable>
    </View>
    <ScrollView contentContainerStyle={styles.sections} keyboardShouldPersistTaps="handled">
      <View style={styles.categories}>
        {categories.filter(item => item.name !== 'Compte' || !!account).map(({ name, mark, hint }) => {
          const active = category === name;
          return <View key={name} style={styles.categoryGroup}>
            <Pressable accessibilityRole="button" accessibilityLabel={name} accessibilityHint={hint}
            aria-expanded={active} accessibilityState={{ expanded: active }} onPress={() => setCategory(active ? null : name)}
            style={({ pressed }) => [styles.category, active && styles.categoryActive, pressed && styles.pressed]}>
            <View aria-hidden style={[styles.categoryIcon, active && styles.categoryIconActive]}><Text style={[styles.glyph, active && styles.glyphActive]}>{mark}</Text></View>
            <View style={styles.categoryCopy}><Text style={styles.categoryTitle}>{name}</Text><Text style={styles.categoryHint}>{hint}</Text></View>
            <CategoryChevron expanded={active} reduceMotion={settings.reduceMotion} color={colors.olive} />
            </Pressable>
            {active && <PanelEntrance variant="content" fill={false}><View style={styles.categoryContent}>{categorySettings}</View></PanelEntrance>}
          </View>;
        })}
      </View>
    </ScrollView>
  </View>;
}
const baseStyles = StyleSheet.create({
  overlay: { flex: 1, flexDirection: 'row', justifyContent: 'flex-start', backgroundColor: 'rgba(12, 30, 20, .48)' },
  drawer: { width: '94%', maxWidth: 440 },
  drawerContent: { flex: 1, backgroundColor: palette.paper, borderRightWidth: 1, borderColor: palette.line },
  page: { flex: 1 },
  drawerHeader: { flexDirection: 'row', alignItems: 'center', backgroundColor: palette.sage, borderBottomWidth: 1, borderColor: palette.line, gap: space.sm, padding: space.lg },
  headerCopy: { flex: 1, minWidth: 0, gap: space.xs },
  brand: { color: palette.olive, fontSize: 14, fontWeight: '600' },
  headerImage: { width: 54, height: 64, borderRadius: 28 },
  close: { width: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.surface, borderRadius: 24 },
  closeText: { color: palette.ink, fontSize: 22, lineHeight: 28 },
  categories: { gap: space.xs, paddingBottom: space.md, borderBottomWidth: 1, borderColor: palette.line },
  category: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.sm, borderRadius: 12, borderLeftWidth: 3, borderColor: 'transparent' },
  categoryActive: { backgroundColor: palette.sage, borderColor: palette.olive },
  categoryIcon: { minWidth: 38, minHeight: 38, padding: space.xs, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.surface },
  categoryIconActive: { backgroundColor: palette.forest },
  glyph: { color: palette.olive, fontSize: 16, fontWeight: '600' },
  glyphActive: { color: palette.onTerracotta },
  categoryCopy: { flex: 1, minWidth: 0, gap: 2 },
  categoryTitle: { color: palette.ink, fontSize: 15, fontWeight: '600' },
  categoryHint: { color: palette.muted, fontSize: 12, lineHeight: 17 },
  categoryGroup: { gap: space.sm },
  pressed: { opacity: .65 },
  sections: { padding: space.lg, gap: space.lg },
  categoryContent: { gap: space.md, paddingBottom: space.md },
  previewZone: { overflow: 'hidden' },
  preview: { backgroundColor: palette.sage, padding: 16, borderRadius: 12 },
  title: { fontFamily: fonts.editorial, fontSize: 24, color: palette.ink },
  heading: { fontSize: 19, fontWeight: '600', color: palette.ink },
  body: { fontSize: 16, lineHeight: 24, color: palette.ink }, hint: { fontSize: 14, lineHeight: 22, color: palette.muted },
  card: { backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.line, borderRadius: 18, padding: 20, gap: 16 },
  themeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  themeCard: { flexGrow: 1, flexBasis: 110, minWidth: 104, borderWidth: 1, borderRadius: 16, padding: 8, gap: 6, backgroundColor: palette.paper },
  mini: { height: 78, borderRadius: 10, borderWidth: 1, padding: 8, justifyContent: 'flex-end', overflow: 'hidden' },
  miniSun: { position: 'absolute', top: 8, right: 10, width: 14, height: 14, borderRadius: 7 },
  miniCard: { borderRadius: 7, borderWidth: 1, padding: 6, gap: 4 },
  miniLine: { height: 4, borderRadius: 2 },
  miniPill: { width: 26, height: 8, borderRadius: 4, marginTop: 2 },
  themeCopy: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.xs, paddingHorizontal: 4 },
  themeTitle: { color: palette.ink, fontSize: 15, fontWeight: '600' },
  themeHint: { color: palette.muted, fontSize: 12, lineHeight: 17, paddingHorizontal: 4 },
  check: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  checkMark: { fontSize: 12, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 56, paddingVertical: space.sm },
  rowDivider: { borderBottomWidth: 1, borderColor: palette.sage },
  rowCopy: { flex: 1, minWidth: 0, gap: 2 },
  rowLabel: { color: palette.ink, fontSize: 16, fontWeight: '500' },
  slider: { width: '100%', height: 48 },
  sliderLabels: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: space.xs },
  currentScale: { color: palette.ink, fontSize: 16, fontWeight: '600' },
  setting: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 48 },
  button: { alignSelf: 'flex-start', padding: 16, minHeight: 48, borderRadius: 10, borderWidth: 1, borderColor: palette.olive, backgroundColor: palette.surface },
  buttonText: { color: palette.olive, fontSize: 16, fontWeight: '600' }, error: { color: palette.danger, fontSize: 16 },
});
