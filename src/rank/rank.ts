import { BY_ID, type Pattern } from '../data/exercises';
import { raw, unlift } from '../units';
import { oneRepMax, type Session, type SetLog } from '../engine';

/** Forty steps: eight tiers of five levels. */
export const TIERS = ['Couch Escapee', 'Noodle Arms', 'Newbie Gains', 'Gym Rat', 'Absolute Unit', 'Certified Chad', 'Final Boss', 'Titan'] as const;
export const LEVELS = [1, 2, 3, 4, 5] as const;
export const tierOf = (i: number) => Math.floor(i / 5), levelOf = (i: number) => (i % 5) + 1;
export const rankName = (i: number) => `${TIERS[tierOf(i)]} ${levelOf(i)}`;

// 1.00 is a solid intermediate lifter of the same size and sex, about two years in. 0.48 is a first month, 1.70 is elite.
const EDGE = [0.18, 0.38, 0.54, 0.72, 0.9, 1.08, 1.28, 1.5, 1.85];
/** The score each of the forty steps starts at. The first one is free. */
export const MARK: number[] = Array.from({ length: 40 }, (_, i) => (i ? EDGE[tierOf(i)] + ((EDGE[tierOf(i) + 1] - EDGE[tierOf(i)]) * (i % 5)) / 5 : 0));
export const stepOf = (score: number) => { let i = 0; while (i < 39 && score >= MARK[i + 1] - 1e-9) i++; return i; };

export type Area = 'push' | 'pull' | 'legs';
export const AREAS: { id: Area; name: string }[] = [{ id: 'push', name: 'Push' }, { id: 'pull', name: 'Pull' }, { id: 'legs', name: 'Legs' }];
const AREA: Partial<Record<Pattern, Area>> = { press: 'push', incline: 'push', overhead: 'push', row: 'pull', pulldown: 'pull', squat: 'legs', hinge: 'legs' };

/** One-rep max of an intermediate man of 180 lb, as the app writes it: per dumbbell, and plates only on plate machines.
 *  From the averages published by Strength Level. Machines differ from gym to gym, so those are the least exact. */
export const NORM: Record<string, number> = {
  'bb-bench': 217, 'smith-bench': 215, 'machine-press': 215, 'db-bench': 88, 'incline-db': 86, 'incline-machine': 195, 'floor-press': 85, 'bag-press': 175,
  'db-shoulder': 64, 'machine-shoulder': 165, arnold: 57, pulldown: 180, 'underhand-pulldown': 182, 'close-pulldown': 182, 'cable-row': 185, 'db-row': 97, 'bag-row': 150,
  'back-squat': 287, 'smith-squat': 280, 'leg-press': 430, 'hack-squat': 290, 'goblet-squat': 100, 'db-squat': 78, lunge: 64, 'db-rdl': 92, 'bb-rdl': 270, 'bag-goodmorning': 150,
  deadlift: 336, 'bb-ohp': 140, 'bb-row': 190, 'tbar-row': 180, 'machine-row': 190, 'incline-bb': 188,
  'front-squat': 231, 'trap-deadlift': 366, 'bb-lunge': 178, 'decline-bb': 232, 'decline-db': 82,
};
/** Moves with no weight on them: reps an intermediate lifter gets, how much each rep is worth, and the best score they can give. */
const REPS: Record<string, { man: number; woman: number; top: number }> = {
  'pull-up': { man: 14, woman: 6, top: 1.85 }, 'chin-up': { man: 14, woman: 7, top: 1.85 }, 'push-up': { man: 41, woman: 19, top: 0.89 }, 'decline-pushup': { man: 32, woman: 14, top: 0.89 }, 'incline-pushup': { man: 55, woman: 30, top: 0.71 }, 'pike-pushup': { man: 22, woman: 10, top: 0.89 },
  dips: { man: 20, woman: 9, top: 1.5 }, 'air-squat': { man: 75, woman: 60, top: 0.53 }, 'reverse-lunge': { man: 40, woman: 34, top: 0.71 }, 'split-squat': { man: 26, woman: 21, top: 0.71 },
};
export const ranked = (ex: string) => !!BY_ID[ex] && (!!NORM[ex] || !!REPS[ex]) && !!AREA[BY_ID[ex].pattern];
export const areaOf = (ex: string): Area | undefined => (ranked(ex) ? AREA[BY_ID[ex].pattern] : undefined);

export interface Who { sex: 'm' | 'f' | null; body: { t: number; lb: number }[] }
const WOMAN: Record<Area, number> = { push: 0.51, pull: 0.57, legs: 0.58 };
/** What an intermediate lifter of this size would do for one rep. Bigger people are stronger, but not in step with their weight. */
export function normFor(ex: string, sex: Who['sex'], lb: number): number {
  const a = areaOf(ex)!, w = Math.max(95, Math.min(330, lb));
  const m = NORM[ex] * (w / 180) ** 0.67, f = NORM[ex] * WOMAN[a] * (w / 140) ** 0.67;
  // Without knowing, it stays on the careful side. A rank that goes up later beats one that was too good to be true.
  return sex === 'f' ? f : m;
}
const HALF_YEAR = 182 * 86400000;
/** The heaviest you were in the half year before, so losing weight never lifts a rank. */
export function weightAt(who: Who, t: number): number {
  let top = 0; for (const b of who.body) if (b.lb > 60 && b.lb > top && b.t <= t + 86400000 && b.t > t - HALF_YEAR) top = b.lb;
  if (top) return top;
  const known = who.body.filter((b) => b.lb > 60);
  const past = known.filter((b) => b.t <= t); if (past.length) return past.reduce((a, b) => (b.t > a.t ? b : a)).lb;
  return known.length ? known.reduce((a, b) => (b.t < a.t ? b : a)).lb : who.sex === 'f' ? 145 : 175;
}
const GLITCH = 2.4;
/** How good one set is. More than 12 reps counts as 12, so nobody has to test a single, or grind out thirty. */
export function scoreSet(ex: string, q: SetLog, sex: Who['sex'], lb: number): number {
  const b = REPS[ex];
  if (b && !(q.w > 0)) { const n = sex === 'f' ? b.woman : b.man; return q.r > 0 ? Math.min(b.top, (1 + q.r / 30) / (1 + n / 30)) * Math.min(1, 0.35 + (q.r / n) * 0.9) : 0; }
  if (!(q.w > 0) || !NORM[ex] || !(q.r > 0)) return 0;
  const v = share(ex, q, sex, lb);
  return v > GLITCH ? 0 : v;
}
const share = (ex: string, q: SetLog, sex: Who['sex'], lb: number) => oneRepMax({ ...q, r: Math.min(12, q.r), left: q.r >= 12 ? 0 : q.left }) / normFor(ex, sex, lb);
/** More than anybody of that size lifts, so it is a typing mistake or the wrong unit. */
export const tooMuch = (ex: string, q: SetLog, who: Who, t: number) => q.w > 0 && q.r > 0 && !!NORM[ex] && ranked(ex) && share(ex, q, who.sex, weightAt(who, t)) > GLITCH;

export interface LiftRank { ex: string; score: number; step: number; w: number; r: number; t: number }
export interface RankUp { t: number; id: string; from: number; to: number; /** The very first rank. */ first?: boolean }
export interface Rank {
  /** 0 to 39, or null until there is enough to go on. */
  step: number | null; score: number;
  /** The mark for the next tier has been hit once. One more workout like it and the tier is yours. */
  proving: boolean;
  /** How far to the next step, 0 to 1. */
  share: number;
  areas: Record<Area, LiftRank | null>; lifts: LiftRank[]; ups: RankUp[];
  /** What is still needed for a first rank. */
  need: { areas: Area[] };
}
/** The best a first rank can be. The top three tiers have to be climbed to. */
export const FIRST_TOP = 24;
/** For the first few workouts the rank can jump freely, because it is still finding out how strong you are. */
const SETTLE = 3;
/** What each part of the body with nothing logged takes off. */
const GAP = 0.9;
const mix = (got: LiftRank[]) => (got.reduce((a, q) => a + q.score, 0) / got.length) * GAP ** (3 - got.length);
/** Walks the history from the start. The first workout with a real lift gives a rank, and ranks never drop. */
export function rankOf(sessions: Session[], who: Who): Rank {
  const best = new Map<string, LiftRank>(), ups: RankUp[] = [];
  const areas: Record<Area, LiftRank | null> = { push: null, pull: null, legs: null };
  let step: number | null = null, proving = false, n = 0, score = 0, seen = 0;
  for (const s of [...sessions].sort((a, b) => a.start - b.start)) {
    const lb = weightAt(who, s.start); let counted = false, close = false;
    for (const i of s.items) {
      const area = areaOf(i.ex); if (!area) continue;
      for (const q of i.sets) {
        const v = scoreSet(i.ex, q, who.sex, lb); if (!v) continue; counted = true;
        const old = best.get(i.ex), row = { ex: i.ex, score: v, step: stepOf(v), w: q.w, r: q.r, t: s.start };
        if (areas[area] && v >= areas[area]!.score * 0.97) close = true;
        if (!old || v > old.score) best.set(i.ex, row);
        if (!areas[area] || v > areas[area]!.score) areas[area] = row;
      }
    }
    if (!counted) continue; n++;
    const got = AREAS.flatMap((a) => areas[a.id] ?? []), free = n <= SETTLE || got.length > seen; seen = got.length;
    score = Math.max(score, mix(got)); const raw = stepOf(score);
    if (step === null) { step = Math.min(FIRST_TOP, raw); ups.push({ t: s.start, id: s.id, from: step, to: step, first: true }); proving = raw > step; continue; }
    if (raw <= step) continue;
    const from: number = step, wall: number = tierOf(from) * 5 + 4; let to: number = wall;
    if (free && from <= FIRST_TOP) { to = Math.min(FIRST_TOP, raw); proving = raw > to; }
    else if (raw <= wall) to = raw;
    else if (proving && close) { to = Math.min(raw, wall + 5); proving = tierOf(raw) > tierOf(to); }
    else proving = true;
    step = to; if (to > from) ups.push({ t: s.start, id: s.id, from, to });
  }
  const lifts = [...best.values()].sort((a, b) => b.score - a.score), next = step === null ? 1 : Math.min(39, step + 1);
  const lo = step === null ? 0 : MARK[step], hi = MARK[next];
  return { step, score, proving, share: step === 39 ? 1 : step === null ? 0 : proving ? 1 : Math.max(0, Math.min(1, (score - lo) / (hi - lo))), areas, lifts, ups, need: { areas: AREAS.filter((a) => !areas[a.id]).map((a) => a.id) } };
}

export interface Way { ex: string; w: number; r: number; reps?: boolean }
/** For each area, the set on your best lift that would reach the next step on its own. Easiest first. */
export function waysUp(k: Rank, who: Who, stepSize: (ex: string) => number, now = Date.now()): Way[] {
  if (k.step === null || k.step >= 39 || k.proving) return [];
  const have = 3 - k.need.areas.length, short = (have * (MARK[k.step + 1] - k.score)) / GAP ** k.need.areas.length, lb = weightAt(who, now), out: (Way & { d: number })[] = [];
  for (const { id } of AREAS) {
    const a = k.areas[id]; if (!a) continue; const want = a.score + short, d = short / a.score;
    if (a.w > 0) { const r = 8, inc = stepSize(a.ex) || 5, w = unlift(Math.ceil(raw((want * normFor(a.ex, who.sex, lb)) / (1 + r / 30)) / inc - 1e-6) * inc); out.push({ ex: a.ex, w, r, d }); }
    else for (let r = a.r + 1; r < a.r + 25; r++) if (scoreSet(a.ex, { w: 0, r, left: 0 }, who.sex, lb) >= want - 1e-9) { out.push({ ex: a.ex, w: 0, r, reps: true, d }); break; }
  }
  return out.sort((a, b) => a.d - b.d).filter((q) => q.d < 0.6);
}
