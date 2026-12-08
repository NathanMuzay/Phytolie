import { useMemo } from 'react';
import { Platform, useWindowDimensions, type TextStyle, type ViewStyle, type ImageStyle } from 'react-native';
import { useAccessibility } from '../accessibility/AccessibilityProvider';
import { readableTextMetrics } from '../accessibility/accessibility';

import { palette, contrastPalette, themes } from './appearance';
export { palette, night } from './appearance';
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export function useThemePalette() {
  const { settings } = useAccessibility();
  return settings.highContrast ? contrastPalette : themes[settings.theme] ?? palette;
}
/** True when the page is light: the day theme or high contrast. */
export function useLightTheme() {
  const { settings } = useAccessibility();
  return settings.highContrast || settings.theme === 'day';
}
export const fonts = {
  // A fine, tightly tracked system grotesque: no web font download, nothing sent to a font CDN.
  editorial: Platform.select({ web: '"Segoe UI Variable Display", "SF Pro Display", -apple-system, BlinkMacSystemFont, "Helvetica Neue", system-ui, sans-serif', ios: 'System', default: 'sans-serif' }),
  // Small technical readouts (landing page), so decoding glyphs keep a steady width.
  mono: Platform.select({ web: '"Cascadia Mono", "SF Mono", ui-monospace, Menlo, Consolas, monospace', ios: 'Menlo', default: 'monospace' }),
  annotation: Platform.select({ web: '"Segoe UI Variable Text", "SF Pro Text", -apple-system, BlinkMacSystemFont, "Helvetica Neue", system-ui, sans-serif', ios: 'System', default: 'sans-serif' }),
};
export const botanicalPhoto = require('../../../assets/botanical/monstera.jpg');

export function useReadableStyles<T extends Record<string, ViewStyle | TextStyle | ImageStyle>>(base: T): T {
  const { width } = useWindowDimensions();
  const desktop = Platform.OS === 'web' && width >= 860;
  const { settings } = useAccessibility();
  const colors = useThemePalette();
  return useMemo(() => Object.fromEntries(Object.entries(base).map(([key, original]) => {
    let style = { ...original } as TextStyle;
    if (colors !== palette) {
      for (const property of Object.keys(style)) {
        const value = (style as Record<string, unknown>)[property];
        const colorKey = Object.keys(palette).find(name => palette[name as keyof typeof palette] === value) as keyof typeof palette | undefined;
        if (property === 'color' && value === palette.surface) style = { ...style, color: colors.onTerracotta };
        else if (colorKey) (style as Record<string, unknown>)[property] = colors[colorKey];
      }
    }
    if (style.fontSize == null && (style.color != null || style.fontWeight != null || style.fontFamily != null)) style = { ...style, fontSize: 14 };
    if (style.fontSize != null) {
      const editorialHeading = style.fontFamily === fonts.editorial && style.fontSize >= 26;
      const metrics = readableTextMetrics(style.fontSize, style.lineHeight, width, desktop, settings);
      Object.assign(style, metrics);
      if (editorialHeading && !settings.spaciousText) style = { ...style, lineHeight: Math.ceil(metrics.fontSize * 1.16) };
    }
    if (settings.simpleFont && style.fontFamily) style = { ...style, fontFamily: Platform.select({ web: 'Arial, sans-serif', ios: 'System', default: 'sans-serif' }) };
    return [key, style];
  })) as T, [base, desktop, width, settings, colors]);
}
