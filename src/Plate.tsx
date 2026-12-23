import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming, ZoomIn, ZoomOut } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { FOOD_ART, iconFor, type FoodIcon } from './data/foodart';
import type { Food } from './food';
import { PLATE } from './theme';
import { Tap } from './ui';

export const MACRO = { p: PLATE.red, c: PLATE.yellow, f: '#2E6BFF' };
export const FoodPic = ({ name, size }: { name: string; size: number }) => <Pic icon={iconFor(name)} size={size} />;
export function Pic({ icon, size }: { icon: FoodIcon; size: number }) {
  return <Svg width={size} height={size} viewBox="0 0 48 48">{FOOD_ART[icon].map(([d, c], i) => (d.includes('z') ? <Path key={i} d={d} fill={c} /> : <Path key={i} d={d} stroke={c} strokeWidth={2} strokeLinecap="round" fill="none" />))}</Svg>;
}

/** Checked tablecloth behind the plate. */
export function Cloth({ w, h, dark }: { w: number; h: number; dark: string }) {
  const s = 26;
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
      <G fill={dark} opacity={0.42}>{Array.from({ length: Math.ceil(w / s / 2) }, (_, i) => <Rect key={i} x={i * s * 2} y={0} width={s} height={h} />)}{Array.from({ length: Math.ceil(h / s / 2) }, (_, i) => <Rect key={`h${i}`} x={0} y={i * s * 2} width={w} height={s} />)}</G>
    </Svg>
  );
}

/** Spreads the food out so nothing overlaps much, biggest in the middle. */
function arrange(items: Food[], R: number) {
  const n = items.length, most = Math.max(...items.map((x) => x.kcal), 1);
  const scale = Math.min(1, 1.55 / Math.sqrt(n)) * R;
  const at = items.map((x, i) => { const r = scale * (0.3 + 0.3 * Math.sqrt(x.kcal / most)) * (n === 1 ? 0.95 : 1), a = i * 2.4, d = n === 1 ? 0 : R * 0.6 * Math.sqrt((i + 0.6) / n); return { x: Math.cos(a) * d, y: Math.sin(a) * d, r }; });
  for (let k = 0; k < 140; k++) for (let i = 0; i < n; i++) {
    const a = at[i];
    for (let j = i + 1; j < n; j++) { const b = at[j], dx = b.x - a.x || 0.1, dy = b.y - a.y || 0.1, d = Math.hypot(dx, dy), gap = (a.r + b.r) * 0.88 - d; if (gap > 0) { const m = gap / d / 2; a.x -= dx * m; a.y -= dy * m; b.x += dx * m; b.y += dy * m; } }
    const d = Math.hypot(a.x, a.y), lim = R - a.r * 0.86; if (d > lim) { a.x *= lim / d; a.y *= lim / d; } else { a.x *= 0.994; a.y *= 0.994; }
  }
  return at;
}
const ACircle = Animated.createAnimatedComponent(Circle);
function Arc({ r, from, to, color, w }: { r: number; from: number; to: number; color: string; w: number }) {
  const len = 2 * Math.PI * r, k = useSharedValue(0);
  useEffect(() => { k.value = withTiming(Math.max(0, to - from), { duration: 600, easing: Easing.out(Easing.cubic) }); }, [from, to, k]);
  const p = useAnimatedProps(() => ({ strokeDasharray: [Math.max(0.01, k.value * len - 3), len] }));
  return to > from ? <ACircle animatedProps={p} cx={0} cy={0} r={r} fill="none" stroke={color} strokeWidth={w} strokeDasharray={[0.01, len]} transform={`rotate(${from * 360 - 90})`} /> : null;
}
/** The day on a dinner plate. The rim fills with calories, coloured by where they came from; the food sits in the middle. */
export function DinnerPlate({ size, items, goal, onPick }: { size: number; items: Food[]; goal: number; onPick?: (x: Food) => void }) {
  const R = size / 2, rim = R * 0.86, well = R * 0.7;
  const at = useMemo(() => arrange(items, well * 0.97), [items, well]);
  const sum = items.reduce((a, x) => ({ p: a.p + x.p * 4, c: a.c + (x.c ?? 0) * 4, f: a.f + (x.f ?? 0) * 9, k: a.k + x.kcal }), { p: 0, c: 0, f: 0, k: 0 });
  const all = sum.p + sum.c + sum.f, share = goal ? Math.min(1, sum.k / goal) : 0, a = all ? (sum.p / all) * share : 0, b = all ? a + (sum.c / all) * share : share;
  const fork = `M${-R - 21} ${-R * 0.5}v${R * 0.3}c0 9 14 9 14 0v${-R * 0.3}M${-R - 14} ${-R * 0.5}v${R * 0.98}`, knife = `M${R + 13} ${-R * 0.5}c9 6 10 30 9 ${R * 0.5}h-9zM${R + 14} ${-R * 0.5}v${R * 0.98}`;
  return (
    <View style={{ width: size + 64, height: size, alignSelf: 'center' }}>
      <Svg width={size + 64} height={size} viewBox={`${-R - 32} ${-R} ${size + 64} ${size}`} style={StyleSheet.absoluteFill}>
        <Path d={fork} stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" fill="none" /><Path d={knife} stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="#FFFFFF" />
        <Circle cx={0} cy={5} r={R - 5} fill="#000000" opacity={0.18} /><Circle cx={0} cy={0} r={R - 5} fill="#FFFFFF" />
        <Circle cx={0} cy={0} r={rim} fill="none" stroke="#E9EBF0" strokeWidth={R * 0.13} />
        <Arc r={rim} from={0} to={a} color={MACRO.p} w={R * 0.13} /><Arc r={rim} from={a} to={b} color={MACRO.c} w={R * 0.13} /><Arc r={rim} from={b} to={share} color={MACRO.f} w={R * 0.13} />
        <Circle cx={0} cy={0} r={well + 2} fill="#F6F7F9" stroke="#E3E6EB" strokeWidth={1.5} />
      </Svg>
      {items.map((x, i) => { const q = at[i], s = q.r * 2; return (
        <Animated.View key={x.id} entering={ZoomIn.springify().damping(12).stiffness(190)} exiting={ZoomOut.duration(160)} style={{ position: 'absolute', left: R + 32 + q.x - q.r, top: R + q.y - q.r, width: s, height: s }}>
          <Tap label={`${x.name}, ${x.kcal} calories`} onPress={() => onPick?.(x)} style={{ minHeight: 0, width: s, height: s }}><FoodPic name={x.name} size={s} /></Tap>
        </Animated.View>); })}
    </View>
  );
}
/** One day in the week strip. */
export function MiniPlate({ size, share, ink, track, fill }: { size: number; share: number; ink: string; track: string; fill: string }) {
  const r = size / 2 - 4, len = 2 * Math.PI * r;
  return <Svg width={size} height={size} viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`}><Circle r={r} cx={0} cy={0} fill={fill} stroke={track} strokeWidth={5} />{share > 0 && <Circle r={r} cx={0} cy={0} fill="none" stroke={ink} strokeWidth={5} strokeLinecap="round" strokeDasharray={[Math.min(1, share) * len, len]} transform="rotate(-90)" />}</Svg>;
}
