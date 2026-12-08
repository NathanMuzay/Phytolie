import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import { night } from './appearance';
import { cssAnimation, ScalePressable } from './motion';
import { palette, space, useReadableStyles, useThemePalette } from './theme';
import { useAccessibility } from '../accessibility/AccessibilityProvider';

const web = Platform.OS === 'web';
// Grain drawn by the browser itself (SVG turbulence), no image download.
const grain = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='g'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .9 -.35'/></filter><rect width='100%' height='100%' filter='url(#g)'/></svg>`)}")`;

/**
 * Noise ring (after Aceternity's Noise Background): a slowly drifting gradient of the
 * garden's lights (chlorophyll, dew, pollen) under a fine grain, framing the button.
 * Primary buttons drift all the time, secondary ones only while hovered.
 */
function noiseRing(colors: string[], kind: 'primary' | 'secondary') {
  const name = `noise-${kind}-${colors.join('').replace(/[^a-z0-9]/gi, '')}`;
  return cssAnimation(name, `
    @keyframes phyto-noise-drift { 0% { background-position: 0 0, 0% 50%; } 50% { background-position: 0 0, 100% 50%; } 100% { background-position: 0 0, 0% 50%; } }
    [data-noise="${name}"] {
      background-image: ${grain}, linear-gradient(115deg, ${colors.join(', ')}, ${colors[0]});
      background-size: 160px 160px, 320% 320%;
      ${kind === 'primary' ? 'animation: phyto-noise-drift 9s ease-in-out infinite;' : ''}
      transition: box-shadow .25s ease;
    }
    @media (hover: hover) {
      [data-noise="${name}"]:hover { animation: phyto-noise-drift ${kind === 'primary' ? 4 : 6}s ease-in-out infinite; box-shadow: 0 0 22px ${colors[0]}40; }
    }`);
}

export function ActionButton({ title, onPress, secondary = false, disabled = false, fullWidth = false, pending = false, selected, danger = false, expanded, onDark = false }: {
  title: string; onPress: () => void; secondary?: boolean; disabled?: boolean; fullWidth?: boolean;
  pending?: boolean; selected?: boolean; danger?: boolean; expanded?: boolean;
  /** Set over the night-greenhouse canopy panels. */
  onDark?: boolean;
}) {
  const styles = useReadableStyles(baseStyles);
  const colors = useThemePalette();
  const { settings } = useAccessibility();
  const blocked = disabled || pending;
  const neutral = secondary || selected !== undefined;
  // Toggle chips, danger buttons and high contrast keep a plain, flat frame.
  const ringed = !settings.highContrast && selected === undefined && !danger;
  const lights = onDark ? [night.glow, night.water, '#F0B37E'] : [colors.olive, colors.dew, colors.terracotta];
  const ring = ringed && web ? noiseRing(neutral ? lights.map(color => `${color}66`) : lights, neutral ? 'secondary' : 'primary') : undefined;
  return <ScalePressable containerStyle={[styles.container, fullWidth && styles.fullWidth]} pressScale={blocked ? 1 : .96} accessibilityRole="button" aria-pressed={selected} accessibilityState={{ disabled: blocked, busy: pending, selected, expanded }} disabled={blocked} onPress={onPress}
    {...(ring ? { dataSet: { noise: ring } } : {}) as object}
    style={({ pressed }) => [ringed ? styles.ring : styles.flat, ringed && !web && { backgroundColor: neutral ? colors.line : colors.olive }, pressed && styles.pressed, disabled && !pending && styles.dimmed]}>
    <View style={[styles.button, ringed && styles.inner, neutral && styles.secondary, selected && styles.selected, danger && styles.danger, onDark && (neutral ? darkStyles.secondary : darkStyles.primary), ringed && neutral && !onDark && styles.innerSecondary]}>
      {pending && <ActivityIndicator size="small" color={onDark ? neutral ? night.text : night.base : neutral && !danger ? colors.ink : colors.onTerracotta} />}
      <Text style={[styles.text, neutral && styles.secondaryText, selected && styles.selectedText, danger && styles.dangerText, onDark && (neutral ? darkStyles.secondaryText : darkStyles.primaryText)]}>{title}</Text>
    </View>
  </ScalePressable>;
}
const baseStyles = StyleSheet.create({
  container: { maxWidth: '100%', alignSelf: 'flex-start' },
  ring: { maxWidth: '100%', padding: 4, borderRadius: 999 },
  flat: { maxWidth: '100%', borderRadius: 12 },
  button: { minHeight: 44, maxWidth: '100%', flexDirection: 'row', gap: space.sm, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: palette.forest, backgroundColor: palette.forest },
  inner: { borderRadius: 999, borderWidth: 0, paddingHorizontal: 20, boxShadow: '0px 1px 0px rgba(255, 255, 255, .25) inset, 0px 2px 8px rgba(0, 0, 0, .18)' } as object,
  innerSecondary: { backgroundColor: palette.surface },
  secondary: { backgroundColor: palette.surface, borderColor: palette.line },
  selected: { backgroundColor: palette.sage, borderColor: palette.olive },
  danger: { backgroundColor: palette.danger, borderColor: palette.danger },
  fullWidth: { alignSelf: 'stretch' },
  dimmed: { opacity: .65 },
  pressed: { opacity: .85 },
  text: { color: palette.surface, fontSize: 15, lineHeight: 20, fontWeight: '600', textAlign: 'center', flexShrink: 1 },
  secondaryText: { color: palette.olive },
  selectedText: { color: palette.ink },
  dangerText: { color: palette.surface },
});
const darkStyles = StyleSheet.create({
  primary: { backgroundColor: night.text, borderColor: night.text },
  secondary: { backgroundColor: 'rgba(11, 26, 21, .72)', borderColor: 'rgba(234, 244, 239, .45)' },
  primaryText: { color: night.base },
  secondaryText: { color: night.text },
});
