import React, { useEffect } from 'react';
import Animated, { cancelAnimation, Easing, useAnimatedProps, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { MOVE } from './data/moves';
import { frames, POINTS } from './figure';

const APath = Animated.createAnimatedComponent(Path), ACircle = Animated.createAnimatedComponent(Circle);
const N = 60, cache = new Map<string, { f: number[]; box: [number, number, number] }>();
/** All frames in one flat list, plus the square that holds the whole movement. */
function build(id: string) {
  const old = cache.get(id); if (old) return old;
  const m = MOVE[id], f = frames(m, N).flat();
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < f.length; i += 2) { x0 = Math.min(x0, f[i]); x1 = Math.max(x1, f[i]); y0 = Math.min(y0, f[i + 1]); y1 = Math.max(y1, f[i + 1]); }
  if (m.props?.includes('wall')) x0 = Math.min(x0, 38); if (m.props?.includes('rail')) x1 = Math.max(x1, 156);
  if (m.box) { x0 = Math.min(x0, m.box[0]); x1 = Math.max(x1, m.box[0] + m.box[2]); }
  const s = Math.max(x1 - x0, y1 - y0, 118) + 34, foot = y1 + 17;
  const out = { f, box: [(x0 + x1) / 2 - s / 2, m.view === 'top' ? (y0 + y1) / 2 - s / 2 : foot - s, s] as [number, number, number] };
  cache.set(id, out); return out;
}
function pt(f: number[], k: number, i: number, c: 0 | 1) { 'worklet'; const a = Math.min(N, Math.floor(k)), b = Math.min(N, a + 1), w = POINTS * 2; return f[a * w + i * 2 + c] + (f[b * w + i * 2 + c] - f[a * w + i * 2 + c]) * (k - a); }
function chain(f: number[], k: number, ids: number[]) { 'worklet'; let d = ''; for (let j = 0; j < ids.length; j++) d += `${j ? 'L' : 'M'}${pt(f, k, ids[j], 0).toFixed(1)} ${pt(f, k, ids[j], 1).toFixed(1)}`; return d; }
function shorts(f: number[], k: number, a: number, b: number) { 'worklet'; const x = pt(f, k, a, 0), y = pt(f, k, a, 1); return `M${x.toFixed(1)} ${y.toFixed(1)}L${(x + (pt(f, k, b, 0) - x) * 0.55).toFixed(1)} ${(y + (pt(f, k, b, 1) - y) * 0.55).toFixed(1)}`; }
function trunk(f: number[], k: number) { 'worklet'; const x = [0, 1, 2].map((i) => pt(f, k, i, 0)), y = [0, 1, 2].map((i) => pt(f, k, i, 1)); return `M${x[0].toFixed(1)} ${y[0].toFixed(1)}Q${(2 * x[1] - (x[0] + x[2]) / 2).toFixed(1)} ${(2 * y[1] - (y[0] + y[2]) / 2).toFixed(1)} ${x[2].toFixed(1)} ${y[2].toFixed(1)}`; }

function load(f: number[], k: number, w: 'bag' | 'bell' | 'back' | 'towel') { 'worklet'; if (w === 'towel') return `M${pt(f, k, 6, 0).toFixed(1)} ${pt(f, k, 6, 1).toFixed(1)}L${pt(f, k, 13, 0).toFixed(1)} ${pt(f, k, 13, 1).toFixed(1)}`; if (w === 'back') { const x = pt(f, k, 1, 0) * 0.35 + pt(f, k, 2, 0) * 0.65, y = pt(f, k, 1, 1) * 0.35 + pt(f, k, 2, 1) * 0.65, dx = pt(f, k, 2, 0) - pt(f, k, 0, 0), dy = pt(f, k, 2, 1) - pt(f, k, 0, 1), l = Math.max(1, Math.hypot(dx, dy)), nx = (dy / l) * 17, ny = (-dx / l) * 17; return `M${(x + nx - (dx / l) * 11).toFixed(1)} ${(y + ny - (dy / l) * 11).toFixed(1)}L${(x + nx + (dx / l) * 9).toFixed(1)} ${(y + ny + (dy / l) * 9).toFixed(1)}`; } const x = pt(f, k, 6, 0), y = pt(f, k, 6, 1); return w === 'bell' ? `M${(x - 9).toFixed(1)} ${y.toFixed(1)}L${(x + 9).toFixed(1)} ${y.toFixed(1)}` : `M${(x + 2).toFixed(1)} ${(y + 12).toFixed(1)}L${(x + 2).toFixed(1)} ${(y + 20).toFixed(1)}`; }
type Kind = { t: 'load'; w: 'bag' | 'bell' | 'back' | 'towel' } | { t: 'chain'; ids: number[] } | { t: 'shorts'; ids: [number, number] } | { t: 'trunk' };
function draw(f: number[], k: number, q: Kind) { 'worklet'; return q.t === 'load' ? load(f, k, q.w) : q.t === 'chain' ? chain(f, k, q.ids) : q.t === 'shorts' ? shorts(f, k, q.ids[0], q.ids[1]) : trunk(f, k); }
function Part({ f, k, q, w, c }: { f: number[]; k: SharedValue<number>; q: Kind; w: number; c: string }) {
  const p = useAnimatedProps(() => ({ d: draw(f, k.value, q) }));
  return <APath animatedProps={p} d={draw(f, 0, q)} stroke={c} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
}
const FAR_ARM: Kind = { t: 'chain', ids: [7, 8, 9] }, FAR_LEG: Kind = { t: 'chain', ids: [14, 15, 16, 17] }, NEAR_LEG: Kind = { t: 'chain', ids: [10, 11, 12, 13] }, NEAR_ARM: Kind = { t: 'chain', ids: [4, 5, 6] }, TRUNK: Kind = { t: 'trunk' }, FAR_SHORT: Kind = { t: 'shorts', ids: [14, 15] }, NEAR_SHORT: Kind = { t: 'shorts', ids: [10, 11] };

type FigureProps = { id: string; size: number; ink: string; bg: string; soft: string; play: boolean };
/** The app's own figure doing a stretch or warm-up. Small still pictures skip the animation work entirely. */
export const MoveFigure = React.memo((p: FigureProps) => (p.play ? <Moving {...p} /> : <Still {...p} />));
const restOf = (id: string) => { const m = MOVE[id]; return m.keys.length > 2 ? m.keys[Math.floor(m.keys.length / 2)][0] * N : m.linear ? N * 0.38 : 0; };
function Still({ id, size, ink, bg, soft }: FigureProps) {
  const { f, box } = build(id), k = restOf(id), lw = Math.max(3.6, (box[2] / size) * 4.2);
  const line = (q: Kind, w: number, c: string) => <Path d={draw(f, k, q)} stroke={c} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
  return <Stage id={id} size={size} soft={soft} limb={(q, w) => <>{line(q, w + lw / 2, ink)}{line(q, w - lw / 2, bg)}</>} solid={(q, w) => line(q, w, ink)} head={<Circle cx={pt(f, k, 3, 0)} cy={pt(f, k, 3, 1)} r={11} stroke={ink} strokeWidth={lw / 2} fill={bg} />} />;
}
function Moving({ id, size, ink, bg, soft }: FigureProps) {
  const m = MOVE[id], still = useReducedMotion(), { f, box } = build(id), rest = restOf(id), k = useSharedValue(still ? rest : 0);
  useEffect(() => { if (still) return; k.value = 0; k.value = withRepeat(withTiming(N, { duration: m.loop * 1000, easing: Easing.linear }), -1); return () => cancelAnimation(k); }, [still, m, k]);
  const head = useAnimatedProps(() => ({ cx: pt(f, k.value, 3, 0), cy: pt(f, k.value, 3, 1) })), lw = Math.max(3.6, (box[2] / size) * 4.2);
  return <Stage id={id} size={size} soft={soft} limb={(q, w) => <><Part f={f} k={k} q={q} w={w + lw / 2} c={ink} /><Part f={f} k={k} q={q} w={w - lw / 2} c={bg} /></>} solid={(q, w) => <Part f={f} k={k} q={q} w={w} c={ink} />} head={<ACircle animatedProps={head} cx={f[6]} cy={f[7]} r={11} stroke={ink} strokeWidth={lw / 2} fill={bg} />} />;
}
/** Floor, wall and furniture, with the body drawn back to front. */
function Stage({ id, size, soft, limb, solid, head }: { id: string; size: number; soft: string; limb: (q: Kind, w: number) => React.ReactNode; solid: (q: Kind, w: number) => React.ReactNode; head: React.ReactNode }) {
  const m = MOVE[id], { box } = build(id);
  const [x, , s] = box, has = (p: string) => m.props?.includes(p as never);
  return (
    <Svg width={size} height={size} viewBox={box[0] + ' ' + box[1] + ' ' + s + ' ' + s} accessibilityLabel={m.name}>
      <G stroke={soft} strokeLinecap="round" fill="none">
        {m.box && (m.box[3] > 100 ? <Path d={`M${m.box[0] + 6} ${m.box[1]}V172`} strokeWidth={12} strokeLinecap="butt" /> : <Path d={`M${m.box[0] + 3} ${m.box[1] + 3}H${m.box[0] + m.box[2] - 3}M${m.box[0] + 6} ${m.box[1] + 3}V172M${m.box[0] + m.box[2] - 6} ${m.box[1] + 3}V172`} strokeWidth={6} />)}
        {has('ground') && <Path d={`M${x + 8} 172H${x + s - 8}`} strokeWidth={3} />}
        {has('mat') && <Path d={`M${x + 8} 173.5H${x + s - 8}`} strokeWidth={6} />}
        {has('wall') && <Path d="M36 60V172" strokeWidth={4} />}
        {has('rail') && <Path d="M142 86V172M132 86H156" strokeWidth={4} />}
      </G>
      {limb(FAR_ARM, 9)}{limb(FAR_LEG, 11)}{solid(FAR_SHORT, 12)}
      {limb(TRUNK, 20)}
      {head}
      {limb(NEAR_LEG, 11)}{solid(NEAR_SHORT, 12)}{limb(NEAR_ARM, 9)}
      {m.hold && solid({ t: 'load', w: m.hold }, m.hold === 'towel' ? 4 : m.hold === 'bell' ? 13 : 19)}
    </Svg>
  );
}
