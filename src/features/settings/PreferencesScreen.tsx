import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PanelEntrance } from '../../shared/ui/PanelEntrance';
import { ActionButton } from '../../shared/ui/ActionButton';
import { TEXT_SCALES } from '../../shared/accessibility/accessibility';
import { useAccessibility } from '../../shared/accessibility/AccessibilityProvider';
import { fonts, palette, useReadableStyles, useThemePalette } from '../../shared/ui/theme';
import { AccountSecurity } from '../accounts/AccountSecurity';
import type { AccountSession } from '../accounts/accountApi';

type AccountPreferences = { email: string; disabled: boolean; onDisconnect: () => void; session?: AccountSession; onRevoked?: () => void };
const categories = ['Apparence', 'Lecture', 'Animations', 'Compte'] as const;

export function PreferencesDrawer({ visible, onClose, account }: { visible: boolean; onClose: () => void; account?: AccountPreferences }) {
  const styles = useReadableStyles(baseStyles);
  return <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
    <View style={styles.overlay}>
      <Pressable aria-hidden accessible={false} focusable={false} style={StyleSheet.absoluteFill} onPress={onClose} />
      <View style={styles.drawer}>{visible && <PanelEntrance direction="left">
        <SafeAreaView accessibilityViewIsModal style={styles.drawerContent}><PreferencesScreen account={account} onClose={onClose} /></SafeAreaView>
      </PanelEntrance>}</View>
    </View>
  </Modal>;
}

function PreferencesScreen({ account, onClose }: { account?: AccountPreferences; onClose: () => void }) {
  const { settings, ready, error, update, reset } = useAccessibility();
  const styles = useReadableStyles(baseStyles);
  const colors = useThemePalette();
  const [category, setCategory] = useState<(typeof categories)[number]>('Apparence');
  const [preview, setPreview] = useState(0);
  return <View style={styles.page}>
    <View style={styles.drawerHeader}><Text accessibilityRole="header" style={styles.title}>Paramètres</Text><ActionButton title="Fermer" secondary onPress={onClose} /></View>
    <ScrollView contentContainerStyle={styles.sections} keyboardShouldPersistTaps="handled">
    <View style={styles.categories}>{categories.filter(item => item !== 'Compte' || !!account).map(item =>
      <ActionButton key={item} title={item} selected={category === item} onPress={() => setCategory(item)} />
    )}</View>
    {category === 'Compte' && account && <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>Mon compte</Text>
      <Text selectable style={styles.body}>{account.email}</Text>
      <Pressable accessibilityRole="button" disabled={account.disabled} accessibilityState={{ disabled: account.disabled }} onPress={account.onDisconnect} style={[styles.button, account.disabled && { opacity: .5 }]}><Text style={styles.buttonText}>Se déconnecter ↗</Text></Pressable>
      {account.session && account.onRevoked && <AccountSecurity session={account.session} disabled={account.disabled} onRevoked={account.onRevoked} />}
    </View>}
    {category === 'Apparence' && <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>Apparence</Text>
      <View style={styles.setting}><Text style={[styles.body, { flex: 1 }]}>Mode sombre</Text><Switch accessibilityLabel="Mode sombre" value={settings.darkMode} disabled={!ready} onValueChange={darkMode => update({ darkMode })} trackColor={{ false: colors.line, true: colors.olive }} /></View>
      {settings.highContrast && <Text style={styles.hint}>Le contraste renforcé utilise sa propre palette.</Text>}
    </View>}
    {category === 'Lecture' && <>
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>Taille du texte</Text>
      <View style={styles.options}>{TEXT_SCALES.map(textScale => <Pressable key={textScale} accessibilityRole="button" accessibilityLabel={`Taille du texte ${Math.round(textScale * 100)} pour cent`} aria-pressed={settings.textScale === textScale} accessibilityState={{ selected: settings.textScale === textScale, disabled: !ready }} disabled={!ready} onPress={() => update({ textScale })} style={[styles.button, settings.textScale === textScale && styles.selected]}><Text style={[styles.buttonText, settings.textScale === textScale && { color: colors.ink }]}>{settings.textScale === textScale ? '✓ ' : ''}{Math.round(textScale * 100)} %</Text></Pressable>)}</View>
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
    </ScrollView>
  </View>;
}
const baseStyles = StyleSheet.create({
  overlay: { flex: 1, flexDirection: 'row', justifyContent: 'flex-end', backgroundColor: 'rgba(12, 30, 20, .42)' },
  drawer: { width: '100%', maxWidth: 520 },
  drawerContent: { flex: 1, backgroundColor: palette.paper, borderLeftWidth: 1, borderColor: palette.line },
  page: { flex: 1 },
  drawerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, padding: 16 },
  categories: { flexDirection: 'row', flexWrap: 'wrap', paddingBottom: 16, gap: 8, borderBottomWidth: 1, borderColor: palette.line },
  sections: { padding: 16, paddingTop: 0, gap: 16 },
  previewZone: { overflow: 'hidden' },
  preview: { backgroundColor: palette.sage, padding: 16, borderRadius: 12 },
  title: { fontFamily: fonts.editorial, fontSize: 32, color: palette.ink },
  heading: { fontSize: 23, fontWeight: '600', color: palette.ink },
  body: { fontSize: 16, lineHeight: 24, color: palette.ink }, hint: { fontSize: 14, lineHeight: 22, color: palette.muted },
  card: { backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.line, borderRadius: 16, padding: 22, gap: 20 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  setting: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 48 },
  button: { alignSelf: 'flex-start', padding: 16, minHeight: 48, borderRadius: 10, borderWidth: 1, borderColor: palette.olive, backgroundColor: palette.surface },
  selected: { backgroundColor: palette.sage, borderColor: palette.olive }, buttonText: { color: palette.olive, fontSize: 16, fontWeight: '600' }, error: { color: palette.danger, fontSize: 16 },
});
