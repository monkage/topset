import React, { useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useSeen } from '../crew/Crew';
import { LOOKS } from './art';
import { PIC } from './pictures';
import { levelOf, rankName, tierOf } from './rank';

const full = { width: '100%', height: '100%' } as const;
/** A still badge, for lists. */
export function Chip({ step, size, dim }: { step: number; size: number; dim?: boolean }) {
  return <Image source={PIC.flat[step]} style={{ width: size, height: size, opacity: dim ? 0.32 : 1 }} fadeDuration={0} accessibilityLabel={rankName(step)} />;
}
/** Beams of light turning on their own. */
export function Beams({ step, size }: { step: number; size: number }) {
  const calm = useReducedMotion(), k = useSharedValue(0), st = useAnimatedStyle(() => ({ transform: [{ rotate: `${k.value * 360}deg` }] }));
  useEffect(() => { if (calm) return; k.value = withRepeat(withTiming(1, { duration: 46000, easing: Easing.linear }), -1); return () => cancelAnimation(k); }, [calm, k]);
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size }, st]}><Image source={PIC.rays[step]} style={full} fadeDuration={0} /></Animated.View>;
}
const SPOTS: [number, number, number][] = [[0.27, 0.24, 1], [0.76, 0.34, 0.8], [0.63, 0.15, 0.7], [0.2, 0.55, 0.6], [0.7, 0.72, 0.9], [0.36, 0.78, 0.6], [0.84, 0.55, 0.7], [0.45, 0.33, 0.55]];
function Glint({ i, size, k }: { i: number; size: number; k: SharedValue<number> }) {
  const [x, y, z] = SPOTS[i], w = size * 0.09 * z, st = useAnimatedStyle(() => { const p = (k.value * 3 + i * 0.37) % 1, v = p < 0.3 ? Math.sin((p / 0.3) * Math.PI) : 0; return { opacity: v, transform: [{ scale: 0.3 + 0.9 * v }, { rotate: `${p * 90}deg` }] }; });
  return <Animated.View style={[{ position: 'absolute', left: x * size - w / 2, top: y * size - w / 2 }, st]}><Svg width={w} height={w} viewBox="-10 -10 20 20"><Path d="M0 -10Q1.200 -1.200 10 0Q1.200 1.200 0 10Q-1.200 1.200 -10 0Q-1.200 -1.200 0 -10z" fill="#FFFFFF" /></Svg></Animated.View>;
}
function Ember({ i, size, k, c }: { i: number; size: number; k: SharedValue<number>; c: string }) {
  const st = useAnimatedStyle(() => { const p = (k.value * 4 + i * 0.173) % 1; return { opacity: p < 0.15 ? p / 0.15 : 1 - p, transform: [{ translateX: Math.sin(p * 7 + i) * size * 0.03 }, { translateY: -p * size * 0.42 }, { scale: 1 - p * 0.6 }] }; });
  return <Animated.View style={[{ position: 'absolute', left: size * (0.16 + ((i * 0.137) % 0.68)), top: size * 0.52, width: size * 0.022, height: size * 0.022, borderRadius: size, backgroundColor: c }, st]} />;
}
/** The whole thing alive: light turning behind, wings breathing, plates circling, glints and, for the top tiers, embers. */
export function RankBadge({ step, size, still, light }: { step: number; size: number; still?: boolean; /** Only the glints move. For pages that scroll. */ light?: boolean }) {
  const calm = useReducedMotion(), seen = useSeen(), run = seen && !calm && !still, k = useSharedValue(0), tier = tierOf(step), level = levelOf(step);
  useEffect(() => { if (!run) { cancelAnimation(k); return; } k.value = 0; k.value = withRepeat(withTiming(1, { duration: 12000, easing: Easing.linear }), -1); return () => cancelAnimation(k); }, [run, k]);
  const rays = useAnimatedStyle(() => ({ transform: [{ rotate: `${k.value * 45}deg` }, { scale: 1.08 }] })), orbit = useAnimatedStyle(() => ({ transform: [{ rotate: `${-k.value * 90}deg` }] }));
  const wings = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.022 * (1 - Math.cos(k.value * Math.PI * 8)) }] })), body = useAnimatedStyle(() => ({ transform: [{ translateY: Math.sin(k.value * Math.PI * 6) * size * 0.006 }] }));
  const glints = Math.min(SPOTS.length, (tier < 2 ? 0 : tier - 1) + level - 1), embers = tier === 7 ? 6 + level * 2 : tier === 6 && level > 2 ? level + 1 : 0;
  const layer = (src: number | undefined, st: object) => (src ? <Animated.View style={[StyleSheet.absoluteFill, st]}><Image source={src} style={full} fadeDuration={0} /></Animated.View> : null);
  return (
    <View style={{ width: size, height: size }} accessible accessibilityLabel={rankName(step)}>
      {light ? <Image source={PIC.flat[step]} style={full} fadeDuration={0} /> : <>{layer(PIC.rays[step], rays)}{layer(PIC.orbit[step], orbit)}{layer(PIC.wings[step], wings)}</>}
      {run && !light && Array.from({ length: embers }, (_, i) => <Ember key={i} i={i} size={size} k={k} c={[LOOKS[tier].glow, LOOKS[3].glow, '#FFFFFF'][i % 3]} />)}
      {!light && layer(PIC.body[step], body)}
      {run && Array.from({ length: light ? Math.min(3, glints) : glints }, (_, i) => <Glint key={i} i={i} size={size} k={k} />)}
    </View>
  );
}
