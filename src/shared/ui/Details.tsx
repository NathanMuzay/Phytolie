// Progressive disclosure: explanations, sources and caveats stay one tap away instead of
// filling the screen. A small "Plus de détails" link opens them in place.
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { DisclosureMark } from './DisclosureMark';
import { Reveal } from './motion';
import { palette, useReadableStyles } from './theme';

export function Details({ children, label = 'Plus de détails', openLabel = 'Moins de détails', style }: {
  children: ReactNode; label?: string; openLabel?: string; style?: StyleProp<ViewStyle>;
}) {
  const styles = useReadableStyles(baseStyles);
  const [open, setOpen] = useState(false);
  return <View style={[styles.wrap, style]}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={styles.toggle} hitSlop={8}>
      <DisclosureMark expanded={open} style={styles.mark} />
      <Text style={styles.label}>{open ? openLabel : label}</Text>
    </Pressable>
    {open && <Reveal distance={6} scale={1} style={styles.body}>{children}</Reveal>}
  </View>;
}

/** Plain explanatory text inside a Details block. */
export function DetailText({ children }: { children: ReactNode }) {
  const styles = useReadableStyles(baseStyles);
  return <Text style={styles.text}>{children}</Text>;
}

const baseStyles = StyleSheet.create({
  wrap: { gap: 8, alignSelf: 'stretch' },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingVertical: 4, paddingHorizontal: 2 },
  mark: { width: 12, fontSize: 15, lineHeight: 18, color: palette.olive, textAlign: 'center' },
  label: { fontSize: 13, fontWeight: '600', color: palette.olive },
  body: { gap: 6, paddingLeft: 12, borderLeftWidth: 1, borderLeftColor: palette.line },
  text: { fontSize: 13, lineHeight: 20, color: palette.muted },
});
