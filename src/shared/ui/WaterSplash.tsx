// Water celebration shown when a watering is saved: a short rain of drops falls toward the
// centre of the screen, each one leaving a ripple, then one large ring spreads out.
// Decorative only: the saved state is announced by the regular confirmation message.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { night } from './appearance';
import { useMotionEnabled } from './motion';

const native = Platform.OS !== 'web';
/** Where the drops should land (window coordinates), and a callback for each landing. */
export type SplashOptions = { target?: { x: number; y: number; width: number }; onDrop?: (landed: number, total: number) => void };
const Context = createContext<(options?: SplashOptions) => void>(() => {});
/** Returns a function that plays the water animation once. */
export const useWaterSplash = () => useContext(Context);

export function WaterSplashProvider({ children }: { children: ReactNode }) {
  const enabled = useMotionEnabled();
  const [bursts, setBursts] = useState<{ id: number; options?: SplashOptions }[]>([]);
  const splash = useCallback((options?: SplashOptions) => {
    if (!enabled) return;
    const id = Date.now() + Math.random();
    setBursts(current => [...current.slice(-1), { id, options }]);
    setTimeout(() => setBursts(current => current.filter(item => item.id !== id)), 2400);
  }, [enabled]);
  return <Context.Provider value={splash}>
    {children}
    {bursts.length > 0 && <View pointerEvents="none" aria-hidden style={styles.layer}>{bursts.map(({ id, options }) => <Burst key={id} seed={id} options={options} />)}</View>}
  </Context.Provider>;
}

type Drop = { x: number; landY: number; size: number; delay: number; duration: number };
function Burst({ seed, options }: { seed: number; options?: SplashOptions }) {
  const target = options?.target;
  const { width, height } = useWindowDimensions();
  const drops = useRef<Drop[]>((() => {
    let value = Math.floor(seed % 100000) + 1;
    const random = () => { value = (value * 16807) % 2147483647; return value / 2147483647; };
    return Array.from({ length: 20 }, () => {
      // Aimed: the drops rain onto the target's width and land on its line.
      if (target) return { x: target.x + random() * target.width, landY: target.y, size: 8 + random() * 7, delay: random() * 1100, duration: 480 + random() * 260 };
      const spread = (random() - .5) * Math.min(width, 900) * .8;
      return { x: width / 2 + spread, landY: height * .5 + (random() - .5) * height * .22, size: 9 + random() * 9, delay: random() * 380, duration: 520 + random() * 260 };
    });
  })()).current;
  const falls = useRef(drops.map(() => new Animated.Value(0))).current;
  const ripples = useRef(drops.map(() => new Animated.Value(0))).current;
  const wave = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animation = Animated.parallel([
      ...drops.map((drop, i) => Animated.sequence([
        Animated.delay(drop.delay),
        Animated.timing(falls[i], { toValue: 1, duration: drop.duration, easing: Easing.in(Easing.quad), useNativeDriver: native }),
        Animated.timing(ripples[i], { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
      ])),
      Animated.sequence([Animated.delay(620), Animated.timing(wave, { toValue: 1, duration: 1200, easing: Easing.out(Easing.cubic), useNativeDriver: native })]),
    ]);
    animation.start();
    // Report each landing in order, so a gauge can fill drop by drop.
    const landings = drops.map(drop => drop.delay + drop.duration).sort((a, b) => a - b);
    const timers = options?.onDrop ? landings.map((at, i) => setTimeout(() => options.onDrop?.(i + 1, landings.length), at)) : [];
    return () => { animation.stop(); timers.forEach(clearTimeout); };
  }, []);
  return <>
    {!target && <Animated.View style={[styles.wave, { left: width / 2 - 140, top: height * .5 - 140, opacity: wave.interpolate({ inputRange: [0, .1, 1], outputRange: [0, .7, 0] }), transform: [{ scaleY: .42 }, { scale: wave.interpolate({ inputRange: [0, 1], outputRange: [.1, 2.6] }) }] }]} />}
    {drops.map((drop, i) => <View key={i}>
      <Animated.View style={[styles.drop, {
        left: drop.x - drop.size / 2, top: 0, width: drop.size, height: drop.size, borderRadius: drop.size / 2, borderTopLeftRadius: 0,
        opacity: Animated.subtract(1, ripples[i].interpolate({ inputRange: [0, .05, 1], outputRange: [0, 1, 1] })),
        transform: [{ translateY: falls[i].interpolate({ inputRange: [0, 1], outputRange: [-40, drop.landY] }) }, { rotate: '45deg' }, { scaleY: falls[i].interpolate({ inputRange: [0, .8, 1], outputRange: [1, 1.25, .7] }) }],
      }]} />
      <Animated.View style={[styles.ripple, {
        left: drop.x - 30, top: drop.landY - 10, width: 60, height: 20, borderRadius: 30,
        opacity: ripples[i].interpolate({ inputRange: [0, .05, 1], outputRange: [0, .8, 0] }),
        transform: [{ scale: ripples[i].interpolate({ inputRange: [0, 1], outputRange: [.15, 1.6] }) }],
      }]} />
    </View>)}
  </>;
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 1000 },
  drop: { position: 'absolute', backgroundColor: night.water, borderWidth: 1, borderColor: 'rgba(234, 244, 239, .55)' },
  ripple: { position: 'absolute', borderWidth: 1.5, borderColor: night.water },
  wave: { position: 'absolute', width: 280, height: 280, borderRadius: 140, borderWidth: 2, borderColor: night.water },
});
