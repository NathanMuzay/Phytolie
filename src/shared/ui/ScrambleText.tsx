// Text that decodes from random glyphs into place, left to right, the first time it is
// seen (igloo.inc-style). Meant for short monospace labels, where glyph widths match.
import { useEffect, useRef, useState, type RefObject } from 'react';
import { Platform, Text, type StyleProp, type TextStyle, type ViewInstance } from 'react-native';
import { useMotionEnabled } from './motion';

const GLYPHS = 'abcdefghijklmnopqrstuvwxyz0123456789/\\|<>+=*#%';
const web = Platform.OS === 'web';

/** True once the element has entered the viewport (web). Always true on native. */
export function useInView(ref: RefObject<ViewInstance | null>, margin = '0px 0px -12% 0px') {
  const [seen, setSeen] = useState(!web);
  useEffect(() => {
    if (seen) return;
    const node = ref.current as unknown as Element | null;
    if (!node || typeof IntersectionObserver === 'undefined') { setSeen(true); return; }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setSeen(true); observer.disconnect(); }
    }, { rootMargin: margin });
    observer.observe(node);
    return () => observer.disconnect();
  }, [seen]);
  return seen;
}

export function scrambleFrame(text: string, elapsed: number, duration: number, random = Math.random) {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const revealAt = (i / Math.max(text.length, 1)) * duration * .75 + duration * .2;
    out += char === ' ' || elapsed >= revealAt ? char : GLYPHS[Math.floor(random() * GLYPHS.length)];
  }
  return out;
}

export function ScrambleText({ text, style, active = true, duration = 900, delay = 0, accessibilityRole, numberOfLines }: {
  text: string; style?: StyleProp<TextStyle>; active?: boolean; duration?: number; delay?: number;
  accessibilityRole?: 'header' | 'link' | 'text'; numberOfLines?: number;
}) {
  const motion = useMotionEnabled();
  const [shown, setShown] = useState(motion ? scrambleFrame(text, 0, duration) : text);
  const frame = useRef(0);
  useEffect(() => {
    if (!motion) { setShown(text); return; }
    if (!active) return;
    let start = 0;
    const tick = (now: number) => {
      if (!start) start = now + delay;
      const elapsed = now - start;
      if (elapsed < 0) { frame.current = requestAnimationFrame(tick); return; }
      if (elapsed >= duration) { setShown(text); return; }
      setShown(scrambleFrame(text, elapsed, duration));
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [text, active, motion, duration, delay]);
  return <Text accessibilityRole={accessibilityRole} aria-label={text} numberOfLines={numberOfLines} style={style}>{shown}</Text>;
}
