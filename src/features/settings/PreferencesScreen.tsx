import { createElement, useEffect, useRef, useState } from 'react';
import { Animated, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import Slider from '@react-native-community/slider';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PanelEntrance } from '../../shared/ui/PanelEntrance';
import { ActionButton } from '../../shared/ui/ActionButton';
import { TEXT_SCALES } from '../../shared/accessibility/accessibility';
import { useAccessibility } from '../../shared/accessibility/AccessibilityProvider';
import { botanicalPhoto, fonts, palette, space, useReadableStyles, useThemePalette } from '../../shared/ui/theme';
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
      <Text accessibilityRole="header" style={styles.heading}>Apparence</Text>
      <View style={styles.setting}><Text style={[styles.body, { flex: 1 }]}>Nuit profonde (surfaces plus sombres)</Text><Switch accessibilityLabel="Nuit profonde" value={settings.darkMode} disabled={!ready} onValueChange={darkMode => update({ darkMode })} trackColor={{ false: colors.line, true: colors.olive }} /></View>
      {settings.highContrast && <Text style={styles.hint}>Le contraste renforcé utilise sa propre palette.</Text>}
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
      {([
        ['highContrast', 'Contraste renforcé'],
        ['simpleFont', 'Police simple, sans empattement'],
        ['spaciousText', 'Interlignes plus espacés'],
      ] as const).map(([key, label]) => <View key={key} style={styles.setting}><Text style={[styles.body, { flex: 1 }]}>{label}</Text><Switch accessibilityLabel={label} disabled={!ready} value={settings[key]} onValueChange={value => update({ [key]: value })} trackColor={{ false: colors.line, true: colors.olive }} /></View>)}
    </View>
    <View style={styles.card}><Text accessibilityRole="header" style={styles.heading}>Aperçu</Text><Text style={styles.body}>Votre plante aime une lumière douce. Vérifiez le terreau avant de l’arroser.</Text></View></>}
    {category === 'Animations' && <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>Animations</Text>
      <View style={styles.setting}><Text style={[styles.body, { flex: 1 }]}>Réduire les animations</Text><Switch accessibilityLabel="Réduire les animations" disabled={!ready} value={settings.reduceMotion} onValueChange={reduceMotion => { update({ reduceMotion }); setPreview(value => value + 1); }} trackColor={{ false: colors.line, true: colors.olive }} /></View>
      <Text style={styles.hint}>{settings.reduceMotion ? 'Les transitions sont désactivées.' : 'Les fiches et les panneaux s’ouvrent avec une transition.'}</Text>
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
  heading: { fontSize: 23, fontWeight: '600', color: palette.ink },
  body: { fontSize: 16, lineHeight: 24, color: palette.ink }, hint: { fontSize: 14, lineHeight: 22, color: palette.muted },
  card: { backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.line, borderRadius: 16, padding: 22, gap: 20 },
  slider: { width: '100%', height: 48 },
  sliderLabels: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: space.xs },
  currentScale: { color: palette.ink, fontSize: 16, fontWeight: '600' },
  setting: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 48 },
  button: { alignSelf: 'flex-start', padding: 16, minHeight: 48, borderRadius: 10, borderWidth: 1, borderColor: palette.olive, backgroundColor: palette.surface },
  buttonText: { color: palette.olive, fontSize: 16, fontWeight: '600' }, error: { color: palette.danger, fontSize: 16 },
});
