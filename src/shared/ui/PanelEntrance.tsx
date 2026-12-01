import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, Platform, StyleSheet } from 'react-native';
import { useAccessibility } from '../accessibility/AccessibilityProvider';

export function PanelEntrance({ children, direction = 'up', fill = true, variant = 'panel', hidden = false }: { children: ReactNode; direction?: 'up' | 'left' | 'right'; fill?: boolean; variant?: 'panel' | 'content'; hidden?: boolean }) {
  const { settings } = useAccessibility();
  const progress = useRef(new Animated.Value(0)).current;
  useLayoutEffect(() => {
    if (settings.reduceMotion) { progress.setValue(1); return; }
    const entrance = Animated.timing(progress, {
      toValue: 1,
      duration: variant === 'panel' ? 440 : 290,
      easing: Easing.out(Easing.quad),
      useNativeDriver: Platform.OS !== 'web',
    });
    entrance.start();
    return () => entrance.stop();
  }, [progress, settings.reduceMotion, variant]);
  const distance = variant === 'panel' ? 108 : 30;
  const offset = progress.interpolate({ inputRange: [0, 1], outputRange: [direction === 'right' ? -distance : direction === 'left' ? distance : Math.min(distance, 24), 0] });
  return <Animated.View testID="panel-entrance" style={[fill && styles.panel, !settings.reduceMotion && {
    opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [variant === 'panel' ? .38 : .56, 1] }),
    transform: direction === 'up' ? [{ translateY: offset }] : [{ translateX: offset }],
  }, hidden && styles.hidden]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({ panel: { flex: 1 }, hidden: { display: 'none' } });
