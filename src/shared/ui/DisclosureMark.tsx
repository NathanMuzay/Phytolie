import { useEffect, useRef } from 'react';
import { Animated, Platform, type StyleProp, type TextStyle } from 'react-native';
import { useAccessibility } from '../accessibility/AccessibilityProvider';

export function DisclosureMark({ expanded, style }: { expanded: boolean; style?: StyleProp<TextStyle> }) {
  const { settings } = useAccessibility();
  const opacity = useRef(new Animated.Value(1)).current;
  const previous = useRef(expanded);
  useEffect(() => {
    const changed = previous.current !== expanded;
    previous.current = expanded;
    if (!changed || settings.reduceMotion) { opacity.setValue(1); return; }
    opacity.setValue(.45);
    const fade = Animated.timing(opacity, { toValue: 1, duration: 140, useNativeDriver: Platform.OS !== 'web' });
    fade.start();
    return () => fade.stop();
  }, [expanded, opacity, settings.reduceMotion]);

  return <Animated.Text accessible={false} aria-hidden style={[style, { opacity }]}>{expanded ? '−' : '+'}</Animated.Text>;
}
