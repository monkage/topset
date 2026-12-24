import React, { useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useSeen } from '../crew/Crew';
import { rankName, tierOf } from '../rank/rank';
import { AURA, BADGE, FORM } from './pictures';

/** One bright colour per form, the lighter one for its rays, the text that reads on it, and a deeper one for buttons. */
export const LOOK = [
  { bg: '#FF9A2E', ray: '#FFB04F', ink: '#14151A', bar: '#14151A' }, { bg: '#22BDFB', ray: '#4FD0FF', ink: '#14151A', bar: '#14151A' }, { bg: '#FFD21F', ray: '#FFE165', ink: '#14151A', bar: '#2A6BFF' }, { bg: '#8FE02A', ray: '#ABF04F', ink: '#14151A', bar: '#5B45DB' },
  { bg: '#14CFE8', ray: '#4DE2F5', ink: '#14151A', bar: '#BE1410' }, { bg: '#FF3F86', ray: '#FF6BA2', ink: '#14151A', bar: '#14151A' }, { bg: '#2D63FF', ray: '#5685FF', ink: '#FFFFFF', bar: '#FFC814' }, { bg: '#7B22FF', ray: '#9A4DFF', ink: '#FFFFFF', bar: '#FFD83A' },
];
export const lookOf = (step: number | null) => LOOK[step === null ? 0 : tierOf(step)];
/** What each of the forty steps adds. */
export const ADDS = [
  'Got off the couch', 'Water, not popcorn', 'Real shoes', 'Headband and first aura', 'Wide awake', 'Shows up', 'Wristbands', 'Tiny dumbbells', 'A biceps, finally', 'Two biceps',
  'One plate a side', 'Second plate', 'Gloves and chalk', 'Third plate, first aura', 'Fourth plate', 'Backwards cap', 'Shaker bottle', 'Gold chain', 'First aura', 'Never leaves',
  'Lifting belt', 'Wrist wraps', 'Iron chains', 'Steam and veins', 'Cracks the floor', 'Shades', 'Diamond chain', 'Mirror selfie', 'Glow up', 'The crown',
  'Fresh marble', 'Laurel wreath', 'Gold sash', 'Cracks fill with gold', 'Gold discus', 'The statue wakes up', 'The cape', 'Sky armour', 'Holds lightning', 'The storm itself',
];
const full = { width: '100%', height: '100%' } as const;
/** A rank's badge, for lists. */
export function Badge({ step, size, dim }: { step: number; size: number; dim?: boolean }) {
  return <Image source={BADGE[step]} style={{ width: size, height: size, opacity: dim ? 0.35 : 1 }} fadeDuration={0} accessibilityLabel={rankName(step)} />;
}
const RAYS = Array.from({ length: 12 }, (_, i) => { const a = (i * 30 * Math.PI) / 180, b = ((i * 30 + 15) * Math.PI) / 180, f = (n: number) => (50 + n * 90).toFixed(1); return `M50 50L${f(Math.cos(a))} ${f(Math.sin(a))}L${f(Math.cos(b))} ${f(Math.sin(b))}z`; }).join('');
/** The rays behind a form. Fills whatever it is put in. */
export const Rays = ({ step, at = 0.5 }: { step: number | null; at?: number }) => <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}><Svg style={{ position: 'absolute', left: '-50%', width: '200%', height: 900, top: `${at * 100}%`, marginTop: -450 }} viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice"><Path d={RAYS} fill={lookOf(step).ray} /></Svg></View>;
/** Bumper in the form that goes with a rank. Breathes, and his aura burns. */
export function Form({ step, size, still }: { step: number; size: number; still?: boolean }) {
  const calm = useReducedMotion(), seen = useSeen(), run = seen && !calm && !still, k = useSharedValue(0), hop = tierOf(step) < 4;
  useEffect(() => { if (!run) { cancelAnimation(k); return; } k.value = 0; k.value = withRepeat(withTiming(1, { duration: 6000, easing: Easing.linear }), -1); return () => cancelAnimation(k); }, [run, k]);
  const body = useAnimatedStyle(() => { const s = (1 - Math.cos(k.value * Math.PI * 2 * (hop ? 4 : 2))) / 2; return { transform: [{ translateY: hop ? -s * size * 0.016 : 0 }, { scaleX: 1 + (hop ? 0 : 0.01 * s) }, { scaleY: 1 + (hop ? 0.01 : 0.02) * s }] }; });
  const fire = useAnimatedStyle(() => { const s = Math.sin(k.value * Math.PI * 2 * 9), q = Math.sin(k.value * Math.PI * 2 * 5); return { transform: [{ scaleX: 1 + 0.018 * q }, { scaleY: 1.02 + 0.035 * s }, { skewX: `${q}deg` }] }; });
  return (
    <View style={{ width: size, height: size * (420 / 380) }} accessible accessibilityLabel={`${rankName(step)}: ${ADDS[step]}`}>
      {!!AURA[step] && <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: 'bottom' }, fire]}><Image source={AURA[step]} style={full} fadeDuration={0} /></Animated.View>}
      <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: 'bottom' }, body]}><Image source={FORM[step]} style={full} fadeDuration={0} /></Animated.View>
    </View>
  );
}
