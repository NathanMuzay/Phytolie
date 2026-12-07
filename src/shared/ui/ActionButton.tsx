import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import { ScalePressable } from './motion';
import { palette, space, useReadableStyles, useThemePalette } from './theme';

export function ActionButton({ title, onPress, secondary = false, disabled = false, fullWidth = false, pending = false, selected, danger = false, expanded }: {
  title: string; onPress: () => void; secondary?: boolean; disabled?: boolean; fullWidth?: boolean;
  pending?: boolean; selected?: boolean; danger?: boolean; expanded?: boolean;
}) {
  const styles = useReadableStyles(baseStyles);
  const colors = useThemePalette();
  const blocked = disabled || pending;
  const neutral = secondary || selected !== undefined;
  return <ScalePressable containerStyle={[styles.container, fullWidth && styles.fullWidth]} pressScale={blocked ? 1 : .96} accessibilityRole="button" aria-pressed={selected} accessibilityState={{ disabled: blocked, busy: pending, selected, expanded }} disabled={blocked} onPress={onPress}
    style={({ pressed }) => [styles.button, neutral && styles.secondary, selected && styles.selected, danger && styles.danger, pressed && styles.pressed, disabled && !pending && styles.dimmed]}>
    {pending && <ActivityIndicator size="small" color={neutral && !danger ? colors.ink : colors.onTerracotta} />}
    <Text style={[styles.text, neutral && styles.secondaryText, selected && styles.selectedText, danger && styles.dangerText]}>{title}</Text>
  </ScalePressable>;
}
const baseStyles = StyleSheet.create({
  container: { maxWidth: '100%', alignSelf: 'flex-start' },
  button: { minHeight: 48, maxWidth: '100%', flexDirection: 'row', gap: space.sm, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 13, borderRadius: 12, borderWidth: 1, borderColor: palette.forest, backgroundColor: palette.forest },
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
