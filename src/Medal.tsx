import React, { useEffect, useId } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Stop, Text as SvgT } from 'react-native-svg';
import type { Medal, MedalSet } from './engine';
import { F, useTheme } from './theme';

type Tone = { lite: string; mid: string; deep: string; ink: string };
/** Each set is cast in its own plate colour; the last one in polished steel. */
export const TONE: Record<MedalSet, Tone> = {
  Clubs: { lite: '#7A808C', mid: '#2B2E35', deep: '#0B0C0E', ink: '#FFC400' },
  'Showing up': { lite: '#5E8BFF', mid: '#0B49F5', deep: '#062C9C', ink: '#FFFFFF' }, Streaks: { lite: '#FFE27A', mid: '#FFC400', deep: '#C08A00', ink: '#2B2000' },
  'Weight moved': { lite: '#FF7D76', mid: '#DB2A24', deep: '#8A110D', ink: '#FFFFFF' }, 'Getting stronger': { lite: '#4FCB8A', mid: '#0B8A49', deep: '#05512A', ink: '#FFFFFF' },
  Exploring: { lite: '#F4F6F9', mid: '#AEB4BF', deep: '#6B717D', ink: '#1D1F24' },
};
/** The colour of its progress bar. Black would not show. */
export const barOf = (s: MedalSet) => (s === 'Clubs' ? '#E0A800' : TONE[s].mid);
const arc = (r: number, a: number, b: number) => { const p = (d: number) => `${(Math.cos((d * Math.PI) / 180) * r).toFixed(2)} ${(Math.sin((d * Math.PI) / 180) * r).toFixed(2)}`; return `M${p(a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${p(b)}`; };
/** A cast weight plate: rim, groove, grip slots, raised numbers and a steel hub. Locked ones are bare iron with a progress ring. */
export function PlateMedal({ m, size }: { m: Medal; size: number }) {
  const t = useTheme(), on = !!m.at, c = TONE[m.set], id = `${m.id}${useId()}`.replace(/\W/g, ''), fs = m.face.length > 3 ? 17 : m.face.length > 2 ? 21 : 26, share = m.got / m.need, len = 2 * Math.PI * 47;
  if (!on) return (
    <Svg width={size} height={size} viewBox="-52 -54 104 108" accessibilityLabel={`${m.name}, not earned yet`}>
      <Circle r={47} cx={0} cy={0} fill={t.panel} stroke={t.line} strokeWidth={5} />{share > 0 && <Circle r={47} cx={0} cy={0} fill="none" stroke={barOf(m.set)} strokeWidth={5} strokeLinecap="round" strokeDasharray={[share * len, len]} transform="rotate(-90)" />}
      <Circle r={35} cx={0} cy={0} fill="none" stroke={t.line} strokeWidth={1.5} />
      <SvgT x={0} y={-15} textAnchor="middle" fontFamily={F.x} fontSize={fs} fill={t.sub}>{m.face}</SvgT><G transform="rotate(180)"><SvgT x={0} y={-15} textAnchor="middle" fontFamily={F.x} fontSize={fs} fill={t.sub}>{m.face}</SvgT></G>
      <Circle r={8} cx={0} cy={0} fill={t.bg} stroke={t.line} strokeWidth={2} />
    </Svg>
  );
  return (
    <Svg width={size} height={size} viewBox="-52 -54 104 108" accessibilityLabel={`${m.name}, earned`}>
      <Defs>
        <LinearGradient id={`r${id}`} x1="0.15" y1="0" x2="0.85" y2="1"><Stop offset="0" stopColor={c.lite} /><Stop offset="0.45" stopColor={c.mid} /><Stop offset="1" stopColor={c.deep} /></LinearGradient>
        <LinearGradient id={`w${id}`} x1="0.2" y1="0" x2="0.8" y2="1"><Stop offset="0" stopColor={c.deep} /><Stop offset="0.35" stopColor={c.mid} /><Stop offset="1" stopColor={c.mid} /></LinearGradient>
        <RadialGradient id={`h${id}`} cx="0.35" cy="0.3" r="0.8"><Stop offset="0" stopColor="#FFFFFF" /><Stop offset="0.5" stopColor="#C4C9D2" /><Stop offset="1" stopColor="#7C828E" /></RadialGradient>
      </Defs>
      <Circle r={49} cx={0} cy={3.5} fill="#000000" opacity={0.2} /><Circle r={49} cx={0} cy={1.6} fill={c.deep} /><Circle r={49} cx={0} cy={0} fill={`url(#r${id})`} />
      <Path d={arc(47, 200, 300)} stroke="#FFFFFF" strokeOpacity={0.65} strokeWidth={1.8} strokeLinecap="round" fill="none" />
      <Circle r={41} cx={0} cy={0} fill="none" stroke={c.deep} strokeWidth={1.6} opacity={0.75} /><Circle r={39.6} cx={0} cy={0} fill={`url(#w${id})`} />
      <Path d={arc(38.6, 20, 120)} stroke="#FFFFFF" strokeOpacity={0.4} strokeWidth={1.2} strokeLinecap="round" fill="none" />
      {[0, 180].map((a) => <Path key={a} d={arc(27, a - 27, a + 27)} stroke={c.deep} strokeWidth={9} strokeLinecap="round" fill="none" />)}{[0, 180].map((a) => <Path key={`i${a}`} d={arc(27.6, a - 26, a + 26)} stroke="#0A0B0D" strokeOpacity={0.5} strokeWidth={6} strokeLinecap="round" fill="none" />)}
      {[0, 180].map((a) => <G key={`t${a}`} transform={`rotate(${a})`}><SvgT x={0} y={a ? -15.4 : -13.6} textAnchor="middle" fontFamily={F.x} fontSize={fs} fill={c.deep} opacity={0.8}>{m.face}</SvgT><SvgT x={0} y={-14.8} textAnchor="middle" fontFamily={F.x} fontSize={fs} fill={c.ink}>{m.face}</SvgT></G>)}
      <Circle r={12.5} cx={0} cy={0.8} fill={c.deep} /><Circle r={12} cx={0} cy={0} fill={`url(#h${id})`} /><Circle r={6.6} cx={0} cy={0} fill="#17181B" /><Circle r={6.6} cx={0} cy={0} fill="none" stroke="#6B717D" strokeWidth={1} />
    </Svg>
  );
}
/** Spins in like a coin and settles face on. */
export function SpinMedal({ m, size, wait = 0 }: { m: Medal; size: number; wait?: number }) {
  const still = useReducedMotion(), k = useSharedValue(still ? 1 : 0);
  useEffect(() => { if (still) return; k.value = 0; const h = setTimeout(() => { k.value = withTiming(1, { duration: 1500, easing: Easing.out(Easing.cubic) }); }, wait); return () => clearTimeout(h); }, [m.id, still, wait, k]);
  const st = useAnimatedStyle(() => ({ transform: [{ perspective: 900 }, { rotateY: `${(1 - k.value) * -900}deg` }, { scale: 0.7 + 0.3 * k.value }] }));
  return <View style={{ alignItems: 'center' }}><Animated.View style={st}><PlateMedal m={m} size={size} /></Animated.View></View>;
}
