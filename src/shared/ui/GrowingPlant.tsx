// A seedling that grows with `progress` (0 to 1): the stem rises, leaves unfurl one pair
// at a time, and a flower opens when the form is complete. Decorative only.
import { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { night } from './appearance';
import { springs, useMotionEnabled } from './motion';

const native = Platform.OS !== 'web';
const web = !native;
const LEAVES = [0.16, 0.3, 0.44, 0.58, 0.72, 0.84];
const PETALS = [0, 72, 144, 216, 288];

export function GrowingPlant({ progress, height = 320 }: { progress: number; height?: number }) {
  const enabled = useMotionEnabled();
  const scale = height / 320;
  const potHeight = 62 * scale;
  const stemMax = height - potHeight - 46 * scale;
  const clamped = Math.max(0, Math.min(1, progress));
  const growth = useRef(new Animated.Value(clamped)).current;
  const leaves = useRef(LEAVES.map(at => new Animated.Value(clamped >= at + .04 ? 1 : 0))).current;
  const bloom = useRef(new Animated.Value(clamped >= 1 ? 1 : 0)).current;
  const sway = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const set = (value: Animated.Value, to: number, config: object) => enabled
      ? Animated.spring(value, { toValue: to, ...config, useNativeDriver: false }).start()
      : value.setValue(to);
    set(growth, Math.max(.06, clamped), { tension: 50, friction: 12 });
    LEAVES.forEach((at, i) => set(leaves[i], clamped >= at + .04 ? 1 : 0, { ...springs.bouncy, delay: 120 }));
    set(bloom, clamped >= 1 ? 1 : 0, { tension: 120, friction: 9, delay: 250 });
  }, [clamped, enabled]);
  useEffect(() => {
    if (!enabled) { sway.setValue(.5); return; }
    const ease = Easing.inOut(Easing.sin);
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(sway, { toValue: 1, duration: 2600, easing: ease, useNativeDriver: native }),
      Animated.timing(sway, { toValue: 0, duration: 2600, easing: ease, useNativeDriver: native }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [enabled, sway]);
  const stemHeight = growth.interpolate({ inputRange: [0, 1], outputRange: [0, stemMax] });
  const width = 220 * scale;
  return <View pointerEvents="none" aria-hidden style={{ width, height }}>
    <View style={[styles.halo, { width: width * 1.2, height: width * 1.2, borderRadius: width * .6, left: -width * .1, bottom: potHeight * .4 }, web && { filter: 'blur(40px)' } as object]} />
    <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: 'bottom', transform: [{ rotate: sway.interpolate({ inputRange: [0, 1], outputRange: ['-2.2deg', '2.2deg'] }) }] }]}>
      <Animated.View style={[styles.stem, { left: width / 2 - 2.5 * scale, width: 5 * scale, bottom: potHeight - 4, height: stemHeight }]} />
      {LEAVES.map((at, i) => {
        const size = (78 - i * 8) * scale;
        const right = i % 2 === 0;
        const value = leaves[i];
        return <Animated.View key={at} style={[styles.leafAnchor, {
          bottom: potHeight - 4 + at * stemMax - size * .22, width: size, height: size * .44,
          left: right ? width / 2 : width / 2 - size,
          transformOrigin: right ? 'left center' : 'right center',
          opacity: value.interpolate({ inputRange: [0, .2, 1], outputRange: [0, 1, 1] }),
          transform: [{ rotate: value.interpolate({ inputRange: [0, 1], outputRange: right ? ['40deg', '-24deg'] : ['-40deg', '24deg'] }) }, { scale: value }],
        }]}>
          <View style={[styles.blade, { backgroundColor: night.leaves[(i + 1) % 4 + 1], borderTopLeftRadius: right ? size : 0, borderBottomRightRadius: right ? size : 0, borderTopRightRadius: right ? 0 : size, borderBottomLeftRadius: right ? 0 : size }]} />
          <View style={[styles.vein, { height: Math.max(1, scale) }]} />
        </Animated.View>;
      })}
      <Animated.View style={[styles.flower, { left: width / 2 - 26 * scale, width: 52 * scale, height: 52 * scale, bottom: Animated.add(stemHeight, potHeight - 30 * scale), opacity: bloom, transform: [{ scale: bloom }, { rotate: bloom.interpolate({ inputRange: [0, 1], outputRange: ['-60deg', '0deg'] }) }] }]}>
        {PETALS.map(angle => <View key={angle} style={[styles.petal, { width: 22 * scale, height: 22 * scale, borderRadius: 11 * scale, left: 15 * scale, top: 15 * scale, transform: [{ rotate: `${angle}deg` }, { translateY: -13 * scale }] }]} />)}
        <View style={[styles.heart, { width: 14 * scale, height: 14 * scale, borderRadius: 7 * scale, left: 19 * scale, top: 19 * scale }]} />
      </Animated.View>
    </Animated.View>
    <View style={[styles.soil, { left: width / 2 - 52 * scale, width: 104 * scale, height: 14 * scale, bottom: potHeight - 8 * scale, borderRadius: 7 * scale }]} />
    <View style={[styles.pot, { left: width / 2 - 50 * scale, width: 100 * scale, height: potHeight, borderBottomLeftRadius: 26 * scale, borderBottomRightRadius: 26 * scale }]} />
    <View style={[styles.rim, { left: width / 2 - 58 * scale, width: 116 * scale, height: 16 * scale, bottom: potHeight - 12 * scale, borderRadius: 6 * scale }]} />
  </View>;
}

const styles = StyleSheet.create({
  halo: { position: 'absolute', backgroundColor: night.glow, opacity: .16 },
  stem: { position: 'absolute', borderRadius: 4, backgroundColor: night.leaves[2] },
  leafAnchor: { position: 'absolute' },
  blade: { flex: 1 },
  vein: { position: 'absolute', left: '8%', right: '18%', top: '50%', backgroundColor: 'rgba(234, 244, 239, .28)' },
  flower: { position: 'absolute' },
  petal: { position: 'absolute', backgroundColor: '#F4D9C6' },
  heart: { position: 'absolute', backgroundColor: night.thirsty },
  soil: { position: 'absolute', backgroundColor: night.soil },
  pot: { position: 'absolute', bottom: 0, backgroundColor: night.pot },
  rim: { position: 'absolute', backgroundColor: night.potShade },
});
