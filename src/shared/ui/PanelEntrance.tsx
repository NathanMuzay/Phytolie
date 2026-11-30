import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, Platform, StyleSheet } from 'react-native';
import { useAccessibility } from '../accessibility/AccessibilityProvider';

export function PanelEntrance({ children }: { children: ReactNode }) {
  const { settings } = useAccessibility();
  const progress = useRef(new Animated.Value(0)).current;
  useLayoutEffect(() => {
    if (settings.reduceMotion) { progress.setValue(1); return; }
    const entrance = Animated.timing(progress, {
      toValue: 1,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    entrance.start();
    return () => entrance.stop();
  }, [progress, settings.reduceMotion]);
  return <Animated.View testID="panel-entrance" style={[styles.panel, !settings.reduceMotion && {
    opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [.58, 1] }),
    transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
  }]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({ panel: { flex: 1 } });
