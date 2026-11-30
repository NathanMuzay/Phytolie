import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, Platform, StyleSheet } from 'react-native';
import { useAccessibility } from '../accessibility/AccessibilityProvider';

export function PanelEntrance({ children, direction = 'up', fill = true }: { children: ReactNode; direction?: 'up' | 'left'; fill?: boolean }) {
  const { settings } = useAccessibility();
  const progress = useRef(new Animated.Value(0)).current;
  useLayoutEffect(() => {
    if (settings.reduceMotion) { progress.setValue(1); return; }
    const entrance = Animated.timing(progress, {
      toValue: 1,
      duration: 460,
      easing: Easing.out(Easing.quad),
      useNativeDriver: Platform.OS !== 'web',
    });
    entrance.start();
    return () => entrance.stop();
  }, [progress, settings.reduceMotion]);
  const offset = progress.interpolate({ inputRange: [0, 1], outputRange: [direction === 'left' ? 88 : 26, 0] });
  return <Animated.View testID="panel-entrance" style={[fill && styles.panel, !settings.reduceMotion && {
    opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [.4, 1] }),
    transform: direction === 'left' ? [{ translateX: offset }] : [{ translateY: offset }],
  }]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({ panel: { flex: 1 } });
