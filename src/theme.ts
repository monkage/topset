import { useColorScheme } from 'react-native';
import { useApp } from './store';
import type { Color } from './data/exercises';

// Colours come from lifting plates: 45 blue, 35 yellow, 25 green, 55 red.
export const PLATE = { blue: '#0B49F5', yellow: '#FFC400', green: '#0B8A49', red: '#DB2A24', steel: '#8A8F98' };

export const light = {
  dark: false, bg: '#FFFFFF', panel: '#F0F1F3', line: '#DADCE0', ink: '#101114', sub: '#5A5E66',
  blue: '#0B49F5', green: '#0B7D43', red: '#C9231D', body: '#D5D8DD',
};
export const dark = {
  dark: true, bg: '#000000', panel: '#1B1C1F', line: '#34363B', ink: '#FFFFFF', sub: '#A6AAB2',
  blue: '#7FA0FF', green: '#4BD08B', red: '#FF7A72', body: '#3A3D43',
};
export type Theme = typeof light;

export interface Field { bg: string; ink: string; body: string; worked: string; helped: string; btn: string; btnInk: string; restBg: string; restFill: string }
const RED = { restBg: '#8E1511', restFill: '#DB2A24' };
/** Each workout owns a colour, so you know which one you are in at a glance. */
export const FIELD: Record<Color, Field> = {
  blue: { bg: PLATE.blue, ink: '#FFFFFF', body: '#0A3BC6', worked: '#FFFFFF', helped: '#86A6FF', btn: '#FFFFFF', btnInk: '#0A3BC6', ...RED },
  yellow: { bg: PLATE.yellow, ink: '#101114', body: '#E3A900', worked: '#101114', helped: '#8C6A00', btn: '#101114', btnInk: '#FFFFFF', ...RED },
  red: { bg: '#CF231D', ink: '#FFFFFF', body: '#A51813', worked: '#FFFFFF', helped: '#FF9D97', btn: '#FFFFFF', btnInk: '#A51813', restBg: '#101114', restFill: '#4A4D55' },
  green: { bg: '#0A7A41', ink: '#FFFFFF', body: '#075F32', worked: '#FFFFFF', helped: '#7CCB9F', btn: '#FFFFFF', btnInk: '#075F32', ...RED },
  pink: { bg: '#FF9CC2', ink: '#101114', body: '#F07FAC', worked: '#101114', helped: '#9C3F67', btn: '#101114', btnInk: '#FFFFFF', ...RED },
  black: { bg: '#26282D', ink: '#FFFFFF', body: '#404349', worked: '#FFFFFF', helped: '#9BA0AA', btn: '#FFFFFF', btnInk: '#26282D', ...RED },
};

/** Mobility has its own colour, so it never looks like a lifting day. */
export const MOB: Field = { bg: '#FF7A1A', ink: '#101114', body: '#E2620A', worked: '#101114', helped: '#8A3B00', btn: '#101114', btnInk: '#FFFFFF', ...RED };

export function useTheme(): Theme {
  const sys = useColorScheme();
  const pref = useApp((s) => s.appearance);
  return (pref === 'auto' ? sys === 'dark' : pref === 'dark') ? (dark as Theme) : light;
}

export const F = {
  r: 'SofiaSans_400Regular', s: 'SofiaSans_600SemiBold', b: 'SofiaSans_800ExtraBold',
  x: 'SofiaSansExtraCondensed_800ExtraBold',
};
