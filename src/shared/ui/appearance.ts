// "Jardin de nuit" art direction: a deep spruce night, crisp Linear-like surfaces,
// mint chlorophyll for actions, dew blue for water, pollen amber for plants that need you.
export const palette = {
  paper: '#0B1A15', surface: '#11231C', olive: '#9FDCC0',
  ink: '#E8F2EC', muted: '#9DB5A9', line: '#557A69',
  sage: '#1A3329', forest: '#CFEFDF', terracotta: '#F0B37E', onTerracotta: '#0B1A15',
  danger: '#FF9C8A', dew: '#7FD3E6',
};
export const contrastPalette: typeof palette = {
  paper: '#FFFFFF', surface: '#FFFFFF', olive: '#123F2A',
  ink: '#000000', muted: '#262626', line: '#595959',
  sage: '#E5F1E9', forest: '#103420', terracotta: '#852510', onTerracotta: '#FFFFFF',
  danger: '#852510', dew: '#0B4654',
};
// "Nuit noire": lights almost out, near-black surfaces (OLED friendly).
export const darkPalette: typeof palette = {
  paper: '#010302', surface: '#080D0B', olive: '#8FCBB0',
  ink: '#E4EEE8', muted: '#93AA9F', line: '#34493F',
  sage: '#111B16', forest: '#B9E3CF', terracotta: '#E3A774', onTerracotta: '#010302',
  danger: '#F59585', dew: '#72C2D4',
};
// "Jour": the greenhouse at noon, pale mint paper and deep chlorophyll ink.
export const dayPalette: typeof palette = {
  paper: '#EDF3EE', surface: '#FFFFFF', olive: '#1F6B4E',
  ink: '#10241B', muted: '#4A6155', line: '#A9BFB3',
  sage: '#DDE9E2', forest: '#123F2A', terracotta: '#8F4517', onTerracotta: '#FFFFFF',
  danger: '#B3261E', dew: '#17708A',
};
export type ThemeName = 'day' | 'night' | 'black';
export const themes: Record<ThemeName, typeof palette> = { day: dayPalette, night: palette, black: darkPalette };
// Fixed colours for the immersive canopy panels and garden illustrations, identical in every theme.
export const night = {
  base: '#0E2219', deep: '#071510', glow: '#9FD8C4', text: '#EAF4EF', soft: '#B5CEC3',
  leaves: ['#1E5A44', '#2B7357', '#3F8C6B', '#5FA585', '#163F31'],
  water: '#7FD3E6', thirsty: '#A89F5E', pot: '#B9785A', potShade: '#8E5741', soil: '#3A2A20',
};
