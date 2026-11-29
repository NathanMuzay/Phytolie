import { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAccessibility } from '../accessibility/AccessibilityProvider';
import { palette, space, useReadableStyles } from './theme';

export function ActionFeedback({ message, tone = 'info', onDismiss }: {
  message: string;
  tone?: 'info' | 'success' | 'error';
  onDismiss?: () => void;
}) {
  const styles = useReadableStyles(baseStyles);
  const { settings } = useAccessibility();
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!message || tone !== 'success' || settings.reduceMotion) return;
    const pulse = Animated.sequence([
      Animated.timing(scale, { toValue: 1.16, duration: 120, useNativeDriver: Platform.OS !== 'web' }),
      Animated.timing(scale, { toValue: 1, duration: 140, useNativeDriver: Platform.OS !== 'web' }),
    ]);
    pulse.start();
    return () => { pulse.stop(); scale.setValue(1); };
  }, [message, tone, scale, settings.reduceMotion]);

  return <View style={message ? [styles.banner, tone === 'error' && styles.error] : undefined}>
    {!!message && tone === 'success' && <Animated.View accessible={false} aria-hidden style={{ transform: [{ scale }] }}><Text style={styles.mark}>✓</Text></Animated.View>}
    <Text accessibilityRole={tone === 'error' ? 'alert' : undefined} accessibilityLiveRegion={tone === 'error' ? 'assertive' : 'polite'} style={message ? [styles.copy, tone === 'error' && styles.errorCopy] : undefined}>{message}</Text>
    {!!message && onDismiss && <Pressable accessibilityRole="button" accessibilityLabel="Fermer le message" onPress={onDismiss} style={({ pressed }) => [styles.close, pressed && { opacity: .65 }]}><Text style={styles.mark}>×</Text></Pressable>}
  </View>;
}

const baseStyles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.sm, backgroundColor: palette.sage, borderRadius: 12 },
  error: { backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.danger },
  copy: { flex: 1, color: palette.ink, fontSize: 14, lineHeight: 22 },
  errorCopy: { color: palette.danger },
  mark: { color: palette.olive, fontSize: 20 },
  close: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
});
