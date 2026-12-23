/** A small jointed figure. Poses are written by hand; the frames in between are worked out here. */
export type P = [number, number];
/** a: angles of upper and lower part (0 right, 90 down). to: where the hand or foot goes, b: which way the joint bends (0 keeps it straight). k: fixes the middle joint too. */
export interface Limb { a?: [number, number]; to?: P; b?: -1 | 0 | 1; k?: P; f?: number }
export interface Pose { hip: P; sp?: [number, number]; nk?: P; bow?: number; hd: number; aN: Limb; aF: Limb; lN: Limb; lF: Limb }
export interface Move {
  id: string; name: string; dose: string; sec: number; cue: string;
  view?: 'side' | 'front' | 'top';
  /** Seconds for one full loop, and the poses at points along it (0 to 1). */
  loop: number; keys: [number, Pose][]; linear?: boolean;
  props?: ('ground' | 'wall' | 'rail' | 'mat')[];
  /** A chair or bed edge: x, top, width, height. */
  box?: [number, number, number, number];
  /** Something in the hands, or a loaded bag on the back. */
  hold?: 'bag' | 'bell' | 'back' | 'towel';
}
const L = { spine: 25, head: 19, arm: 26, fore: 26, thigh: 40, shin: 38, foot: 12 };
const rad = Math.PI / 180;
const at = (o: P, deg: number, len: number): P => [o[0] + Math.cos(deg * rad) * len, o[1] + Math.sin(deg * rad) * len];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixP = (a: P, b: P, t: number): P => [mix(a[0], b[0], t), mix(a[1], b[1], t)];

function bend(root: P, l: Limb, l1: number, l2: number): [P, P] {
  if (l.a) { const k = at(root, l.a[0], l1); return [k, at(k, l.a[1], l2)]; }
  const to = l.to!;
  if (l.k) return [l.k, to];
  if (!l.b) return [mixP(root, to, l1 / (l1 + l2)), to];
  const dx = to[0] - root[0], dy = to[1] - root[1], d = Math.max(1, Math.hypot(dx, dy)), r = Math.min(d, l1 + l2 - 0.2);
  const u: P = [dx / d, dy / d], along = (l1 * l1 - l2 * l2 + r * r) / (2 * r), out = Math.sqrt(Math.max(0, l1 * l1 - along * along)) * l.b;
  return [[root[0] + u[0] * along + u[1] * out, root[1] + u[1] * along - u[0] * out], [root[0] + u[0] * r, root[1] + u[1] * r]];
}
function mixLimb(a: Limb, b: Limb, t: number): Limb {
  return {
    a: a.a && b.a ? [mix(a.a[0], b.a[0], t), mix(a.a[1], b.a[1], t)] : undefined, to: a.to && b.to ? mixP(a.to, b.to, t) : undefined,
    k: a.k && b.k ? mixP(a.k, b.k, t) : undefined, b: a.b, f: a.f !== undefined && b.f !== undefined ? mix(a.f, b.f, t) : a.f,
  };
}
function mixPose(a: Pose, b: Pose, t: number): Pose {
  return {
    hip: mixP(a.hip, b.hip, t), sp: a.sp && b.sp ? [mix(a.sp[0], b.sp[0], t), mix(a.sp[1], b.sp[1], t)] : undefined, nk: a.nk && b.nk ? mixP(a.nk, b.nk, t) : undefined,
    bow: mix(a.bow ?? 0, b.bow ?? 0, t), hd: mix(a.hd, b.hd, t), aN: mixLimb(a.aN, b.aN, t), aF: mixLimb(a.aF, b.aF, t), lN: mixLimb(a.lN, b.lN, t), lF: mixLimb(a.lF, b.lF, t),
  };
}
/** Points per frame: hip, mid, neck, head, then near arm, far arm (3 each), near leg, far leg (4 each). */
export const POINTS = 18;
export function solve(p: Pose, view: Move['view'] = 'side'): number[] {
  const mid = p.nk ? ([(p.hip[0] + p.nk[0]) / 2, (p.hip[1] + p.nk[1]) / 2 + (p.bow ?? 0)] as P) : at(p.hip, p.sp![0], L.spine);
  const neck = p.nk ?? at(mid, p.sp![1], L.spine);
  const wide = view !== 'side', sh = wide ? 12 : 0, hp = wide ? 8 : 0;
  const out: P[] = [p.hip, mid, neck, at(neck, p.hd, L.head)];
  for (const [q, side] of [[p.aN, 1], [p.aF, -1]] as const) { const r: P = [neck[0] + sh * side, neck[1] + (wide ? 3 : 2)]; out.push(r, ...bend(r, q, L.arm, L.fore)); }
  for (const [q, side] of [[p.lN, 1], [p.lF, -1]] as const) { const r: P = [p.hip[0] + hp * side, p.hip[1]]; const [k, a] = bend(r, q, L.thigh, L.shin); out.push(r, k, a, at(a, q.f ?? (view === 'side' ? 0 : side > 0 ? 25 : 155), view === 'side' ? L.foot : 9)); }
  return out.flat();
}
const ease = (t: number) => 0.5 - Math.cos(Math.PI * t) / 2;
/** The whole loop as evenly spaced frames, last one equal to the first. */
export function frames(m: Move, n = 60): number[][] {
  const ks = m.keys;
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n; let j = ks.findIndex(([q]) => q > t); if (j < 0) j = ks.length - 1;
    const [t0, a] = ks[Math.max(0, j - 1)], [t1, b] = ks[j];
    const u = Math.max(0, Math.min(1, (t - t0) / (t1 - t0 || 1)));
    return solve(mixPose(a, b, m.linear ? u : ease(u)), m.view);
  });
}
