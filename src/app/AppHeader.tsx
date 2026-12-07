import { ActionButton } from '../shared/ui/ActionButton';
import { useState } from 'react';
import { isRunningInExpoGo } from 'expo';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fonts, palette, useReadableStyles } from '../shared/ui/theme';
import { useAccessibility } from '../shared/accessibility/AccessibilityProvider';
import { mainPages, type Page } from './navigation';
import { SlidingIndicator, useSlidingIndicator } from '../shared/ui/motion';

type Indicator = ReturnType<typeof useSlidingIndicator>;

function indicatorKey(page: Page) { const active = activePage(page); return mainPages.slice(0, 3).some(item => item.id === active) ? active : ["settings", "caretaker", "privacy"].includes(page) ? "more" : ""; }
function activePage(page: Page): Page { return page === 'new' || page.startsWith('plant/') || page.startsWith('edit/') ? 'garden' : page; }
function MorePages({ page, navigate, large = false, indicator }: { page: Page; navigate: (page: Page) => void; large?: boolean; indicator: Indicator }) {
  const styles = useReadableStyles(baseStyles);
  const { settings } = useAccessibility();
  const [open, setOpen] = useState(false);
  const secondary = ['settings', 'caretaker', 'privacy'].includes(page);
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Plus de pages" accessibilityState={{ expanded: open, selected: secondary }} onLayout={indicator.register('more')} onPress={() => setOpen(true)} style={({ pressed }) => [styles.navItem, large && styles.navItemLarge, secondary && !indicator.ready && styles.active, pressed && styles.pressed]}><Text style={[styles.navText, secondary && styles.selectedText]}>Plus</Text></Pressable>
    <Modal visible={open} transparent animationType={Platform.OS === 'web' || settings.reduceMotion ? 'none' : 'fade'} onRequestClose={() => setOpen(false)}>
      <SafeAreaView style={styles.overlay}><View accessibilityViewIsModal style={styles.menuPanel}><View style={styles.menuHeading}><Text accessibilityRole="header" style={styles.menuTitle}>Votre espace</Text><Pressable accessibilityRole="button" accessibilityLabel="Fermer le menu" onPress={() => setOpen(false)} style={styles.close}><Text style={styles.navText}>Fermer ×</Text></Pressable></View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.menuContent}>{mainPages.slice(3).filter(item => item.id !== 'preferences').map(item => <Pressable key={item.id} accessibilityRole="button" aria-current={page === item.id ? 'page' : undefined} accessibilityState={{ selected: page === item.id }} onPress={() => { setOpen(false); navigate(item.id); }} style={[styles.menuItem, page === item.id && styles.active]}><View style={{ flex: 1, gap: 5 }}><Text style={styles.menuLabel}>{item.label}</Text><Text style={styles.description}>{item.description}</Text></View><Text style={styles.navText}>→</Text></Pressable>)}</ScrollView>
      </View></SafeAreaView>
    </Modal>
  </>;
}
function PrimaryLinks({ page, navigate, dueCount, large = false, indicator }: { page: Page; navigate: (page: Page) => void; dueCount: number; large?: boolean; indicator: Indicator }) {
  const styles = useReadableStyles(baseStyles);
  return <>{mainPages.slice(0, 3).map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`${item.label}${item.id === 'tasks' && dueCount ? `, ${dueCount} plantes à vérifier` : ''}`} aria-current={activePage(page) === item.id ? 'page' : undefined} accessibilityState={{ selected: activePage(page) === item.id }} onLayout={indicator.register(item.id)} onPress={() => navigate(item.id)} style={({ pressed }) => [styles.navItem, large && styles.navItemLarge, activePage(page) === item.id && !indicator.ready && styles.active, pressed && styles.pressed]}><Text style={[styles.navText, activePage(page) === item.id && styles.selectedText]}>{item.label}</Text>{item.id === 'tasks' && dueCount > 0 && <Text style={styles.badge}>{dueCount}</Text>}</Pressable>)}</>;
}
export function AppHeader({ page, navigate, dueCount, wide, onPreferences }: { onPreferences: () => void; page: Page; navigate: (page: Page) => void; dueCount: number; wide: boolean }) {
  const styles = useReadableStyles(baseStyles);
  const indicator = useSlidingIndicator(indicatorKey(page));
  return <View style={[styles.header, wide && styles.headerWide, !wide && Platform.OS !== 'web' && isRunningInExpoGo() && { paddingRight: 72 }]}>
    <Pressable accessibilityRole="link" accessibilityLabel="Phytolie — Retour à mes plantes" onPress={() => navigate('garden')} style={styles.brandLink}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.65} style={styles.brand}>Phytolie<Text style={styles.brandDot}>.</Text></Text></Pressable>
    {wide ? <View style={styles.navigation}><SlidingIndicator indicator={indicator} style={styles.indicator} /><PrimaryLinks page={page} navigate={navigate} dueCount={dueCount} indicator={indicator} /><MorePages page={page} navigate={navigate} indicator={indicator} /></View> : null}
    <ActionButton title="Paramètres" secondary onPress={onPreferences} />
  </View>;
}
export function AppBottomNav({ page, navigate, dueCount }: { page: Page; navigate: (page: Page) => void; dueCount: number }) {
  const styles = useReadableStyles(baseStyles);
  const { settings } = useAccessibility();
  const { width } = useWindowDimensions();
  const large = width < 600 && settings.textScale >= 1.5;
  const indicator = useSlidingIndicator(indicatorKey(page));
  return <View accessibilityLabel="Navigation principale" style={[styles.bottom, large && { flexWrap: 'wrap' }]}><SlidingIndicator indicator={indicator} style={styles.indicator} /><PrimaryLinks page={page} navigate={navigate} dueCount={dueCount} large={large} indicator={indicator} /><MorePages page={page} navigate={navigate} large={large} indicator={indicator} /></View>;
}
const baseStyles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingVertical: 14, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexShrink: 0 }, headerWide: { paddingHorizontal: 40, paddingVertical: 18, flexWrap: 'wrap' }, brandLink: { flexShrink: 1, gap: 3 }, brand: { fontFamily: fonts.editorial, fontSize: 30, fontWeight: '600', color: palette.ink, letterSpacing: -1.4 }, brandDot: { color: palette.dew }, subtitle: { fontFamily: fonts.annotation, fontSize: 9, letterSpacing: 1.2, color: palette.muted },
  navigation: { flex: 1, maxWidth: 560, minWidth: 440, flexDirection: 'row', flexWrap: 'wrap', gap: 4, padding: 5, borderRadius: 999, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.sage }, navItem: { minHeight: 44, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999, gap: 6, flexGrow: 1, flexBasis: 0, minWidth: 68 }, active: { backgroundColor: palette.sage }, pressed: { opacity: .65 }, navText: { color: palette.muted, fontSize: 13, textAlign: 'center', flexShrink: 1 }, selectedText: { color: palette.ink, fontWeight: '600' }, badge: { fontSize: 10, paddingHorizontal: 6, paddingVertical: 3, backgroundColor: palette.dew, color: palette.surface, borderRadius: 10 },
  navItemLarge: { flexBasis: '40%', minWidth: 0 },
  indicator: { backgroundColor: palette.sage, borderRadius: 999 },
  bottom: { flexDirection: 'row', margin: 10, marginTop: 0, borderRadius: 26, borderWidth: 1, borderColor: palette.sage, backgroundColor: palette.surface, padding: 6, gap: 4, flexShrink: 0, boxShadow: '0px 6px 24px rgba(16, 48, 42, .12)' },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(12, 30, 20, .4)' }, menuPanel: { maxHeight: '85%', width: '100%', maxWidth: 560, alignSelf: 'center', borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: palette.surface, padding: 20 }, menuHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }, menuTitle: { fontFamily: fonts.editorial, fontSize: 28, color: palette.ink, flexShrink: 1 }, close: { minHeight: 48, justifyContent: 'center', padding: 8 }, menuContent: { paddingVertical: 16, gap: 8 }, menuItem: { minHeight: 64, padding: 14, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }, menuLabel: { color: palette.ink, fontSize: 16, fontWeight: '600' }, description: { color: palette.muted, fontSize: 12, lineHeight: 19 },
});
