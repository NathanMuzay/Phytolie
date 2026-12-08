// Closing screen in the manner of Immersive Garden's project pages: a dark undergrowth,
// one large contact line in the middle, small links pinned to the corners.
import { useRef } from 'react';
import { Image, Linking, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View, type PressableStateCallbackType, type ViewInstance } from 'react-native';

const hovered = (state: PressableStateCallbackType) => !!(state as { hovered?: boolean }).hovered;
import { night } from '../../shared/ui/appearance';
import { botanicalPhoto, fonts, useReadableStyles } from '../../shared/ui/theme';
import { ScrambleText, useInView } from '../../shared/ui/ScrambleText';
import { privacyNotice } from '../privacy/privacy';

/** Public information shown at the bottom of the landing page. Edit here. */
export const siteInfo = {
  author: privacyNotice.controller,
  email: privacyNotice.email,
  tagline: 'Carnet de soins pour plantes d’intérieur',
  source: 'https://github.com/NathanMuzay/Phytolie',
  year: 2026,
};

function FooterLink({ label, onPress, hint }: { label: string; onPress: () => void; hint?: string }) {
  const styles = useReadableStyles(baseStyles);
  return <Pressable accessibilityRole="link" accessibilityHint={hint} onPress={onPress} style={state => [styles.link, hovered(state) && styles.linkHover]}>
    <Text style={styles.linkText}>{label}</Text>
  </Pressable>;
}

export function LandingFooter({ onTop, onPrivacy, onPreferences }: { onTop: () => void; onPrivacy: () => void; onPreferences: () => void }) {
  const styles = useReadableStyles(baseStyles);
  const { width, height } = useWindowDimensions();
  const holder = useRef<ViewInstance>(null);
  const seen = useInView(holder);
  const narrow = width < 640;
  const open = (url: string) => void Linking.openURL(url).catch(() => {});
  return <View ref={holder} style={[styles.footer, { minHeight: Math.max(540, Math.min(height, 820)) }]}>
    <Image source={botanicalPhoto} resizeMode="cover" aria-hidden style={styles.undergrowth} />
    <View aria-hidden pointerEvents="none" style={styles.shade} />
    <Pressable accessibilityRole="button" onPress={onTop} style={styles.top}><Text style={styles.linkText}>Remonter ↑</Text></Pressable>
    <View style={styles.center}>
      <ScrambleText text="une question, une idée ?" active={seen} style={styles.kicker} />
      <Pressable accessibilityRole="link" accessibilityLabel={`Écrire à ${siteInfo.email}`} onPress={() => open(`mailto:${siteInfo.email}?subject=${encodeURIComponent('Phytolie')}`)}
        style={state => [styles.mailWrap, hovered(state) && styles.mailHover]}>
        <Text style={[styles.mail, narrow && styles.mailNarrow]}>{siteInfo.email}</Text>
      </Pressable>
    </View>
    <View style={styles.credits}>
      <Text style={styles.credit}>Phytolie — {siteInfo.tagline}</Text>
      <Text style={styles.credit}>Conçu et développé par {siteInfo.author}</Text>
    </View>
    <View style={[styles.corners, narrow && styles.cornersNarrow]}>
      <View style={styles.cornerGroup}>
        <FooterLink label="Confidentialité" onPress={onPrivacy} />
        <FooterLink label="Paramètres" onPress={onPreferences} />
      </View>
      <View style={styles.cornerGroup}>
        <FooterLink label="Code source ↗" hint="Ouvre GitHub dans le navigateur" onPress={() => open(siteInfo.source)} />
        <Text style={styles.linkText}>© {siteInfo.year}</Text>
      </View>
    </View>
  </View>;
}

const baseStyles = StyleSheet.create({
  footer: { backgroundColor: '#030806', overflow: 'hidden', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingTop: 22, paddingBottom: 26 },
  undergrowth: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, width: '100%', height: '100%', opacity: .2, ...(Platform.OS === 'web' ? { filter: 'grayscale(.4) brightness(.55) contrast(1.15)' } : {}) } as object,
  shade: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, ...(Platform.OS === 'web' ? { backgroundImage: 'radial-gradient(ellipse at 50% 45%, rgba(3, 8, 6, .1) 0%, rgba(3, 8, 6, .85) 70%, #030806 100%)' } : { backgroundColor: 'rgba(3, 8, 6, .55)' }) } as object,
  top: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  center: { alignItems: 'center', gap: 14, paddingVertical: 40, maxWidth: '100%' },
  kicker: { fontFamily: fonts.mono, fontSize: 12, color: night.soft, letterSpacing: .4 },
  mailWrap: { borderBottomWidth: 1, borderColor: 'rgba(234, 244, 239, .35)', paddingBottom: 6, maxWidth: '100%' },
  mailHover: { borderColor: night.glow },
  mail: { fontFamily: fonts.editorial, fontSize: 44, lineHeight: 52, fontWeight: '300', color: night.text, letterSpacing: -1.2, textAlign: 'center' },
  mailNarrow: { fontSize: 24, lineHeight: 32, letterSpacing: -.4 },
  credits: { alignItems: 'center', gap: 4, marginBottom: 18 },
  credit: { fontSize: 12, lineHeight: 18, color: night.soft, textAlign: 'center' },
  corners: { alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16 },
  cornersNarrow: { flexDirection: 'column', alignItems: 'center' },
  cornerGroup: { flexDirection: 'row', alignItems: 'center', gap: 18, flexWrap: 'wrap' },
  link: { minHeight: 44, justifyContent: 'center' },
  linkHover: { opacity: .7 },
  linkText: { fontSize: 13, color: night.text },
});
