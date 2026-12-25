import { bool, color, list, map, muscle, num, obj, one, orNull, str, type Check } from './backup';
import { BY_ID, type Color, type Muscle } from './data/exercises';
import { lasted, medals, oneRepMax, setsPerMuscle, startOfWeek, weekStreak, type Session } from './engine';
import { makeShare, readShare, type ShareSplit } from './pack';
import { AREAS, type Area, type Rank } from './rank/rank';
import type { AppState, Online } from './store';

const DAY = 86400000, WEEKS = 12;
export interface CardLift { n: string; /** Weight, left out when it is hidden. */ w?: number; r?: number; s?: number; k?: number }
/** Everything friends can see. No body weight, age, food or notes, ever. */
export interface Card {
  v: 1; n: number; first: number; streak: number;
  /** Workouts in each of the last twelve weeks, oldest first. */
  weeks: number[];
  /** Hard sets for each muscle this week. */
  muscles: Partial<Record<Muscle, number>>;
  recent: { n: string; c: Color; t: number; m: number; s: number; l: CardLift[] }[];
  lifts: CardLift[]; areas: Record<Area, { k: number; n: string } | null>;
  /** How much some lifts went up in the last three months, in percent. */
  gains: { n: string; p: number }[];
  medals: number; share: number; split: ShareSplit | null;
  stats: { workouts: number; effort: number; gain: number; strength: number };
}
const name = (ex: string) => (BY_ID[ex]?.name ?? 'Exercise').slice(0, 40);
const tops = (sessions: Session[], from: number, to: number) => { const m = new Map<string, number>(); for (const s of sessions) if (s.start >= from && s.start < to) for (const i of s.items) for (const q of i.sets) if (q.w > 0 && q.r > 0) m.set(i.ex, Math.max(m.get(i.ex) ?? 0, oneRepMax({ ...q, r: Math.min(12, q.r) }))); return m; };
/** Gains of each lift between two stretches, in percent. Only lifts done in both. */
function rise(sessions: Session[], cut: number, back: number, now: number) { const a = tops(sessions, cut - back, cut), b = tops(sessions, cut, now + 1); return [...b].flatMap(([ex, v]) => { const o = a.get(ex); return o ? [{ ex, p: Math.max(-50, Math.min(60, (v / o - 1) * 100)) }] : []; }); }
/** What a fight compares: the last four weeks. */
export function statsOf(sessions: Session[], score: number, now = Date.now()): Card['stats'] {
  const from = now - 28 * DAY, here = sessions.filter((s) => s.start >= from && s.start <= now), days = new Set(here.map((s) => new Date(s.start).toDateString()));
  const up = rise(sessions, from, 90 * DAY, now).map((q) => q.p).sort((a, b) => b - a).slice(0, 5);
  return { workouts: Math.min(28, days.size), effort: Math.min(600, here.reduce((n, s) => n + s.items.reduce((m, i) => m + i.sets.filter((q) => q.left <= 1).length, 0), 0)), gain: up.length ? Math.max(0, Math.min(60, Math.round((up.reduce((a, q) => a + q, 0) / up.length) * 10) / 10)) : 0, strength: Math.max(0, Math.min(200, Math.round(score * 100))) };
}
export const monthKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
/** Points this month: 10 for a workout (one a day), 1 for a hard set (20 a workout at most), 5 for beating a best (4 a workout at most), 15 for a full week. */
export function pointsOf(sessions: Session[], goalAt: (week: number) => number, now = Date.now()): number {
  const d = new Date(now), from = new Date(d.getFullYear(), d.getMonth(), 1).getTime(), best = new Map<string, number>(), days = new Set<string>(), weeks = new Map<number, number>(); let out = 0;
  for (const s of [...sessions].sort((a, b) => a.start - b.start)) {
    let up = 0; for (const i of s.items) { const m = Math.max(0, ...i.sets.filter((q) => q.w > 0 && q.r > 0).map(oneRepMax)), old = best.get(i.ex); if (old && m > old * 1.002) up++; if (m > (old ?? 0)) best.set(i.ex, m); }
    if (s.start > now) continue; const w = startOfWeek(s.start), n = (weeks.get(w) ?? 0) + 1; weeks.set(w, n); if (s.start < from) continue;
    const day = new Date(s.start).toDateString(); if (!days.has(day)) { days.add(day); out += 10 + Math.min(20, s.items.reduce((m, i) => m + i.sets.filter((q) => q.left <= 1).length, 0)) + 5 * Math.min(4, up); }
    if (n === goalAt(w)) out += 15;
  }
  return Math.min(2000, out);
}
export function cardOf(s: AppState, k: Rank, show: Online['show'], now = Date.now()): Card {
  const all = s.sessions, w0 = startOfWeek(now), weeks = Array(WEEKS).fill(0) as number[];
  all.forEach((q) => { const i = WEEKS - 1 - Math.round((w0 - startOfWeek(q.start)) / (7 * DAY)); if (i >= 0 && i < WEEKS) weeks[i]++; });
  const lift = (ex: string, w: number, r: number, sets?: number, step?: number): CardLift => ({ n: name(ex), ...(show.weights ? { w: Math.round(w * 100) / 100, r } : {}), ...(sets ? { s: sets } : {}), ...(step !== undefined ? { k: step } : {}) });
  const top = (l: Session['items'][number]) => l.sets.reduce((a, q) => (oneRepMax(q) > oneRepMax(a) || (oneRepMax(q) === oneRepMax(a) && q.r > a.r) ? q : a));
  return {
    v: 1, n: all.length, first: all[0]?.start ?? 0, streak: weekStreak(all, s.weekGoal, now, s.aims), weeks,
    muscles: Object.fromEntries(Object.entries(setsPerMuscle(all.filter((q) => q.start >= w0).flatMap((q) => q.items.map((i) => ({ ex: i.ex, n: i.sets.length }))))).map(([m, n]) => [m, Math.min(99, Math.round((n as number) * 2) / 2)])) as Card['muscles'],
    recent: [...all].sort((a, b) => b.start - a.start).slice(0, 8).map((q) => ({ n: (q.name ?? s.workouts.find((w) => w.id === q.day)?.name ?? 'Workout').slice(0, 40), c: q.color ?? s.workouts.find((w) => w.id === q.day)?.color ?? 'blue', t: q.start, m: Math.min(600, Math.max(1, Math.round(lasted(q) / 60000))), s: q.items.reduce((n, i) => n + i.sets.length, 0), l: q.items.filter((i) => i.sets.length).slice(0, 12).map((i) => { const b = top(i); return lift(i.ex, b.w, b.r, i.sets.length); }) })),
    lifts: k.lifts.slice(0, 12).map((l) => lift(l.ex, l.w, l.r, undefined, l.step)),
    areas: Object.fromEntries(AREAS.map(({ id }) => [id, k.areas[id] ? { k: k.areas[id]!.step, n: name(k.areas[id]!.ex) } : null])) as Card['areas'],
    gains: rise(all, now - 45 * DAY, 90 * DAY, now).filter((q) => q.p >= 1).sort((a, b) => b.p - a.p).slice(0, 5).map((q) => ({ n: name(q.ex), p: Math.round(q.p) })),
    medals: medals(all, s.weekGoal, s.aims).filter((m) => m.at).length, share: Math.round(k.share * 100) / 100, split: show.split && s.splitId ? makeShare(s, s.splitId) : null, stats: statsOf(all, k.score, now),
  };
}
const cardLift = obj<CardLift>({ n: str(40) }, { w: num(0, 2500), r: num(0, 10000), s: num(0, 100), k: num(0, 39) }), area = orNull(obj<{ k: number; n: string }>({ k: num(0, 39), n: str(40) }, {}));
const shape = obj<Omit<Card, 'split'>>({
  v: one(1 as const), n: num(0, 100000), first: num(0, 4e12), streak: num(0, 5000), weeks: list(num(0, 60), WEEKS), muscles: map(num(0, 99)) as Check<Card['muscles']>,
  recent: list(obj<Card['recent'][number]>({ n: str(40), c: color, t: num(0, 4e12), m: num(0, 600), s: num(0, 500), l: list(cardLift, 12) }, {}), 8), lifts: list(cardLift, 12), areas: obj<Card['areas']>({ push: area, pull: area, legs: area }, {}),
  gains: list(obj<Card['gains'][number]>({ n: str(40), p: num(0, 60) }, {}), 5), medals: num(0, 200), share: num(0, 1), stats: obj<Card['stats']>({ workouts: num(0, 28), effort: num(0, 600), gain: num(0, 60), strength: num(0, 200) }, {}),
}, {});
/** Friends' cards come from other phones, so only known, sensible values are shown. */
export function readCard(raw: unknown): Card | null { const c = shape(raw); if (!c) return null; const ok = (m: string) => muscle(m) !== undefined; return { ...c, muscles: Object.fromEntries(Object.entries(c.muscles).filter(([m]) => ok(m))) as Card['muscles'], split: readShare((raw as { split?: unknown }).split) }; }

export interface Mate { id: string; name: string; step: number; streak: number; wins: number; losses: number; points: number; me: boolean; fights: boolean; seen: string }
const MATE = { id: str(40), name: str(15), step: num(0, 39), streak: num(0, 5000), wins: num(0, 1e6), losses: num(0, 1e6), me: bool, fights: bool, seen: str(40) };
export const readBoard: Check<Mate[]> = list(obj<Mate>({ ...MATE, points: num(0, 2000) }, {}), 400);
export interface Friend extends Omit<Mate, 'points'> { won: number; lost: number; today: boolean; since: string }
export const readFriend: Check<Friend> = obj<Friend>({ ...MATE, won: num(0, 1e6), lost: num(0, 1e6), today: bool, since: str(40) }, {});
export interface Bout { id: string; name: string; with: string; won: boolean; mine: number; theirs: number; at: string; rounds: { k: 'workouts' | 'effort' | 'gain' | 'strength'; a: number; b: number }[] }
export const readBout: Check<Bout> = obj<Bout>({ id: str(40), name: str(15), with: str(40), won: bool, mine: num(0, 39), theirs: num(0, 39), at: str(40), rounds: list(obj<Bout['rounds'][number]>({ k: one('workouts' as const, 'effort' as const, 'gain' as const, 'strength' as const), a: num(0, 1000), b: num(0, 1000) }, {}), 6) }, {});
export const readBouts: Check<Bout[]> = list(readBout, 60);
export interface Self { id: string; name: string; wins: number; losses: number; groups: Online['groups']; backup: { n: number; at: string } | null; mail?: { n: number; last: number } }
export const readSelf: Check<Self> = obj<Self>({ id: str(40), name: str(15), wins: num(0, 1e6), losses: num(0, 1e6), groups: list(obj<Online['groups'][number]>({ id: str(40), code: str(10), name: str(24), mine: bool, size: num(0, 1000) }, {}), 40), backup: orNull(obj<NonNullable<Self['backup']>>({ n: num(0, 1e6), at: str(40) }, {})) }, { mail: obj<NonNullable<Self['mail']>>({ n: num(0, 1e9), last: num(0, 1e15) }, {}) });
