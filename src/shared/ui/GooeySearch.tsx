// Search pill that splits into a round icon and a wider field, the two blobs stretching
// apart like sap through an SVG "goo" filter (web). Inspired by Aceternity's Gooey Input.
// Shapes and content sit on separate layers so the filter never blurs the text.
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, TextInput, View, type LayoutChangeEvent, type StyleProp, type TextInputInstance, type ViewStyle } from 'react-native';
import { useMotionEnabled } from './motion';
import { useReadableStyles, useThemePalette } from './theme';

const web = Platform.OS === 'web';
const H = 48, GAP = 8;

let filterReady = false;
function ensureGooFilter() {
  if (!web || filterReady || typeof document === 'undefined') return;
  filterReady = true;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden');
  svg.innerHTML = `<filter id="phyto-goo" x="-20%" y="-40%" width="140%" height="180%">
    <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur" />
    <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10" result="goo" />
    <feComposite in="SourceGraphic" in2="goo" operator="atop" /></filter>`;
  document.body.appendChild(svg);
}

export function GooeySearch({ value, onChangeText, placeholder, accessibilityLabel, label = 'Rechercher', onSubmit, maxLength = 120, startOpen = false, disabled = false, style }: {
  value: string; onChangeText: (text: string) => void; placeholder?: string; accessibilityLabel: string;
  /** Text of the closed pill. */
  label?: string;
  /** When given, the round icon and the keyboard's return key launch the search. */
  onSubmit?: () => void;
  maxLength?: number; startOpen?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const styles = useReadableStyles(baseStyles);
  const colors = useThemePalette();
  const motion = useMotionEnabled();
  const input = useRef<TextInputInstance>(null);
  const [width, setWidth] = useState(320);
  const [open, setOpen] = useState(startOpen || !!value);
  const progress = useRef(new Animated.Value(open ? 1 : 0)).current;
  useEffect(() => { ensureGooFilter(); }, []);
  useEffect(() => { if (value && !open) setOpen(true); }, [value]);
  useEffect(() => {
    if (!motion) { progress.setValue(open ? 1 : 0); return; }
    const animation = Animated.timing(progress, { toValue: open ? 1 : 0, duration: open ? 620 : 420, easing: Easing.bezier(.6, 0, .2, 1), useNativeDriver: false });
    animation.start();
    return () => animation.stop();
  }, [open, motion, progress]);
  useEffect(() => {
    if (!open || startOpen) return;
    const timer = setTimeout(() => input.current?.focus(), motion ? 260 : 0);
    return () => clearTimeout(timer);
  }, [open]);

  const closed = Math.min(width, 176);
  const field = Math.max(width - H - GAP, 120);
  const circleLeft = progress.interpolate({ inputRange: [0, 1], outputRange: [(closed - H) / 2, 0] });
  const pillLeft = progress.interpolate({ inputRange: [0, 1], outputRange: [0, H + GAP] });
  const pillWidth = progress.interpolate({ inputRange: [0, 1], outputRange: [closed, field] });
  const fill = colors.forest, ink = colors.onTerracotta;
  function close() { if (!startOpen && !value) setOpen(false); }

  return <View onLayout={(event: LayoutChangeEvent) => setWidth(Math.round(event.nativeEvent.layout.width))} style={[styles.root, style]}>
    <Animated.View aria-hidden pointerEvents="none" style={[StyleSheet.absoluteFill, web && ({ filter: 'url(#phyto-goo)' } as object)]}>
      <Animated.View style={[styles.blob, { width: H, left: circleLeft, backgroundColor: fill }]} />
      <Animated.View style={[styles.blob, { width: pillWidth, left: pillLeft, backgroundColor: fill }]} />
    </Animated.View>
    {!open && <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint="Ouvre le champ de recherche" disabled={disabled} onPress={() => setOpen(true)} style={[styles.closed, { width: closed }]}>
      <Text style={[styles.icon, { color: ink }]}>⌕</Text><Text style={[styles.label, { color: ink }]}>{label}</Text>
    </Pressable>}
    {open && <>
      <Animated.View style={[styles.circle, { left: circleLeft, opacity: progress }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={onSubmit ? 'Lancer la recherche' : 'Aller au champ de recherche'} disabled={disabled} onPress={() => onSubmit ? onSubmit() : input.current?.focus()} style={styles.circleButton}>
          <Text style={[styles.icon, { color: ink }]}>⌕</Text>
        </Pressable>
      </Animated.View>
      <Animated.View style={[styles.fieldWrap, { left: pillLeft, width: pillWidth, opacity: progress.interpolate({ inputRange: [0, .45, 1], outputRange: [0, 0, 1] }) }]}>
        <TextInput ref={input} accessibilityLabel={accessibilityLabel} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={`${ink}AA`} editable={!disabled}
          maxLength={maxLength} autoCorrect={false} returnKeyType="search" onSubmitEditing={onSubmit} onBlur={close}
          onKeyPress={event => { if ((event.nativeEvent as { key?: string }).key === 'Escape') { onChangeText(''); if (!startOpen) setOpen(false); } }}
          style={[styles.input, { color: ink }, web && ({ outlineStyle: 'none' } as object)]} />
        {!!value && <Pressable accessibilityRole="button" accessibilityLabel="Effacer la recherche" onPress={() => { onChangeText(''); input.current?.focus(); }} style={styles.clear}>
          <Text style={[styles.clearText, { color: ink }]}>×</Text>
        </Pressable>}
      </Animated.View>
    </>}
  </View>;
}

const baseStyles = StyleSheet.create({
  root: { height: H, width: '100%', alignSelf: 'stretch' },
  blob: { position: 'absolute', top: 0, height: H, borderRadius: H / 2 },
  closed: { position: 'absolute', left: 0, top: 0, height: H, borderRadius: H / 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 18 },
  circle: { position: 'absolute', top: 0, width: H, height: H },
  circleButton: { width: H, height: H, borderRadius: H / 2, alignItems: 'center', justifyContent: 'center' },
  fieldWrap: { position: 'absolute', top: 0, height: H, flexDirection: 'row', alignItems: 'center', borderRadius: H / 2 },
  input: { flex: 1, minWidth: 0, height: H, paddingHorizontal: 20, fontSize: 15, borderRadius: H / 2 },
  clear: { width: 44, height: H, alignItems: 'center', justifyContent: 'center' },
  clearText: { fontSize: 22, lineHeight: 26 },
  icon: { fontSize: 20, lineHeight: 24, fontWeight: '600' },
  label: { fontSize: 15, fontWeight: '600' },
});
