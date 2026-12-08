// A potted plant that builds itself as the page scrolls, brick by brick from the pot up,
// the way igloo.inc assembles its igloo. Plain Views driven by one Animated progress (0 → 1),
// so it stays light without WebGL. Readouts decode once the plant is complete.
import { useRef } from 'react';
import { Animated, StyleSheet, View, type ViewInstance, type ViewStyle } from 'react-native';
import { night } from '../../shared/ui/appearance';
import { fonts } from '../../shared/ui/theme';
import { ScrambleText, useInView } from '../../shared/ui/ScrambleText';

const W = 480, H = 460, CX = 240;
type Piece = { x: number; y: number; w: number; h: number; r: number; color: string; leaf?: boolean; radius?: number };

function seeded(seed: number) {
  let value = seed;
  return () => { value = (value * 16807) % 2147483647; return (value - 1) / 2147483646; };
}

function buildPieces(): Piece[] {
  const pieces: Piece[] = [];
  // Pot: staggered brick rows, bottom row first.
  for (let row = 3; row >= 0; row--) {
    const width = 176 - row * 12; // tapers towards the base
    const y = 318 + row * 30;
    const left = CX - width / 2;
    const splits = row % 2 ? [0, .5, 1] : [0, 1 / 3, 2 / 3, 1];
    for (let i = 0; i < splits.length - 1; i++) {
      pieces.push({ x: left + splits[i] * width + 1, y, w: (splits[i + 1] - splits[i]) * width - 2, h: 28, r: 0, color: (row + i) % 2 ? night.potShade : night.pot, radius: 5 });
    }
  }
  pieces.push({ x: CX - 98, y: 298, w: 196, h: 20, r: 0, color: night.pot, radius: 6 });
  pieces.push({ x: CX - 86, y: 290, w: 172, h: 10, r: 0, color: night.soil, radius: 5 });
  for (let i = 0; i < 3; i++) pieces.push({ x: CX - 3, y: 248 - i * 48, w: 6, h: 50, r: i === 2 ? 6 : 0, color: night.leaves[0], radius: 3 });
  const leaves: [number, number, number, number, number, number][] = [
    [-62, 262, 92, 38, -22, 1], [64, 258, 94, 40, 20, 2], [-84, 214, 98, 40, -34, 3], [86, 208, 96, 40, 32, 1],
    [-58, 168, 90, 38, -46, 2], [62, 160, 90, 38, 44, 3], [-30, 118, 80, 34, -62, 4], [34, 112, 80, 34, 60, 1], [0, 74, 70, 34, -88, 3],
  ];
  // Rotations are negated so each leaf rises away from the stem.
  for (const [dx, y, w, h, r, c] of leaves) pieces.push({ x: CX + dx - w / 2, y: y - h / 2, w, h, r: -r, color: night.leaves[c], leaf: true });
  return pieces;
}
const PIECES = buildPieces();
const random = seeded(7);
const SCATTER = PIECES.map(() => ({ x: (random() - .5) * 760, y: -260 - random() * 420, r: (random() - .5) * 240 }));

const READOUTS = [
  { anchor: [CX + 86, 208], label: [372, 150], name: 'lumière', value: '1 400 lx' },
  { anchor: [CX - 84, 214], label: [6, 170], name: 'arrosage', value: 'tous les 9 j' },
  { anchor: [CX + 70, 372], label: [372, 330], name: 'pot', value: 'Ø 17 cm' },
  { anchor: [CX - 60, 296], label: [6, 290], name: 'pièce', value: '21 °C' },
] as const;

export function AssembledPlant({ progress, size }: { progress: Animated.AnimatedInterpolation<number>; size: number }) {
  const holder = useRef<ViewInstance>(null);
  const seen = useInView(holder);
  const scale = size / W;
  const count = PIECES.length;
  const readoutOpacity = progress.interpolate({ inputRange: [.82, 1], outputRange: [0, 1], extrapolate: 'clamp' });
  return <View ref={holder} aria-hidden style={{ width: size, height: H * scale }}>
    <View style={[styles.stage, { transform: [{ scale }] }]}>
      <View style={[styles.glow, { left: CX - 170, top: 60 }]} />
      {PIECES.map((piece, index) => {
        const from = (index / count) * .72, to = Math.min(from + .26, 1);
        const local = progress.interpolate({ inputRange: [from, to], outputRange: [0, 1], extrapolate: 'clamp' });
        const scatter = SCATTER[index];
        const leafShape: ViewStyle = piece.leaf ? { borderTopLeftRadius: piece.h, borderBottomRightRadius: piece.h, borderTopRightRadius: 6, borderBottomLeftRadius: 6 } : { borderRadius: piece.radius ?? 4 };
        return <Animated.View key={index} style={[styles.piece, leafShape, {
          left: piece.x, top: piece.y, width: piece.w, height: piece.h, backgroundColor: piece.color,
          opacity: local.interpolate({ inputRange: [0, .25, 1], outputRange: [0, 1, 1] }),
          transform: [
            { translateX: local.interpolate({ inputRange: [0, 1], outputRange: [scatter.x, 0] }) },
            { translateY: local.interpolate({ inputRange: [0, 1], outputRange: [scatter.y, 0] }) },
            { rotate: local.interpolate({ inputRange: [0, 1], outputRange: [`${piece.r + scatter.r}deg`, `${piece.r}deg`] }) },
          ],
        }]} />;
      })}
      {/* Below ~380 px the readouts would shrink past legibility; the copy beside the plant names them. */}
      {size >= 380 && <Animated.View style={[StyleSheet.absoluteFill, { opacity: readoutOpacity }]}>
        {READOUTS.map((item, index) => {
          const [ax, ay] = item.anchor, [lx, ly] = item.label;
          const right = lx > CX;
          const lineY = ly + 16;
          return <View key={item.name} style={StyleSheet.absoluteFill}>
            <View style={[styles.dot, { left: ax - 4, top: ay - 4 }]} />
            <View style={[styles.line, { left: ax, top: Math.min(ay, lineY), width: 1, height: Math.abs(ay - lineY) }]} />
            <View style={[styles.line, { top: lineY, height: 1, left: right ? ax : lx + 100, width: right ? lx - ax : ax - lx - 100 }]} />
            <View style={[styles.readout, { left: lx, top: ly }]}>
              <ScrambleText text={item.name} active={seen} delay={900 + index * 140} style={styles.readoutName} />
              <ScrambleText text={item.value} active={seen} delay={1000 + index * 140} style={styles.readoutValue} />
            </View>
          </View>;
        })}
      </Animated.View>}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  stage: { position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: 'top left' } as ViewStyle,
  glow: { position: 'absolute', width: 340, height: 340, borderRadius: 170, backgroundColor: night.glow, opacity: .07 },
  piece: { position: 'absolute', boxShadow: 'inset 0px 1px 0px rgba(255, 255, 255, .16), 0px 6px 14px rgba(0, 0, 0, .28)' } as ViewStyle,
  dot: { position: 'absolute', width: 8, height: 8, borderRadius: 4, borderWidth: 1, borderColor: night.glow, backgroundColor: night.deep },
  line: { position: 'absolute', backgroundColor: 'rgba(159, 216, 196, .45)' },
  readout: { position: 'absolute', width: 100, gap: 2 },
  readoutName: { fontFamily: fonts.mono, fontSize: 11, color: night.soft },
  readoutValue: { fontFamily: fonts.mono, fontSize: 13, color: night.text },
});
