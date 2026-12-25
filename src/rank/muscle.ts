import { BY_ID, type Muscle } from '../data/exercises';
import { oneRepMax, setsPerMuscle, type Session, type SetLog } from '../engine';
import { ranked, scoreSet, stepOf, weightAt, type Who } from './rank';

/** Smaller lifts that say something about one muscle: one-rep max of an average man of 180 lb and woman of 140 lb, published by Strength Level. They never count for your overall rank. */
export const SMALL: Record<string, [number, number]> = {
  curl: [46, 27], hammer: [50, 27], 'db-preacher': [45, 26], 'bb-curl': [99, 54], 'ez-curl': [99, 54], preacher: [96, 55],
  pushdown: [119, 66], 'bar-pushdown': [119, 66], skullcrusher: [92, 46], 'one-arm-overhead': [45, 26], 'close-bench': [206, 111],
  lateral: [35, 20], 'cable-lateral': [34, 24], 'front-raise': [39, 23],
  'leg-ext': [219, 135], 'seated-curl': [176, 108], 'lying-curl': [140, 83], 'bb-thrust': [309, 225],
};
/** Muscles with fair numbers to compare against. The others show progress only. */
export const RATED: Muscle[] = ['chest', 'upper-back', 'deltoids', 'biceps', 'triceps', 'quadriceps', 'hamstring', 'gluteal'];
export const OTHERS: Muscle[] = ['calves', 'abs', 'trapezius', 'forearm', 'obliques', 'adductors', 'lower-back'];
const DAY = 86400000, LATELY = 120 * DAY;
export function muscleScore(ex: string, q: SetLog, who: Who, t: number): number {
  const lb = weightAt(who, t), s = SMALL[ex]; if (!s) return ranked(ex) ? scoreSet(ex, q, who.sex, lb) : 0;
  if (!(q.w > 0) || !(q.r > 0)) return 0;
  const w = Math.max(95, Math.min(330, lb)), norm = who.sex === 'f' ? s[1] * (w / 140) ** 0.67 : s[0] * (w / 180) ** 0.67, v = oneRepMax({ ...q, r: Math.min(12, q.r), left: q.r >= 12 ? 0 : q.left }) / norm;
  return v > 2.4 ? 0 : v;
}
export interface MuscleLift { ex: string; score: number; w: number; r: number; t: number }
export interface MuscleRank {
  m: Muscle; /** 0 to 39, or null when there is nothing to compare. */ step: number | null; score: number;
  /** The lifts behind it, best first. */ lifts: MuscleLift[];
  /** Nothing for it in the last four months, so this is from before. */ old: boolean;
  /** Strength over the last half year, in percent against where it started. */ trend: { t: number; v: number }[];
  /** Change over the last twelve weeks, or null without enough to go on. */ change: number | null;
  /** Hard sets a week, over the last four weeks. */ sets: number;
}
const SPAN = 14 * DAY, STEPS = 13;
/** Follows every lift for a muscle against itself, so trying a new exercise is never counted as getting weaker. */
function trendOf(sessions: Session[], m: Muscle, now: number): MuscleRank['trend'] {
  const from = now - SPAN * STEPS, when: number[] = [], slots: Map<string, number>[] = Array.from({ length: STEPS }, () => new Map());
  for (const s of sessions) { if (s.start < from || s.start > now) continue; const n = Math.min(STEPS - 1, Math.floor((s.start - from) / SPAN)), at = slots[n];
    for (const i of s.items) { const x = BY_ID[i.ex]; if (!x?.main.includes(m)) continue; for (const q of i.sets) { const v = x.kind === 'weight' ? (q.w > 0 ? oneRepMax({ ...q, r: Math.min(12, q.r) }) : 0) : 1 + q.r / (x.kind === 'time' ? 60 : 30); if (v > 0) when[n] = Math.max(when[n] ?? 0, s.start); if (v > (at.get(i.ex) ?? 0)) at.set(i.ex, v); } } }
  const last = new Map<string, number>(), out: MuscleRank['trend'] = []; let level = 1;
  slots.forEach((slot, k) => { if (!slot.size) return; const up = [...slot].flatMap(([ex, v]) => { const o = last.get(ex); return o ? [Math.max(0.7, Math.min(1.4, v / o))] : []; }); if (up.length) level *= up.reduce((a, q) => a + q, 0) / up.length; slot.forEach((v, ex) => last.set(ex, v)); if (up.length || !out.length) out.push({ t: when[k], v: Math.round((level - 1) * 1000) / 10 }); });
  return out;
}
export function muscleRanks(sessions: Session[], who: Who, now = Date.now()): MuscleRank[] {
  const best = new Map<string, MuscleLift>(), late = new Map<string, MuscleLift>();
  for (const s of sessions) for (const i of s.items) for (const q of i.sets) { const v = muscleScore(i.ex, q, who, s.start); if (!v) continue; const row = { ex: i.ex, score: v, w: q.w, r: q.r, t: s.start }; if (v > (best.get(i.ex)?.score ?? 0)) best.set(i.ex, row); if (now - s.start < LATELY && v > (late.get(i.ex)?.score ?? 0)) late.set(i.ex, row); }
  const month = setsPerMuscle(sessions.filter((s) => s.start > now - 28 * DAY && s.start <= now).flatMap((s) => s.items.map((i) => ({ ex: i.ex, n: i.sets.length }))));
  const of = (m: Muscle, from: Map<string, MuscleLift>) => [...from.values()].filter((l) => BY_ID[l.ex].main.includes(m)).sort((a, b) => b.score - a.score);
  return [...RATED, ...OTHERS].map((m) => {
    const now0 = RATED.includes(m) ? of(m, late) : [], old = !now0.length, lifts = old && RATED.includes(m) ? of(m, best) : now0;
    // Two lifts beat one: a single machine with a light stack should not decide it.
    const score = lifts.length > 1 ? lifts[0].score * 0.6 + lifts[1].score * 0.4 : lifts[0]?.score ?? 0, trend = trendOf(sessions, m, now), then = trend.filter((p) => p.t <= now - 70 * DAY).pop() ?? trend[0], end = trend[trend.length - 1];
    return { m, step: lifts.length ? stepOf(score) : null, score, lifts: lifts.slice(0, 5), old: old && lifts.length > 0, trend, change: trend.length > 1 && end.t - then.t > 20 * DAY ? Math.round(((100 + end.v) / (100 + then.v) - 1) * 100) : null, sets: Math.round(((month[m] ?? 0) / 4) * 2) / 2 };
  });
}
/** The strongest muscle, and the one furthest behind the rest. Null when they are close together. */
export function balance(list: MuscleRank[]): { top: Muscle; low: Muscle | null } | null {
  const got = list.filter((q) => q.step !== null && !q.old).sort((a, b) => b.score - a.score); if (got.length < 3) return null;
  const low = got[got.length - 1], mean = got.slice(0, -1).reduce((a, q) => a + q.score, 0) / (got.length - 1);
  return { top: got[0].m, low: low.score < mean * 0.85 ? low.m : null };
}
