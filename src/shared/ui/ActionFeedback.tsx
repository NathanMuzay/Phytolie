import { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text } from 'react-native';
import { useAccessibility } from '../accessibility/AccessibilityProvider';
import { springs } from './motion';
import { LeafSketch } from './flourishes';
import { palette, space, useReadableStyles } from './theme';

export function ActionFeedback({ message, tone = 'info', onDismiss }: {
  message: string;
  tone?: 'info' | 'success' | 'error';
  onDismiss?: () => void;
}) {
  const styles = useReadableStyles(baseStyles);
  const { settings } = useAccessibility();
  const scale = useRef(new Animated.Value(1)).current;
  const enter = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!message || settings.reduceMotion) { enter.setValue(1); scale.setValue(1); return; }
    const useNativeDriver = Platform.OS !== 'web';
    enter.setValue(0);
    if (tone === 'success') scale.setValue(.2);
    // Banner drops in like a toast, then the check mark springs into place.
    const animation = Animated.parallel([
      Animated.spring(enter, { toValue: 1, ...springs.soft, useNativeDriver }),
      ...(tone === 'success' ? [Animated.spring(scale, { toValue: 1, ...springs.bouncy, delay: 120, useNativeDriver })] : []),
    ]);
    animation.start();
    return () => { animation.stop(); enter.setValue(1); scale.setValue(1); };
  }, [message, tone, scale, enter, settings.reduceMotion]);

  return <Animated.View style={message ? [styles.banner, tone === 'error' && styles.error, {
    opacity: enter.interpolate({ inputRange: [0, .5, 1], outputRange: [0, 1, 1] }),
    transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [-14, 0] }) }, { scale: enter.interpolate({ inputRange: [0, 1], outputRange: [.97, 1] }) }],
  }] : undefined}>
    {!!message && tone === 'success' && <Animated.View accessible={false} aria-hidden style={{ transform: [{ scale }, { rotate: scale.interpolate({ inputRange: [0, 1], outputRange: ['-35deg', '0deg'] }) }] }}><LeafSketch key={message} /></Animated.View>}
    <Text accessibilityRole={tone === 'error' ? 'alert' : undefined} accessibilityLiveRegion={tone === 'error' ? 'assertive' : 'polite'} style={message ? [styles.copy, tone === 'error' && styles.errorCopy] : undefined}>{message}</Text>
    {!!message && onDismiss && <Pressable accessibilityRole="button" accessibilityLabel="Fermer le message" onPress={onDismiss} style={({ pressed }) => [styles.close, pressed && { opacity: .65 }]}><Text style={styles.mark}>×</Text></Pressable>}
  </Animated.View>;
}

const baseStyles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.sm, backgroundColor: palette.sage, borderRadius: 12 },
  error: { backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.danger },
  copy: { flex: 1, color: palette.ink, fontSize: 14, lineHeight: 22 },
  errorCopy: { color: palette.danger },
  mark: { color: palette.olive, fontSize: 20 },
  close: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
});
