// Immersive foliage panel: three depth layers of leaves that sway, drift with the pointer
// (parallax) and blur with distance, under a soft grow-light glow. Built with plain Views
// and Animated, no WebGL. Static when "Réduire les animations" is on.
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Animated, Easing, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useMotionEnabled } from './motion';
import { night } from './appearance';
import { GreenhouseRay } from './flourishes';

const web = Platform.OS === 'web';
const native = !web;
type Leaf = { x: number; y: number; size: number; rotate: number; layer: 0 | 1 | 2; color: string; phase: number; amplitude: number };

function seeded(seed: number) {
  let value = seed;
  return () => { value = (value * 16807) % 2147483647; return (value - 1) / 2147483646; };
}
function buildLeaves(seed: number, side: 'right' | 'full'): Leaf[] {
  const random = seeded(seed);
  const leaves: Leaf[] = [];
  const counts = [9, 9, 4];
  ([0, 1, 2] as const).forEach(layer => {
    for (let i = 0; i < counts[layer]; i++) {
      const spread = side === 'right' ? 42 + random() * 64 : random() * 110 - 5;
      leaves.push({
        layer,
        x: layer === 2 ? (side === 'right' ? 70 + random() * 35 : random() * 100) : spread,
        y: layer === 2 ? 78 + random() * 30 : random() * 105 - 5,
        size: [60, 120, 230][layer] + random() * [50, 90, 120][layer],
        rotate: random() * 360,
        color: night.leaves[Math.floor(random() * night.leaves.length)],
        phase: random() * Math.PI * 2,
        amplitude: 2 + random() * 5,
      });
    }
  });
  return leaves;
}
const SAMPLES = Array.from({ length: 9 }, (_, i) => i / 8);
const layerStyle = [
  { opacity: .5, blur: 'blur(4px)', depth: 8 },
  { opacity: .92, blur: 'blur(0px)', depth: 18 },
  { opacity: .95, blur: 'blur(6px)', depth: 38 },
];

export function Canopy({ children, style, side = 'right', seed = 7, dim = 1 }: { children?: ReactNode; style?: StyleProp<ViewStyle>; side?: 'right' | 'full'; seed?: number; /** Fades the foliage when something sits in front of it. */ dim?: number }) {
  const enabled = useMotionEnabled();
  const leaves = useMemo(() => buildLeaves(seed, side), [seed, side]);
  const time = useRef(new Animated.Value(0)).current;
  const pointerX = useRef(new Animated.Value(0)).current;
  const pointerY = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!enabled) { time.setValue(0); return; }
    const loop = Animated.loop(Animated.timing(time, { toValue: 1, duration: 11000, easing: Easing.linear, useNativeDriver: native }));
    loop.start();
    return () => loop.stop();
  }, [enabled, time]);
  function follow(x: number, y: number) {
    if (!enabled) return;
    Animated.parallel([
      Animated.spring(pointerX, { toValue: x, tension: 40, friction: 14, useNativeDriver: native }),
      Animated.spring(pointerY, { toValue: y, tension: 40, friction: 14, useNativeDriver: native }),
    ]).start();
  }
  const pointerProps = web ? {
    onMouseMove: (event: { clientX: number; clientY: number; currentTarget: { getBoundingClientRect: () => DOMRect } }) => {
      const box = event.currentTarget.getBoundingClientRect();
      follow(((event.clientX - box.left) / box.width) * 2 - 1, ((event.clientY - box.top) / box.height) * 2 - 1);
    },
    onMouseLeave: () => follow(0, 0),
  } : {};
  const sway = (leaf: Leaf) => time.interpolate({ inputRange: SAMPLES, outputRange: SAMPLES.map(t => `${(leaf.amplitude * Math.sin(t * Math.PI * 2 + leaf.phase)).toFixed(2)}deg`) });
  const bob = (leaf: Leaf) => time.interpolate({ inputRange: SAMPLES, outputRange: SAMPLES.map(t => leaf.amplitude * 1.4 * Math.cos(t * Math.PI * 2 + leaf.phase)) });
  return <View style={[styles.panel, style]} {...pointerProps as object}>
    <View pointerEvents="none" aria-hidden style={StyleSheet.absoluteFill}>
      <View style={[styles.glow, web && { filter: 'blur(70px)' } as object]} />
      {layerStyle.map((layer, index) => <Animated.View key={index} style={[StyleSheet.absoluteFill, { opacity: layer.opacity * dim }, web && { filter: layer.blur } as object, enabled && { transform: [
        { translateX: pointerX.interpolate({ inputRange: [-1, 1], outputRange: [layer.depth, -layer.depth] }) },
        { translateY: pointerY.interpolate({ inputRange: [-1, 1], outputRange: [layer.depth * .6, -layer.depth * .6] }) },
      ] }]}>
        {leaves.filter(leaf => leaf.layer === index).map((leaf, i) => <Animated.View key={i} style={[styles.leaf, {
          left: `${leaf.x}%`, top: `${leaf.y}%`, width: leaf.size, height: leaf.size, marginLeft: -leaf.size / 2, marginTop: -leaf.size / 2,
          transform: [{ rotate: `${leaf.rotate}deg` }, ...(enabled ? [{ translateY: bob(leaf) }, { rotate: sway(leaf) }] : [])],
        }]}>
          <View style={[styles.blade, { backgroundColor: leaf.color, borderTopLeftRadius: leaf.size, borderBottomRightRadius: leaf.size }]} />
          <View style={[styles.vein, { width: leaf.size * 1.2, marginLeft: -leaf.size * .6, height: Math.max(1, leaf.size / 90) }]} />
        </Animated.View>)}
      </Animated.View>)}
      {side === 'full' && <View style={styles.shade} />}
      <GreenhouseRay strength={side === 'full' ? .6 : 1} />
    </View>
    {children}
  </View>;
}

const styles = StyleSheet.create({
  panel: { overflow: 'hidden', backgroundColor: night.base },
  glow: { position: 'absolute', top: -140, right: -60, width: 460, height: 460, borderRadius: 230, backgroundColor: night.glow, opacity: .2 },
  leaf: { position: 'absolute' },
  blade: { flex: 1 },
  vein: { position: 'absolute', left: '50%', top: '50%', backgroundColor: 'rgba(234, 244, 239, .2)', transform: [{ rotate: '-45deg' }] },
  // Veils foliage that sits behind text so the copy keeps its contrast.
  shade: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: night.base, opacity: .35 },
});
