// Shared motion toolkit. Effects adapted with React Native's Animated API from patterns
// catalogued on 60fps.design (spring press, stagger, ticker, pulse, sliding indicator)
// and React Bits (AnimatedContent, SplitText/BlurText, CountUp, Pill Nav, Aurora).
// Every effect falls back to a static render when "Réduire les animations" is on.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated, Easing, Platform, Pressable, StyleSheet, Text, View,
  type LayoutChangeEvent, type PressableProps, type StyleProp, type TextStyle, type ViewStyle,
} from 'react-native';
import { useAccessibility } from '../accessibility/AccessibilityProvider';
import { useThemePalette } from './theme';

const native = Platform.OS !== 'web';
const web = Platform.OS === 'web';

export const springs = {
  // Quick, barely bouncy: press feedback, hover lift.
  snappy: { tension: 380, friction: 22 },
  // Gentle overshoot: entrances, check marks, indicators.
  soft: { tension: 170, friction: 17 },
  bouncy: { tension: 220, friction: 11 },
};

/**
 * False until the page transition has played (web), so heavy blocks mount afterwards
 * instead of stealing frames from it. Always true when motion is reduced.
 */
export function useAfterTransition(delay = 520) {
  const enabled = useMotionEnabled();
  const [ready, setReady] = useState(!enabled || !web);
  useEffect(() => {
    if (ready) return;
    const timer = setTimeout(() => setReady(true), delay);
    return () => clearTimeout(timer);
  }, []);
  return ready;
}

export function useMotionEnabled() {
  return !useAccessibility().settings.reduceMotion;
}

// On the web, entrances run as CSS animations: the browser composites opacity and transform
// off the JavaScript thread, so they stay smooth while the new page is still being built.
const injected = new Set<string>();
export function cssAnimation(name: string, css: string) {
  if (!web || typeof document === 'undefined' || injected.has(name)) return name;
  injected.add(name);
  const sheet = document.createElement('style');
  sheet.textContent = css;
  document.head.appendChild(sheet);
  return name;
}
function revealAnimation(distance: number, scale: number) {
  const name = `reveal-${distance}-${String(scale).replace('.', '_')}`;
  return cssAnimation(name, `@keyframes ${name} { from { opacity: 0; transform: translateY(${distance}px) scale(${scale}); } to { opacity: 1; transform: none; } }
    [data-reveal="${name}"] { animation: ${name} 620ms cubic-bezier(.2, .9, .25, 1) both; }`);
}

/** Fade and rise children when they mount. `index` staggers siblings. */
export function Reveal({ children, index = 0, delay = 0, distance = 18, scale = .98, style }: {
  children: ReactNode; index?: number; delay?: number; distance?: number; scale?: number; blur?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const enabled = useMotionEnabled();
  const progress = useRef(new Animated.Value(enabled && native ? 0 : 1)).current;
  const [done, setDone] = useState(!enabled || web);
  useEffect(() => {
    if (!enabled || web) { progress.setValue(1); setDone(true); return; }
    const animation = Animated.spring(progress, { toValue: 1, ...springs.soft, delay: delay + Math.min(index, 10) * 55, useNativeDriver: native });
    animation.start(({ finished }) => { if (finished) setDone(true); });
    return () => animation.stop();
  }, [enabled, progress, index, delay]);
  if (web && enabled) return <Animated.View {...{ dataSet: { reveal: revealAnimation(distance, scale) } } as object}
    style={[style, { animationDelay: `${delay + Math.min(index, 10) * 55}ms` } as object]}>{children}</Animated.View>;
  if (done) return <Animated.View style={style}>{children}</Animated.View>;
  return <Animated.View style={[style, {
    opacity: progress.interpolate({ inputRange: [0, .6, 1], outputRange: [0, 1, 1] }),
    transform: [
      { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) },
      { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [scale, 1] }) },
    ],
  }]}>{children}</Animated.View>;
}

/**
 * Page change: the new page grows out of the tapped navigation item like sap spreading
 * through a leaf. A luminous rim runs ahead of the reveal, and the page rises and unblurs.
 * `originX`/`originY` are percentages of the page box.
 */
export function OrganicTransition({ children, originX = 50, originY = 0, hidden = false }: { children: ReactNode; originX?: number; originY?: number; hidden?: boolean }) {
  const enabled = useMotionEnabled();
  const colors = useThemePalette();
  const progress = useRef(new Animated.Value(enabled ? 0 : 1)).current;
  const [done, setDone] = useState(!enabled);
  useEffect(() => {
    if (!enabled) { progress.setValue(1); setDone(true); return; }
    // Web: the CSS animation below runs on its own; drop it once finished so no clip stays.
    if (web) { const timer = setTimeout(() => setDone(true), 760); return () => clearTimeout(timer); }
    const animation = Animated.timing(progress, { toValue: 1, duration: 820, easing: Easing.bezier(.22, .9, .24, 1), useNativeDriver: native });
    animation.start(({ finished }) => { if (finished) setDone(true); });
    return () => animation.stop();
  }, [enabled, progress]);
  if (web) {
    // A circle grows from the tapped nav item while the page rises; a faint rim leads it.
    // Only clip-path, opacity and transform animate: no blur, no per-frame JavaScript.
    const x = Math.round(originX), y = Math.round(originY), rise = originY > 50 ? -22 : 22;
    const name = cssAnimation(`organic-${x}-${y}`, `
      @keyframes organic-${x}-${y} { from { clip-path: circle(3% at ${x}% ${y}%); transform: translateY(${rise}px); opacity: .55; } to { clip-path: circle(150% at ${x}% ${y}%); transform: none; opacity: 1; } }
      @keyframes organic-rim-${x}-${y} { from { clip-path: circle(6% at ${x}% ${y}%); opacity: .22; } to { clip-path: circle(155% at ${x}% ${y}%); opacity: 0; } }
      [data-organic="organic-${x}-${y}"] { animation: organic-${x}-${y} 700ms cubic-bezier(.22, .9, .24, 1) both; will-change: clip-path, transform; }
      [data-organic-rim="organic-${x}-${y}"] { animation: organic-rim-${x}-${y} 700ms cubic-bezier(.22, .9, .24, 1) both; }`);
    return <View style={[styles.fill, hidden && styles.hidden]}>
      {!done && <View pointerEvents="none" aria-hidden {...{ dataSet: { organicRim: name } } as object} style={[StyleSheet.absoluteFill, { backgroundColor: colors.olive, opacity: 0 }]} />}
      <View {...(!done ? { dataSet: { organic: name } } : {}) as object} style={styles.fill}>{children}</View>
    </View>;
  }
  const at = `at ${originX}% ${originY}%`;
  const reveal = (lead: number) => progress.interpolate({ inputRange: [0, 1], outputRange: [`ellipse(${lead}% ${lead}% ${at})`, `ellipse(${170 + lead}% ${190 + lead}% ${at})`] });
  return <Animated.View style={[styles.fill, hidden && styles.hidden]}>
    {!done && web && <Animated.View pointerEvents="none" aria-hidden style={[StyleSheet.absoluteFill, { backgroundColor: colors.olive, opacity: progress.interpolate({ inputRange: [0, .6, 1], outputRange: [.22, .1, 0] }), clipPath: reveal(6) } as object]} />}
    <Animated.View style={[styles.fill, !done && {
      opacity: native ? progress.interpolate({ inputRange: [0, .5, 1], outputRange: [0, 1, 1] }) : 1,
      transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [originY > 50 ? -26 : 26, 0] }) }, { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [.985, 1] }) }],
    }, !done && web && { clipPath: reveal(0), filter: progress.interpolate({ inputRange: [0, .7, 1], outputRange: ['blur(10px)', 'blur(0px)', 'blur(0px)'] }) } as object]}>{children}</Animated.View>
  </Animated.View>;
}

/** Heading whose words rise one after another out of a clipping line (SplitText / BlurText). */
export function SplitHeading({ text, style, delay = 0, center = false }: { text: string; style: StyleProp<TextStyle>; delay?: number; center?: boolean }) {
  const enabled = useMotionEnabled();
  const words = text.split(/\s+/).filter(Boolean);
  const values = useRef<Animated.Value[]>([]);
  values.current = words.map((_, i) => values.current[i] ?? new Animated.Value(enabled ? 0 : 1));
  useEffect(() => {
    if (!enabled) { values.current.forEach(v => v.setValue(1)); return; }
    values.current.forEach(v => v.setValue(0));
    const animation = Animated.stagger(70, values.current.map(v => Animated.spring(v, { toValue: 1, ...springs.soft, useNativeDriver: native })));
    const timer = setTimeout(() => animation.start(), delay);
    return () => { clearTimeout(timer); animation.stop(); };
  }, [enabled, text, delay]);
  if (!enabled) return <Text accessibilityRole="header" style={[style, center && { textAlign: 'center' }]}>{text}</Text>;
  const flat = StyleSheet.flatten(style) ?? {};
  const gap = (flat.fontSize ?? 16) * .26;
  return <Animated.View accessible accessibilityRole="header" accessibilityLabel={text} style={[styles.words, center && { justifyContent: 'center' }]}>
    {words.map((word, i) => {
      const value = values.current[i];
      return <Animated.View key={`${word}-${i}`} aria-hidden style={[styles.wordClip, { marginRight: i < words.length - 1 ? gap : 0 }]}>
        <Animated.Text style={[style, {
          opacity: value.interpolate({ inputRange: [0, .5, 1], outputRange: [0, 1, 1] }),
          transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [(flat.fontSize ?? 16) * .9, 0] }) }],
        }, web && { filter: value.interpolate({ inputRange: [0, 1], outputRange: ['blur(8px)', 'blur(0px)'] }) } as object]}>{word}</Animated.Text>
      </Animated.View>;
    })}
  </Animated.View>;
}

/** Number that ticks up to its value (CountUp). Screen readers get the final value only. */
export function CountUp({ value, style, duration = 900, delay = 0, format = (n: number) => String(Math.round(n)) }: {
  value: number; style?: StyleProp<TextStyle>; duration?: number; delay?: number; format?: (n: number) => string;
}) {
  const enabled = useMotionEnabled();
  const progress = useRef(new Animated.Value(enabled ? 0 : value)).current;
  const [shown, setShown] = useState(enabled ? 0 : value);
  const from = useRef(enabled ? 0 : value);
  useEffect(() => {
    if (!enabled) { setShown(value); from.current = value; return; }
    progress.setValue(from.current);
    const id = progress.addListener(({ value: v }) => setShown(v));
    const animation = Animated.timing(progress, { toValue: value, duration, delay, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    animation.start(() => { from.current = value; setShown(value); });
    return () => { animation.stop(); progress.removeListener(id); from.current = value; };
  }, [enabled, value, duration, delay, progress]);
  return <Text accessibilityLabel={format(value)} style={[style, { fontVariant: ['tabular-nums'] }]}>{format(shown)}</Text>;
}

/** Pressable that springs down when pressed and lifts on hover (web). */
export function ScalePressable({ containerStyle, pressScale = .97, lift = 0, onPressIn, onPressOut, onHoverIn, onHoverOut, ...props }: PressableProps & {
  containerStyle?: StyleProp<ViewStyle>; pressScale?: number; lift?: number;
}) {
  const enabled = useMotionEnabled();
  const press = useRef(new Animated.Value(0)).current;
  const hover = useRef(new Animated.Value(0)).current;
  const to = (value: Animated.Value, toValue: number) => {
    if (!enabled) { value.setValue(0); return; }
    Animated.spring(value, { toValue, ...springs.snappy, useNativeDriver: native }).start();
  };
  return <Animated.View style={[containerStyle, enabled && { transform: [
    { translateY: hover.interpolate({ inputRange: [0, 1], outputRange: [0, -lift] }) },
    { scale: press.interpolate({ inputRange: [0, 1], outputRange: [1, pressScale] }) },
  ] }]}>
    <Pressable {...props}
      onPressIn={event => { to(press, 1); onPressIn?.(event); }}
      onPressOut={event => { to(press, 0); onPressOut?.(event); }}
      onHoverIn={event => { if (lift) to(hover, 1); onHoverIn?.(event); }}
      onHoverOut={event => { if (lift) to(hover, 0); onHoverOut?.(event); }} />
  </Animated.View>;
}

/** Gentle repeating pulse to draw attention once (Pulse). */
export function Pulse({ children, active, times = 2, style }: { children: ReactNode; active: boolean; times?: number; style?: StyleProp<ViewStyle> }) {
  const enabled = useMotionEnabled();
  const colors = useThemePalette();
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!enabled || !active) { value.setValue(0); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(value, { toValue: 1, duration: 700, easing: Easing.out(Easing.quad), useNativeDriver: native }),
      Animated.timing(value, { toValue: 0, duration: 0, useNativeDriver: native }),
    ]), { iterations: times });
    const timer = setTimeout(() => loop.start(), 600);
    return () => { clearTimeout(timer); loop.stop(); };
  }, [enabled, active, times, value]);
  return <Animated.View style={style}>
    {enabled && active && <Animated.View pointerEvents="none" aria-hidden style={[StyleSheet.absoluteFill, styles.ring, { borderColor: colors.terracotta,
      opacity: value.interpolate({ inputRange: [0, 1], outputRange: [.55, 0] }),
      transform: [{ scale: value.interpolate({ inputRange: [0, 1], outputRange: [1, 1.7] }) }],
    }]} />}
    {children}
  </Animated.View>;
}

/** Slow up-and-down drift for decorative illustrations. */
export function Float({ children, distance = 8, duration = 3200, style }: { children: ReactNode; distance?: number; duration?: number; style?: StyleProp<ViewStyle> }) {
  const enabled = useMotionEnabled();
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!enabled) { value.setValue(0); return; }
    const ease = Easing.inOut(Easing.sin);
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(value, { toValue: 1, duration, easing: ease, useNativeDriver: native }),
      Animated.timing(value, { toValue: 0, duration, easing: ease, useNativeDriver: native }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [enabled, duration, value]);
  return <Animated.View style={[style, { transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [0, -distance] }) }] }]}>{children}</Animated.View>;
}

type Box = { x: number; y: number; width: number; height: number };
/** Background pill that glides to the active navigation item (Pill Nav). */
export function useSlidingIndicator(active: string) {
  const enabled = useMotionEnabled();
  const boxes = useRef<Record<string, Box>>({});
  const [ready, setReady] = useState(false);
  const x = useRef(new Animated.Value(0)).current;
  const y = useRef(new Animated.Value(0)).current;
  const width = useRef(new Animated.Value(0)).current;
  const height = useRef(new Animated.Value(0)).current;
  const placed = useRef(false);
  function move(animate: boolean) {
    const box = boxes.current[active];
    if (!box) return;
    const targets: [Animated.Value, number][] = [[x, box.x], [y, box.y], [width, box.width], [height, box.height]];
    if (!animate || !enabled || !placed.current) targets.forEach(([v, t]) => v.setValue(t));
    else Animated.parallel(targets.map(([v, t]) => Animated.spring(v, { toValue: t, ...springs.soft, useNativeDriver: false }))).start();
    placed.current = true;
    setReady(true);
  }
  useEffect(() => { move(true); }, [active]);
  const register = (key: string) => (event: LayoutChangeEvent) => {
    const { x: bx, y: by, width: bw, height: bh } = event.nativeEvent.layout;
    boxes.current[key] = { x: bx, y: by, width: bw, height: bh };
    if (key === active) move(false);
  };
  const known = ready && !!boxes.current[active];
  return { register, ready: known, x, y, width, height };
}
export function SlidingIndicator({ indicator, style }: { indicator: ReturnType<typeof useSlidingIndicator>; style?: StyleProp<ViewStyle> }) {
  if (!indicator.ready) return null;
  return <Animated.View pointerEvents="none" aria-hidden style={[styles.indicator, style, {
    left: indicator.x, top: indicator.y, width: indicator.width, height: indicator.height,
  }]} />;
}

/** Soft drifting colour fields behind the page (Aurora, web only). */
export function AmbientBackground() {
  const enabled = useMotionEnabled();
  const colors = useThemePalette();
  const { settings } = useAccessibility();
  const drift = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!enabled || !web) return;
    const loop = Animated.loop(Animated.timing(drift, { toValue: 1, duration: 24000, easing: Easing.linear, useNativeDriver: false }));
    loop.start();
    return () => loop.stop();
  }, [enabled, drift]);
  // A soft grow-light follows the pointer across the page background (cards stay opaque above it).
  const lightX = useRef(new Animated.Value(-1000)).current;
  const lightY = useRef(new Animated.Value(-1000)).current;
  const lightOn = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!enabled || !web || typeof window === 'undefined') return;
    let placed = false;
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      if (!placed) { lightX.setValue(event.clientX); lightY.setValue(event.clientY); placed = true; }
      Animated.spring(lightX, { toValue: event.clientX, tension: 60, friction: 16, useNativeDriver: false }).start();
      Animated.spring(lightY, { toValue: event.clientY, tension: 60, friction: 16, useNativeDriver: false }).start();
      Animated.timing(lightOn, { toValue: 1, duration: 300, useNativeDriver: false }).start();
    };
    const leave = () => Animated.timing(lightOn, { toValue: 0, duration: 500, useNativeDriver: false }).start();
    window.addEventListener('pointermove', move);
    document.documentElement.addEventListener('mouseleave', leave);
    return () => { window.removeEventListener('pointermove', move); document.documentElement.removeEventListener('mouseleave', leave); };
  }, [enabled, lightX, lightY, lightOn]);
  if (!web || settings.highContrast) return null;
  const wave = (a: number, b: number) => drift.interpolate({ inputRange: [0, .25, .5, .75, 1], outputRange: [0, a, b, -a, 0] });
  const blob = (color: string, size: number, opacity: number) => ({ width: size, height: size, borderRadius: size / 2, backgroundColor: color, opacity, filter: 'blur(90px)' }) as ViewStyle;
  return <Animated.View pointerEvents="none" aria-hidden style={[StyleSheet.absoluteFill, styles.ambient]}>
    <Animated.View style={[styles.blob, { top: -160, left: -120 }, blob(colors.sage, 520, settings.theme === 'black' ? .35 : .9), { transform: [{ translateX: wave(80, 140) }, { translateY: wave(40, -30) }] }]} />
    <Animated.View style={[styles.blob, { top: 120, right: -180 }, blob(colors.dew, 420, settings.theme === 'black' ? .06 : .12), { transform: [{ translateX: wave(-100, -40) }, { translateY: wave(70, 120) }] }]} />
    {enabled && <Animated.View style={[styles.blob, { top: -230, left: -230, width: 460, height: 460, borderRadius: 230, backgroundColor: colors.olive, filter: 'blur(70px)' } as ViewStyle, { opacity: lightOn.interpolate({ inputRange: [0, 1], outputRange: [0, settings.theme === 'black' ? .06 : .14] }), transform: [{ translateX: lightX }, { translateY: lightY }] }]} />}
    <Animated.View style={[styles.blob, { bottom: -200, left: '30%' }, blob(colors.olive, 460, settings.theme === 'black' ? .06 : .1), { transform: [{ translateX: wave(60, -90) }, { translateY: wave(-60, -20) }] }]} />
  </Animated.View>;
}

const styles = StyleSheet.create({
  fill: { flex: 1 }, hidden: { display: 'none' },
  words: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline' },
  wordClip: { overflow: 'hidden', paddingBottom: 4, marginBottom: -4 },
  ring: { borderRadius: 999, borderWidth: 2 },
  indicator: { position: 'absolute', borderRadius: 12 },
  ambient: { overflow: 'hidden', zIndex: 0 },
  blob: { position: 'absolute' },
});
