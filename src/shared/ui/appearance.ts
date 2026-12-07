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
// "Nuit profonde": the same garden with fewer lights on.
export const darkPalette: typeof palette = {
  paper: '#050D0A', surface: '#0B1712', olive: '#8FCBB0',
  ink: '#DCE8E1', muted: '#93AA9F', line: '#4D6F60',
  sage: '#132820', forest: '#B9E3CF', terracotta: '#E3A774', onTerracotta: '#050D0A',
  danger: '#F59585', dew: '#72C2D4',
};
// Fixed colours for the immersive canopy panels and garden illustrations, identical in every theme.
export const night = {
  base: '#0E2219', deep: '#071510', glow: '#9FD8C4', text: '#EAF4EF', soft: '#B5CEC3',
  leaves: ['#1E5A44', '#2B7357', '#3F8C6B', '#5FA585', '#163F31'],
  water: '#7FD3E6', thirsty: '#A89F5E', pot: '#B9785A', potShade: '#8E5741', soil: '#3A2A20',
};
