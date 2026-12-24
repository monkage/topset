import React, { useMemo } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useSeen } from '../crew/Crew';
import { rankName, tierOf } from '../rank/rank';
import { AURA, BADGE, FORM } from './pictures';

/** One loud colour per rank, the lighter one for its rays, the text that reads on it, a colour for bars, and the sky in his own picture. */
export const LOOK = [
  { bg: '#27355E', ray: '#2F3F6E', ink: '#FFFFFF', bar: '#5FD6A5', sky: '#27355E' }, { bg: '#FF4F93', ray: '#FF76AC', ink: '#14151A', bar: '#14151A', sky: '#FF4F93' }, { bg: '#FFC400', ray: '#FFD54A', ink: '#14151A', bar: '#1F63FF', sky: '#FFC400' }, { bg: '#A8FF1F', ray: '#BDFF57', ink: '#14151A', bar: '#6A35D6', sky: '#0F1A0A' },
  { bg: '#FF7A1A', ray: '#FF9838', ink: '#14151A', bar: '#8F0B08', sky: '#FF7A1A' }, { bg: '#2A2106', ray: '#3D3009', ink: '#FFFFFF', bar: '#FFC814', sky: '#08080A' }, { bg: '#B3081F', ray: '#C91A33', ink: '#FFFFFF', bar: '#14151A', sky: '#0A0305' }, { bg: '#0B1E7A', ray: '#122A9C', ink: '#FFFFFF', bar: '#3CE6FF', sky: '#050B2E' },
];
/** Text that reads on the sky. */
export const onSky = (step: number | null) => { const c = LOOK[step === null ? 0 : tierOf(step)]; return c.sky === c.bg ? c.ink : '#FFFFFF'; };
export const lookOf = (step: number | null) => LOOK[step === null ? 0 : tierOf(step)];
/** What each of the forty steps adds. */
export const ADDS = [
  'Asleep on the couch', 'Sat up. That counts', 'One foot on the floor', 'Standing, couch attached', 'Gone for good', 'They will not move', 'They moved!', 'Halfway. Do not talk to him', 'Nearly there', 'Two whole pounds, overhead',
  'Is that a vein?', 'Rolled up his sleeves', 'Bought a measuring tape', 'Showed it to his mom', 'Arm bigger than him', 'Loaded the bar', 'Second plate', 'Hood up, music loud', 'Third plate, the bar bends', 'Chalk and lightning',
  'Doors are a problem', 'Cracks the floor', 'Drags 200s', 'Drags 500s', 'The gym asked him to leave', 'The mirror looks at him', 'Shoulder armor', 'Gold fire', 'The cape', 'The crown',
  'The music stopped', 'Lava floor', 'Grew blades', 'The axe', 'All of it at once', 'Above the clouds', 'The moon shows up', 'Planes go around him', 'Lifts the runway bar', 'Splits the moon',
];
const full = { width: '100%', height: '100%' } as const;
/** How tall a rank's picture is next to its width. */
export const TALL = 442 / 420;
/** A rank's badge, for lists. */
export function Badge({ step, size, dim }: { step: number; size: number; dim?: boolean }) {
  return <Image source={BADGE[step]} style={{ width: size, height: size, opacity: dim ? 0.35 : 1 }} fadeDuration={0} accessibilityLabel={rankName(step)} />;
}
const RAYS = Array.from({ length: 12 }, (_, i) => { const a = (i * 30 * Math.PI) / 180, b = ((i * 30 + 15) * Math.PI) / 180, f = (n: number) => (50 + n * 90).toFixed(1); return `M50 50L${f(Math.cos(a))} ${f(Math.sin(a))}L${f(Math.cos(b))} ${f(Math.sin(b))}z`; }).join('');
/** The rays behind a rank. Fills whatever it is put in. */
export const Rays = ({ step, at = 0.5 }: { step: number | null; at?: number }) => <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}><Svg style={{ position: 'absolute', left: '-50%', width: '200%', height: 900, top: `${at * 100}%`, marginTop: -450 }} viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice"><Path d={RAYS} fill={lookOf(step).ray} /></Svg></View>;

type Pose = [at: number, y: number, r: number, sx: number, sy: number];
/** One small move per rank: a snore, a shake, a pump, a heave, a stomp, a flex, and two that loom. Heights are in hundredths of the picture. */
const MOVES: [ms: number, stops: Pose[]][] = [
  [2400, [[0, 0, 0, 1, 1], [40, -0.8, 1.2, 1, 1], [60, 0, 0, 1.02, 0.97], [100, 0, 0, 1, 1]]],
  [150, [[0, 0, -0.8, 1, 1], [50, -0.4, 0.8, 1, 1], [100, 0, -0.8, 1, 1]]],
  [1100, [[0, 0, 0, 1.02, 0.97], [45, -2.4, 0, 0.985, 1.03], [100, 0, 0, 1.02, 0.97]]],
  [2200, [[0, 0, 0, 1, 1], [18, 0, 0, 1, 1], [30, 0, 0, 1.04, 0.94], [44, -1.8, 0, 0.985, 1.03], [56, 0, 0, 1.03, 0.96], [68, 0, 0, 1, 1], [100, 0, 0, 1, 1]]],
  [1350, [[0, 0, 0, 1, 1], [30, 0, 0, 0.985, 0.985], [42, 0, 0, 1.05, 1.045], [60, 0, 0, 1.04, 1.035], [100, 0, 0, 1, 1]]],
  [1400, [[0, 0, 0, 1, 1], [22, 0.6, 0, 0.98, 0.98], [36, -1.4, 0, 1.05, 1.04], [46, -0.6, 0, 1.02, 1.015], [56, -1.2, 0, 1.045, 1.035], [100, 0, 0, 1, 1]]],
  [2200, [[0, 0, 0, 1, 1], [50, -1.2, 0, 1.03, 1.035], [100, 0, 0, 1, 1]]],
  [3200, [[0, 0, 0, 1, 1], [28, -0.6, 0, 1.03, 1.035], [32, 0.4, 0, 1.03, 1.03], [40, -0.8, 0, 1.02, 1.03], [100, 0, 0, 1, 1]]],
];
const play = ([ms, stops]: (typeof MOVES)[number], size: number) => ({ animationName: Object.fromEntries(stops.map(([at, y, r, sx, sy]) => [`${at}%`, { transform: [{ translateY: (y * size) / 100 }, { rotate: `${r}deg` }, { scaleX: sx }, { scaleY: sy }] }])), animationDuration: ms, animationIterationCount: 'infinite', animationTimingFunction: 'ease-in-out' }) as object;
const FIRE = play([420, [[0, 0, -0.6, 1.02, 0.94], [50, 0, 0.8, 0.97, 1.08], [100, 0, -0.6, 1.02, 0.94]]], 1);
const REST = {};
/** The plate man that goes with a rank, cut out, for small places. `still` for lists. */
export function Form({ step, size, still }: { step: number; size: number; still?: boolean }) {
  const calm = useReducedMotion(), seen = useSeen(), run = seen && !calm && !still, move = useMemo(() => (run ? play(MOVES[tierOf(step)], size) : REST), [run, step, size]);
  return (
    <View style={{ width: size, height: size * TALL }} accessible accessibilityLabel={`${rankName(step)}: ${ADDS[step]}`}>
      {!!AURA[step] && <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: 'bottom' }, run ? FIRE : REST]}><Image source={AURA[step]} style={full} fadeDuration={0} /></Animated.View>}
      <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: 'bottom' }, move]}><Image source={FORM[step]} style={full} fadeDuration={0} /></Animated.View>
    </View>
  );
}
