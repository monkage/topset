import { barNow, kiloStep, lift, LU, platesNow, unlift, units } from './units';
import { BY_ID, EXERCISES, type Color, type Exercise, type Gear, type HomeGear, type Muscle, type Pattern, type Slot } from './data/exercises';

/** Reps the lifter thinks were left: 0 = none, 1 = one or two, 3 = three or more. */
export type Left = 0 | 1 | 3;
export interface SetLog { w: number; r: number; left: Left }
export interface Item { ex: string; target: number; sets: SetLog[]; pair?: boolean }
export type Place = 'gym' | 'home';
/** `day` is the workout's id. Name and colour are kept too, so history survives edits and deletes. */
export interface Session { id: string; day: string; name?: string; /** The split in use that day. */ split?: string; /** Which app it came from, when it was brought in. */ from?: string; /** The import it came in with. */ batch?: string; /** How the weights in that file were read. */ unit?: 'lb' | 'kg'; color?: Color; place: Place; start: number; end: number; /** Time spent paused. */ idle?: number; note?: string; /** 1 easy, 2 good, 3 hard */ feel?: 1 | 2 | 3; items: Item[] }
export interface Range { lo: number; hi: number }
export interface Settings {
  big: Range; small: Range;
  /** Push-ups and other moves without weight. */
  body: Range;
  /** Your own reps for one exercise, and the weight jump last picked for it at the gym and at home. */
  per: Record<string, { lo?: number; hi?: number; step?: number; stepHome?: number; /** The same jumps, for kilos. */ kg?: number; kgHome?: number }>;
  rest: number;
  gear: Partial<Record<Gear, boolean>>;
  /** There is a place to deadlift from the floor. */
  floor?: boolean;
  home: Record<HomeGear, boolean>;
  gymMax: number; homeMax: number;
  weeklySets: number;
  /** Scales the first guess for a lift you have never done. */
  scale?: number;
  /** Lighter weights and fewer sets until this time. */
  easyUntil?: number;
}

export type Dir = 'start' | 'up' | 'same' | 'down';
export interface Suggestion {
  w: number; lo: number; hi: number;
  dir: Dir;
  /** Reps to aim for on the first set. */
  aim: number;
  why: string;
  stalled: boolean;
  /** A harder exercise to move up to. */
  next?: string;
}

const DAY = 86400000;
const LEFT_REPS: Record<Left, number> = { 0: 0, 1: 1.5, 3: 4 };

/** Epley estimate of a one-rep max, counting the reps that were left. */
export const oneRepMax = (s: SetLog) => s.w * (1 + (s.r + LEFT_REPS[s.left]) / 30);
/** Reps you could expect at a weight, for a given one-rep max. */
export const repsAt = (max: number, w: number) => 30 * (max / w - 1);

export const rangeFor = (x: Exercise, s: Settings): Range => {
  const p = s.per[x.id];
  return p?.lo && p.hi ? { lo: p.lo, hi: p.hi } : x.kind === 'time' ? { lo: 20, hi: 45 } : x.kind === 'reps' ? s.body : x.size === 'big' ? s.big : s.small;
};
export const repsText = (r: Range) => (r.lo === r.hi ? `${r.lo}` : `${r.lo} to ${r.hi}`);
/** The jump between weights, in the unit on screen. */
export const stepOf = (x: Exercise, s: Settings, place: Place): number => { const p = s.per[x.id]; return units().lift === 'kg' ? (place === 'home' ? p?.kgHome : p?.kg) ?? kiloStep(x.gear, x.step) : (place === 'home' ? p?.stepHome : p?.step) ?? x.step; };
/** The exercise with the weight jump you can really make. Its jump and first weight are in the unit on screen from here on. */
export type Tuned = Exercise & { tuned?: 'lb' | 'kg' };
export function tuned(x: Tuned, s: Settings, place: Place): Tuned {
  if (x.kind !== 'weight' || x.tuned) return x; const step = stepOf(x, s, place), u = units().lift;
  return { ...x, step, start: u === 'kg' ? Math.max(x.gear === 'barbell' ? 20 : step, Math.floor(lift(x.start) / step + 0.25) * step) : x.start, tuned: u };
}
/** Past sets in the unit on screen. A weight from the other unit lands on the nearest one that exists here. */
const seen = new WeakMap<Past[], { k: string; v: Past[] }>();
function inUnit(h: Past[], step: number): Past[] {
  const k = `${units().lift}${step}`, old = seen.get(h); if (old?.k === k) return old.v;
  const fit = (lb: number) => { const w = lift(lb); return !w || Math.abs(w * 4 - Math.round(w * 4)) < 0.01 ? w : roundTo(w, step); };
  const v = h.map((p) => ({ t: p.t, sets: p.sets.map((q) => ({ ...q, w: fit(q.w) })) })); seen.set(h, { k, v }); return v;
}
/** Time spent training, without the pauses. */
export const lasted = (s: Pick<Session, 'start' | 'end' | 'idle'>) => Math.max(0, s.end - s.start - (s.idle ?? 0));

const capFor = (x: Exercise, s: Settings, place: Place) =>
  x.gear === 'dumbbell' ? Math.round(lift(place === 'home' ? s.homeMax : s.gymMax)) : Infinity;

const roundTo = (w: number, step: number) => Math.max(step, Math.round(w / step) * step);

export interface Past { t: number; sets: SetLog[] }
// Every screen asks for the history of many exercises at once, so the list is walked once and remembered until it changes.
const index = new WeakMap<Session[], { n: number; m: Map<string, Past[]> }>();
export function historyOf(ex: string, sessions: Session[]): Past[] {
  const old = index.get(sessions); let m = old?.n === sessions.length ? old.m : undefined;
  if (!m) {
    m = new Map();
    for (const s of [...sessions].sort((a, b) => a.start - b.start)) for (const i of s.items) if (i.sets.length) { const l = m.get(i.ex), p = { t: s.start, sets: i.sets }; if (l) l.push(p); else m.set(i.ex, [p]); }
    index.set(sessions, { n: sessions.length, m });
  }
  return m.get(ex) ?? EMPTY;
}
const EMPTY: Past[] = [];

const topWeight = (p: Past) => Math.max(...p.sets.map((s) => s.w));
const workSets = (p: Past) => { const w = topWeight(p); return p.sets.filter((s) => s.w === w); };
/** Average over the working sets, so filling out later sets counts as progress too. */
const score = (p: Past) => { const q = workSets(p); return q.reduce((n, s) => n + (s.w > 0 ? oneRepMax(s) : s.r), 0) / q.length; };
const reps = (p: Past) => workSets(p).map((s) => s.r).join(', ');

/** True when the last three sessions brought no improvement. */
export function isStalled(h: Past[]): boolean {
  if (h.length < 4) return false;
  const before = Math.max(...h.slice(0, -3).map(score));
  return h.slice(-3).every((p) => score(p) <= before * 1.001);
}

/** The reps to reach before the next weight is worth trying. Usually the top of the range, a few more when the jump is big. */
function goUpAt(sets: SetLog[], w: number, next: number, { lo, hi }: Range): number {
  if (hi <= lo) return hi;
  const low = Math.min(...sets.map((q) => q.r)), expect = Math.floor(repsAt(Math.min(...sets.map(oneRepMax)), next));
  // Only ask for as many extra reps as the jump needs.
  return expect < lo - 1 ? Math.max(hi + 1, Math.min(hi + 3, low + Math.ceil(((lo - 1 - expect) * next) / w))) : hi;
}

/** The first weight ever suggested for a lift. An empty barbell is the least it can be. */
const firstTry = (x: Exercise, scale = 1) => (scale === 1 ? x.start : Math.max(x.gear === 'barbell' ? barNow() : x.step, Math.floor((x.start * scale) / x.step) * x.step));

/** What to try at the start of an exercise. Always a suggestion: the UI lets every number be changed. The weight comes back in pounds, the words use the unit on screen. */
export function suggest(raw: Exercise, sessions: Session[], s: Settings, place: Place, now = Date.now()): Suggestion { const g = plan(raw, sessions, s, place, now); return { ...g, w: unlift(g.w) }; }
function plan(raw: Exercise, sessions: Session[], s: Settings, place: Place, now: number): Suggestion {
  const x = tuned(raw, s, place), lb = LU();
  const { lo, hi } = rangeFor(x, s);
  const h = x.kind === 'weight' ? inUnit(historyOf(x.id, sessions), x.step) : historyOf(x.id, sessions);
  const cap = capFor(x, s, place);
  const unit = x.kind === 'time' ? ' seconds' : '';

  if (!h.length) {
    return {
      w: x.kind === 'weight' ? Math.min(firstTry(x, s.scale), cap) : 0, lo, hi, dir: 'start', stalled: false,
      aim: x.kind === 'weight' ? hi : x.start,
      why: x.kind === 'weight'
        ? 'A light first guess. Log one set, say how it felt, and the next set adjusts.'
        : 'First time. Stop with a little left and log what you get.',
    };
  }

  const last = h[h.length - 1];
  const sets = workSets(last);
  const w = topWeight(last);
  const low = Math.min(...sets.map((q) => q.r));
  const stalled = isStalled(h);
  const base = { lo, hi, stalled };

  if (x.kind === 'weight' && s.easyUntil && now < s.easyUntil) {
    const ew = Math.min(cap, roundTo(w * 0.85, x.step));
    return { ...base, w: ew, dir: ew < w ? 'down' : 'same', aim: Math.round((lo + hi) / 2), why: 'Easy week. Move well, stop with plenty left, and come back stronger.' };
  }

  if (x.kind !== 'weight') {
    const jump = x.kind === 'time' ? 5 : 1;
    if (low >= hi) return { ...base, w: 0, dir: 'same', aim: hi, next: x.harder, why: x.harder && BY_ID[x.harder] ? `You hit ${reps(last)}${unit}. Time for something harder: ${BY_ID[x.harder].name.toLowerCase()}.` : `You hit ${reps(last)}${unit}. Slow each rep down or pause at the hardest point.` };
    return { ...base, w: 0, dir: 'up', aim: Math.min(hi, low + jump), why: `You got ${reps(last)}${unit} last time. Try to add ${jump}${unit || ' rep'}.` };
  }

  const away = Math.floor((now - last.t) / DAY);
  if (away > 14) {
    const back = Math.min(cap, roundTo(w * (away > 84 ? 0.8 : away > 42 ? 0.85 : 0.9), x.step));
    if (back < w) return { ...base, w: back, dir: 'down', aim: Math.round((lo + hi) / 2), why: `It has been ${away} days, so ease back in below your last ${w} ${lb}. It comes back quickly.` };
  }

  if (w > cap) return { ...base, w: cap, dir: 'down', aim: hi, why: `${cap} ${lb} is the heaviest dumbbell here. Go slower and chase reps.` };

  if (low >= hi) {
    let next = w + x.step;
    // Far past the top, often because the rep range was just changed: go up by as much as the numbers support.
    if (low >= hi + 3) { const max = Math.min(...sets.map(oneRepMax)); while (next + x.step <= Math.min(cap, w * 1.25) && repsAt(max, next + x.step) >= hi) next += x.step; }
    if (next > cap) return { ...base, w, dir: 'same', aim: hi + 2, why: `${cap} ${lb} is the heaviest dumbbell here. Add reps, or swap to a harder lift.` };
    const expect = Math.floor(repsAt(Math.min(...sets.map(oneRepMax)), next));
    const build = goUpAt(sets, w, next, { lo, hi });
    if (low < build) {
      return { ...base, w, dir: 'same', aim: build, why: `You hit ${reps(last)}. ${next} ${lb} is a big jump from ${w}, so build to ${build} reps first.` };
    }
    return { ...base, w: next, dir: 'up', aim: Math.max(lo, Math.min(hi, expect)), why: `You hit ${reps(last)} at ${w} ${lb}, so try ${lift(unlift(next - w))} more. Fewer reps is normal.` };
  }

  const mean = sets.reduce((n, q) => n + q.r, 0) / sets.length;
  if (mean < lo - 2) {
    const max = Math.min(...sets.map(oneRepMax)), down = Math.max(x.step, Math.floor(max / (1 + ((lo + hi) / 2 + 1.5) / 30) / x.step) * x.step);
    if (down < w) return { ...base, w: down, dir: 'down', aim: Math.round((lo + hi) / 2), why: `You got ${reps(last)} at ${w} ${lb}. ${down} ${lb} should put you at ${repsText({ lo, hi })} reps.` };
  }

  if (low < lo) {
    const prev = h[h.length - 2];
    const missedTwice = !!prev && topWeight(prev) === w && Math.min(...workSets(prev).map((q) => q.r)) < lo;
    if (missedTwice && w > x.step) {
      const down = Math.min(w - x.step, roundTo(w * 0.9, x.step));
      return { ...base, w: down, dir: 'down', aim: hi, why: `Under ${lo} reps twice in a row at ${w} ${lb}. Drop a little and build back up.` };
    }
    return { ...base, w, dir: 'same', aim: lo, why: `You got ${reps(last)}. Stay at ${w} ${lb} and get every set to ${lo}.` };
  }

  // Say the real target up front, so nobody hits the top of the range and wonders why the weight stayed.
  const next = w + x.step, top = next > cap ? hi : goUpAt(sets.map((q) => ({ ...q, r: Math.max(q.r, hi) })), w, next, { lo, hi });
  return {
    ...base, w, dir: 'same', aim: Math.min(hi, sets[0].r + 1),
    why: stalled ? `Stuck around ${w} ${lb} for a few sessions. Add one rep at a time before more weight, or try a swap.` : sets[0].r >= hi ? next > cap ? `You got ${reps(last)}. Get every set to ${hi}.` : top > hi ? `You got ${reps(last)}. Get every set to ${top} and you are ready for ${next} ${lb}, which is a big jump.` : `You got ${reps(last)}. Get every set to ${hi} and the weight goes up.` : `You got ${reps(last)}. Stay at ${w} ${lb} and add a rep.`,
  };
}

/** Adjusts the next set from the one just logged. */
export function nextSet(raw: Exercise, done: SetLog[], sug: Suggestion, s: Settings, place: Place): { w: number; r: number; note: string } {
  const x = tuned(raw, s, place), last = done[done.length - 1];
  if (!last) return { w: sug.w, r: sug.aim, note: sug.why };
  const l = { ...last, w: lift(last.w) };
  if (x.kind !== 'weight') return { w: 0, r: l.r, note: 'Match that, or get close to it.' };
  const { lo, hi } = sug;
  const cap = capFor(x, s, place);
  const max = oneRepMax(l);
  if (l.r >= hi && l.left === 3) {
    const goal = max / (1 + (hi + 1.5) / 30);
    const limit = Math.max(l.w + x.step, l.w * 1.3);
    const w = Math.min(cap, limit, Math.max(l.w + x.step, Math.floor(goal / x.step) * x.step));
    if (w > l.w) return { w: unlift(roundTo(w, x.step)), r: hi, note: 'That looked easy. Go up for this one.' };
  }
  if (l.r < lo) {
    const w = Math.max(x.step, Math.min(l.w - x.step, Math.floor(max / (1 + (lo + 2) / 30) / x.step) * x.step));
    if (w < l.w) return { w: unlift(w), r: lo, note: `Under ${lo} reps. Drop a little so the next set counts.` };
  }
  return { w: last.w, r: Math.max(lo, l.left === 0 ? l.r - 1 : l.r), note: l.left === 0 ? 'That was all of it. Losing a rep now is normal.' : 'Same weight again.' };
}

/** Lighter sets before the first heavy one. */
export function warmups(x: Tuned, pounds: number): { w: number; r: number }[] {
  const w = lift(pounds); if (x.kind !== 'weight' || x.size !== 'big' || w < Math.max(units().lift === 'kg' ? 2.5 : 5, x.step) * 5) return [];
  const a = roundTo(w * 0.5, x.step), b = roundTo(w * 0.75, x.step);
  return a === b ? [{ w: unlift(a), r: 6 }] : [{ w: unlift(a), r: 8 }, { w: unlift(b), r: 4 }];
}

/** Plates per side for a total weight, all in the unit on screen. Machines start empty. */
export function platesPerSide(total: number, bar: number): number[] {
  let side = (total - bar) / 2;
  const out: number[] = [];
  for (const p of platesNow()) while (side >= p - 0.001) { out.push(p); side -= p; }
  return out;
}

/** Other exercises for the same job, closest muscles first, limited to what is available. */
export function swapsFor(x: Exercise, s: Settings, place: Place): Exercise[] {
  const near: Record<string, string[]> = { press: ['incline', 'fly'], incline: ['press'], row: ['pulldown'], pulldown: ['row'], squat: ['quads'], hinge: ['hams', 'glutes'], glutes: ['hinge'], hams: ['hinge'], quads: ['squat'], fly: ['press', 'incline'], overhead: ['side delts'], 'side delts': ['overhead', 'rear delts'], 'rear delts': ['side delts', 'row'], triceps: ['press'], biceps: ['row'] };
  const rank = (y: Exercise) => (y.pattern === x.pattern ? 0 : 1);
  return EXERCISES
    .filter((y) => y.id !== x.id && available(y, s, place) && (y.pattern === x.pattern || near[x.pattern]?.includes(y.pattern)))
    .sort((a, b) => rank(a) - rank(b));
}

export const hasFor = (x: Exercise, home: Settings['home']) => (x.needs ?? []).every((n) => (Array.isArray(n) ? n.some((k) => home[k]) : home[n]));
export const available = (x: Exercise, s: Settings, place: Place): boolean => (place === 'home' ? x.home && hasFor(x, s.home) : !x.homeOnly && !!s.gear[x.gear]);

/** Today's list, adapted to the place, the gear and the time available. */
export function buildDay(slots: Slot[], s: Settings, place: Place, short: boolean): Slot[] {
  const used = new Set<string>();
  const out: Slot[] = [];
  for (const slot of slots) {
    let x = BY_ID[slot.ex];
    if (!x) continue;
    if (!available(x, s, place)) x = swapsFor(x, s, place).find((y) => !used.has(y.id) && !slots.some((q) => q.ex === y.id)) ?? x;
    if (!available(x, s, place) || used.has(x.id)) continue;
    used.add(x.id);
    out.push({ ...slot, ex: x.id, sets: s.easyUntil && Date.now() < s.easyUntil ? Math.min(2, slot.sets) : slot.sets });
  }
  if (place === 'home') {
    // Whatever could not be replaced one for one is filled with other work for the same muscles.
    const want = [...new Set(slots.flatMap((q) => BY_ID[q.ex]?.main ?? []))], full = Math.min(slots.length, 6);
    const kinds = new Set(slots.map((q) => SPLIT[BY_ID[q.ex]?.pattern] ?? 'legs')), fits = (x: Exercise) => { const g = SPLIT[x.pattern] ?? 'legs'; return g === 'core' || kinds.has(g); };
    const pool = EXERCISES.filter((x) => available(x, s, place) && fits(x) && !slots.some((q) => q.ex === x.id && used.has(x.id)));
    for (let k = 0; k < 40 && out.length < full; k++) {
      const n = setsPerMuscle(out.map((o) => ({ ex: o.ex, n: o.sets })));
      const x = pool.filter((q) => !used.has(q.id)).map((q) => ({ q, v: want.reduce((a, m) => a + (q.main.includes(m) ? 2 : q.also.includes(m) ? 1 : 0) / (1 + (n[m] ?? 0)), 0) })).sort((a, b) => b.v - a.v)[0];
      if (!x || x.v <= 0) break;
      used.add(x.q.id); out.push({ ex: x.q.id, sets: 3 });
    }
  }
  if (!short) return out;
  const big = out.filter((o) => BY_ID[o.ex].size === 'big');
  return (big.length >= 2 ? big : out).slice(0, 4).map(({ pair: _p, ...o }) => o);
}

export const minutesFor = (slots: Slot[], rest: number) =>
  Math.round((5 + slots.reduce((m, q) => m + 1.5 + (q.sets * (40 + (BY_ID[q.ex].size === 'big' ? rest : Math.min(rest, 90)))) / 60, 0)) / 5) * 5;

/** Hard sets per muscle. Helping muscles count as half a set. */
export function setsPerMuscle(items: { ex: string; n: number }[]): Partial<Record<Muscle, number>> {
  const out: Partial<Record<Muscle, number>> = {};
  for (const { ex, n } of items) {
    const x = BY_ID[ex];
    if (!x) continue;
    x.main.forEach((m) => { out[m] = (out[m] ?? 0) + n; });
    x.also.forEach((m) => { out[m] = (out[m] ?? 0) + n / 2; });
  }
  return out;
}

export const startOfWeek = (t = Date.now()) => {
  const d = new Date(t); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
};

/** Weeks in a row with at least `goal` sessions. The current week counts once it gets there. */
/** How many workouts a week was the aim, and from when. Oldest first. A week is judged by the aim it had, so changing splits never breaks a streak. */
export interface Aim { t: number; n: number }
/** The aim for the week that starts here. When it changed during the week, the easier one counts. */
export function aimFor(week: number, goal: number, aims: Aim[] = []): number {
  const end = week + 7 * DAY + 2 * 3600000; let base = aims[0]?.n ?? goal, best = Infinity;
  for (const a of aims) { if (a.t <= week) base = a.n; else if (a.t < end) best = Math.min(best, a.n); }
  return Math.max(1, Math.min(base, best));
}
export function weekStreak(sessions: Session[], goal = 3, now = Date.now(), aims: Aim[] = []): number {
  const per = new Map<number, number>();
  sessions.forEach((q) => { const k = startOfWeek(q.start); per.set(k, (per.get(k) ?? 0) + 1); });
  const d = new Date(startOfWeek(now));
  let n = (per.get(d.getTime()) ?? 0) >= aimFor(d.getTime(), goal, aims) ? 1 : 0;
  for (;;) { d.setDate(d.getDate() - 7); const w = startOfWeek(d.getTime()); if ((per.get(w) ?? 0) >= aimFor(w, goal, aims)) n++; else return n; }
}

/** Lifts done with a dumbbell in each hand, where the weight shown is for one of them. */
export const perHand = (x: Exercise) => x.gear === 'dumbbell' && !['bridge', 'goblet-squat', 'overhead-tri', 'db-row'].includes(x.id);

export const bestMax = (ex: string, sessions: Session[]) => {
  const all = historyOf(ex, sessions).flatMap((p) => p.sets).filter((q) => q.w > 0);
  return all.length ? Math.max(...all.map(oneRepMax)) : 0;
};

/** Where to go after a set in a superset: straight to the partner, then rest, then back. */
export function afterSet(items: Item[], i: number): { at: number; rest: boolean } {
  const open = (k: number) => items[k].sets.length < items[k].target;
  if (items[i].pair && items[i + 1] && open(i + 1) && items[i + 1].sets.length < items[i].sets.length) return { at: i + 1, rest: false };
  if (i > 0 && items[i - 1].pair && open(i - 1)) return { at: i - 1, rest: true };
  return { at: i, rest: true };
}

/** Rough share recovered per muscle, 0 to 1, from the time and sets since it was last trained. */
export function recovery(sessions: Session[], now = Date.now()): Partial<Record<Muscle, number>> {
  const out: Partial<Record<Muscle, number>> = {};
  for (const s of sessions.filter((q) => now - q.start < 6 * DAY)) {
    const n = setsPerMuscle(s.items.map((i) => ({ ex: i.ex, n: i.sets.length })));
    for (const [m, sets] of Object.entries(n) as [Muscle, number][]) {
      const need = Math.min(72, 24 + sets * 6);
      out[m] = Math.min(out[m] ?? 1, Math.max(0, Math.min(1, (now - s.end) / 3600000 / need)));
    }
  }
  return out;
}

export interface Best { ex: string; w: number; r: number; t: number; max: number }
/** Best set ever for each weighted lift, strongest first. */
export function records(sessions: Session[]): Best[] {
  const out = new Map<string, Best>();
  for (const s of sessions) for (const i of s.items) for (const q of i.sets) {
    if (!(q.w > 0) || !BY_ID[i.ex]) continue;
    const max = oneRepMax(q), old = out.get(i.ex);
    if (!old || max > old.max * 1.0001) out.set(i.ex, { ex: i.ex, w: q.w, r: q.r, t: s.start, max });
  }
  return [...out.values()].sort((a, b) => b.t - a.t || b.max - a.max);
}

/** Suggests a lighter week after six solid weeks, or when several main lifts are stuck at once. */
export function wantsEasyWeek(sessions: Session[], goal: number, lastEasy = 0, now = Date.now(), aims: Aim[] = []): string | null {
  const since = sessions.filter((q) => q.start > lastEasy);
  const stuck = [...new Set(since.flatMap((q) => q.items.map((i) => i.ex)))].filter((id) => BY_ID[id]?.size === 'big' && BY_ID[id].kind === 'weight' && isStalled(historyOf(id, since)));
  if (stuck.length >= 3) return `${stuck.length} of your main lifts have stopped moving.`;
  const weeks = weekStreak(since, goal, now, aims);
  // Not by the calendar alone: a planned week off does not build more muscle. Only when a long run comes with lifts that stopped.
  return weeks >= 6 && stuck.length >= 2 ? `You have trained ${weeks} full weeks in a row, and ${stuck.length} main lifts have stopped moving.` : null;
}

export interface Month { count: number; sets: number; lb: number; minutes: number; bests: number; split: { push: number; pull: number; legs: number; core: number }; top?: string }
const SPLIT: Record<string, 'push' | 'pull' | 'legs' | 'core'> = { press: 'push', incline: 'push', overhead: 'push', fly: 'push', triceps: 'push', 'side delts': 'push', row: 'pull', pulldown: 'pull', biceps: 'pull', 'rear delts': 'pull', core: 'core' };
export function monthOf(sessions: Session[], from: number, to: number): Month {
  const here = sessions.filter((q) => q.start >= from && q.start < to), before = sessions.filter((q) => q.start < from);
  const out: Month = { count: here.length, sets: 0, lb: 0, minutes: 0, bests: 0, split: { push: 0, pull: 0, legs: 0, core: 0 } }, n = new Map<string, number>();
  here.forEach((s) => { out.minutes += Math.round(lasted(s) / 60000); s.items.forEach((i) => { const x = BY_ID[i.ex]; if (!x) return; out.sets += i.sets.length; n.set(i.ex, (n.get(i.ex) ?? 0) + i.sets.length); out.split[SPLIT[x.pattern] ?? 'legs'] += i.sets.length; i.sets.forEach((q) => { out.lb += q.w * q.r * (perHand(x) ? 2 : 1); }); }); });
  n.forEach((_, ex) => { const old = bestMax(ex, before); if (old && bestMax(ex, here) > old * 1.002) out.bests++; });
  out.top = [...n].sort((a, b) => b[1] - a[1])[0]?.[0];
  return out;
}

export type MedalSet = 'Clubs' | 'Showing up' | 'Streaks' | 'Weight moved' | 'Getting stronger' | 'Exploring';
export interface Medal { id: string; set: MedalSet; face: string; name: string; how: string; got: number; need: number; /** when it was earned */ at?: number }
/** The famous milestones: at least this much, for five good reps. */
const CLUB: Record<string, string[]> = { bench: ['bb-bench', 'smith-bench'], squat: ['back-squat', 'smith-squat'], hinge: ['bb-rdl'], bells: ['db-bench', 'incline-db', 'floor-press'], press: ['leg-press'], pull: ['pull-up', 'chin-up'], push: ['push-up', 'decline-pushup'] };
const MEDALS: [MedalSet, 'n' | 'weeks' | 'lb' | 'bests' | 'kinds' | keyof typeof CLUB, number, string, string, string][] = [
  ['Showing up', 'n', 1, '1', 'First one', 'Finish a workout'], ['Showing up', 'n', 10, '10', 'Ten down', 'Finish 10 workouts'], ['Showing up', 'n', 25, '25', 'Regular', 'Finish 25 workouts'],
  ['Showing up', 'n', 50, '50', 'Fifty club', 'Finish 50 workouts'], ['Showing up', 'n', 100, '100', 'Hundred', 'Finish 100 workouts'], ['Showing up', 'n', 200, '200', 'Part of the furniture', 'Finish 200 workouts'], ['Showing up', 'n', 350, '350', 'Has their own locker', 'Finish 350 workouts'], ['Showing up', 'n', 500, '500', 'Five hundred', 'Finish 500 workouts'],
  ['Streaks', 'weeks', 2, '2', 'Back to back', '2 full weeks in a row'], ['Streaks', 'weeks', 4, '4', 'Full month', '4 full weeks in a row'], ['Streaks', 'weeks', 8, '8', 'Locked in', '8 full weeks in a row'], ['Streaks', 'weeks', 16, '16', 'Four months', '16 full weeks in a row'], ['Streaks', 'weeks', 26, '26', 'Half a year', '26 full weeks in a row'], ['Streaks', 'weeks', 52, '52', 'The whole year', '52 full weeks in a row'],
  ['Weight moved', 'lb', 50000, '50K', 'Loaded truck', 'Lift 50,000 lb in total'], ['Weight moved', 'lb', 250000, '250K', 'Freight train', 'Lift 250,000 lb in total'], ['Weight moved', 'lb', 900000, '900K', 'Jumbo jet', 'Lift 900,000 lb in total'], ['Weight moved', 'lb', 2500000, '2.5M', 'Moon rocket', 'Lift 2,500,000 lb in total'], ['Weight moved', 'lb', 5000000, '5M', 'Moved a mountain', 'Lift 5,000,000 lb in total'],
  ['Getting stronger', 'bests', 5, '5', 'On the up', 'Beat your best 5 times'], ['Getting stronger', 'bests', 25, '25', 'No ceiling', 'Beat your best 25 times'], ['Getting stronger', 'bests', 100, '100', 'Different animal', 'Beat your best 100 times'], ['Getting stronger', 'bests', 250, '250', 'Built different', 'Beat your best 250 times'],
  ['Clubs', 'bells', 50, '50s', 'The fifties', 'Press 50 lb dumbbells for 5'], ['Clubs', 'bells', 75, '75s', 'End of the rack', 'Press 75 lb dumbbells for 5'], ['Clubs', 'bench', 135, '135', 'One plate', 'Bench 135 lb for 5'], ['Clubs', 'bench', 225, '225', 'Two plates', 'Bench 225 lb for 5'],
  ['Clubs', 'squat', 135, '135', 'Squat one plate', 'Squat 135 lb for 5'], ['Clubs', 'squat', 225, '225', 'Squat two plates', 'Squat 225 lb for 5'], ['Clubs', 'squat', 315, '315', 'Squat three plates', 'Squat 315 lb for 5'], ['Clubs', 'hinge', 225, '225', 'Off the floor', 'Romanian deadlift 225 lb for 5'],
  ['Clubs', 'press', 360, '360', 'Four a side', 'Leg press 360 lb for 5'], ['Clubs', 'pull', 10, '10', 'Chin over the bar', 'Do 10 pull-ups in a row'], ['Clubs', 'push', 50, '50', 'Floor is lava', 'Do 50 push-ups in a row'],
  ['Exploring', 'kinds', 10, '10', 'Curious', 'Try 10 exercises'], ['Exploring', 'kinds', 20, '20', 'Explorer', 'Try 20 exercises'], ['Exploring', 'kinds', 40, '40', 'Seen it all', 'Try 40 exercises'],
];
/** What the medals about weight say in kilos. */
const KILO: Record<string, [string, number]> = { lb50000: ['23K', 22700], lb250000: ['113K', 113000], lb900000: ['408K', 408000], lb2500000: ['1.1M', 1134000], lb5000000: ['2.3M', 2268000], bells50: ['22s', 22], bells75: ['34s', 34], bench135: ['60', 60], bench225: ['100', 100], squat135: ['60', 60], squat225: ['100', 100], squat315: ['140', 140], hinge225: ['100', 100], press360: ['160', 160] };
/** One plate a side is 135 lb here and 60 kg there. Either one counts, so a kilo gym is not two pounds short forever. */
const reach = (k: string, need: number) => (k in CLUB && k !== 'pull' && k !== 'push' ? (KILO[`${k}${need}`]?.[1] ?? Infinity) * 2.2046 - 0.01 : Infinity);
/** Walks the history once and notes the moment each medal was earned. */
export function medals(sessions: Session[], goal: number, aims: Aim[] = []): Medal[] {
  const now: Record<string, number> = { n: 0, weeks: 0, lb: 0, bests: 0, kinds: 0, ...Object.fromEntries(Object.keys(CLUB).map((k) => [k, 0])) }, top = new Map<string, number>(), seen = new Set<string>(), at = new Map<number, number>();
  let week = 0, inWeek = 0, run = 0, aim = goal;
  for (const s of [...sessions].sort((a, b) => a.start - b.start)) {
    const w = startOfWeek(s.start);
    if (w !== week) { const gap = Math.round((w - week) / (7 * DAY)); if (gap > 1 || inWeek < aim) run = 0; week = w; inWeek = 0; aim = aimFor(w, goal, aims); }
    if (++inWeek === aim) { run++; now.weeks = Math.max(now.weeks, run); }
    now.n++;
    for (const i of s.items) {
      const x = BY_ID[i.ex]; if (!x || !i.sets.length) continue; seen.add(i.ex);
      i.sets.forEach((q) => { now.lb += q.w * q.r * (perHand(x) ? 2 : 1); });
      for (const k in CLUB) if (CLUB[k].includes(i.ex)) i.sets.forEach((q) => { now[k] = Math.max(now[k], k === 'pull' || k === 'push' ? q.r : q.r >= 5 ? q.w : 0); });
      const best = Math.max(0, ...i.sets.filter((q) => q.w > 0).map(oneRepMax)), old = top.get(i.ex);
      if (best && old && best > old * 1.002) now.bests++;
      if (best > (old ?? 0)) top.set(i.ex, best);
    }
    now.kinds = seen.size;
    MEDALS.forEach(([, k, need], i) => { if (!at.has(i) && now[k] >= Math.min(need, reach(k, need))) at.set(i, s.start); });
  }
  return MEDALS.map(([set, k, need, face, name, how], i) => {
    const m: Medal = { id: `${k}${need}`, set, face, name, how, need, got: Math.min(need, Math.round(now[k])), at: at.get(i) }, kg = units().lift === 'kg' ? KILO[m.id] : undefined;
    // The same medal at the same moment, only written the way a kilo gym says it.
    return !kg ? m : k === 'lb' ? { ...m, face: kg[0], how: `Lift ${kg[1].toLocaleString('en-CA')} kg in total`, need: kg[1], got: Math.min(kg[1], Math.round(lift(now.lb))) } : { ...m, face: kg[0], how: how.replace(`${need} lb`, `${kg[1]} kg`), need: kg[1], got: Math.min(kg[1], Math.round(lift(now[k]))) };
  });
}

const TOTAL: Pattern[][] = [['squat'], ['hinge'], ['press', 'incline', 'overhead'], ['row', 'pulldown']];
/** Best recent squat, hinge, press and pull added together: one number for overall strength. */
export function total(sessions: Session[], now = Date.now(), window = 45): { lb: number; parts: { ex: string; lb: number }[] } {
  const here = sessions.filter((q) => q.start <= now && now - q.start < window * DAY), parts: { ex: string; lb: number }[] = [];
  for (const g of TOTAL) {
    let best: { ex: string; lb: number } | undefined;
    for (const s of here) for (const i of s.items) { const x = BY_ID[i.ex]; if (!x || !g.includes(x.pattern) || x.kind !== 'weight') continue; for (const q of i.sets) if (q.w > 0) { const lb = Math.round(oneRepMax(q) * (perHand(x) ? 2 : 1)); if (!best || lb > best.lb) best = { ex: i.ex, lb }; } }
    if (best) parts.push(best);
  }
  return { lb: parts.reduce((a, q) => a + q.lb, 0), parts };
}

export function toCsv(sessions: Session[], name: (s: Session) => string): string {
  const q = (v: string) => `"${v.replace(/"/g, '""')}"`;
  return [`Date,Workout,Exercise,Set,Weight (${LU()}),Reps or seconds,Reps left`].concat(sessions.flatMap((s) => s.items.flatMap((i) => i.sets.map((k, j) => [new Date(s.start).toLocaleDateString('en-CA'), q(name(s)), q(BY_ID[i.ex]?.name ?? i.ex), j + 1, lift(k.w) || '', k.r, k.left === 0 ? '0' : k.left === 1 ? '1 or 2' : '3 or more'].join(','))))).join('\n');
}

/** What a home setup cannot train properly, and the cheapest thing that fixes it. */
export function homeGap(slots: Slot[], s: Settings): string | null {
  const wants = slots.some((q) => ['row', 'pulldown'].includes(BY_ID[q.ex]?.pattern)), pulls = EXERCISES.some((x) => available(x, s, 'home') && ['row', 'pulldown'].includes(x.pattern));
  return wants && !pulls ? 'Nothing at home to pull on yet, so your back gets lighter work. A backpack full of books fixes that.' : null;
}

// ---------- Split
/** Monday first. A workout id, '*' for whatever is next in the rotation, or null for rest. */
export type Split = (string | null)[];
export interface Advice { kind: 'train' | 'rest'; pick: string | null; day?: number; late?: boolean; why: string; open: { day: number; id: string }[]; done: (string | null)[] }
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
/** Matches this week's sessions to the plan by workout, not by weekday, so training on another day still counts. */
export function matchWeek(split: Split, sessions: Session[], now = Date.now()): { done: (string | null)[]; extra: number } {
  const w0 = startOfWeek(now), here = sessions.filter((q) => q.start >= w0 && q.start <= now), done: (string | null)[] = split.map(() => null); let extra = 0;
  const rest: Session[] = [];
  here.forEach((q) => { const i = split.findIndex((v, k) => v === q.day && !done[k]); if (i >= 0) done[i] = q.id; else rest.push(q); });
  rest.forEach((q) => { const i = split.findIndex((v, k) => v === '*' && !done[k]); if (i >= 0) done[i] = q.id; else extra++; });
  return { done, extra };
}
/** What to do today: the earliest workout still open, unless those muscles need another day. */
export function advise(split: Split, sessions: Session[], workouts: { id: string; name: string; slots: Slot[] }[], next: string, now = Date.now()): Advice {
  const today = (new Date(now).getDay() + 6) % 7, { done } = matchWeek(split, sessions, now), name = (id: string) => workouts.find((w) => w.id === id)?.name ?? 'Workout';
  const open = split.flatMap((v, day) => (v && !done[day] ? [{ day, id: v === '*' ? next : v }] : [])).filter((o) => workouts.some((w) => w.id === o.id));
  const base = { open, done }, dayOf = (o: { day: number }) => (o.day === today ? 'today' : o.day === today + 1 ? 'tomorrow' : `on ${DAYS[o.day]}`);
  const later = open.find((o) => o.day > today);
  if (sessions.some((q) => new Date(q.start).toDateString() === new Date(now).toDateString())) return { ...base, kind: 'rest', pick: later?.id ?? null, why: `Done for today. ${later ? `${name(later.id)} is next, ${dayOf(later)}.` : 'That is the week finished.'}` };
  if (!open.length) return { ...base, kind: 'rest', pick: null, why: split.some(Boolean) ? 'Your whole week is done. Rest up.' : 'No days planned yet.' };
  const ready = recovery(sessions, now);
  const fresh = (id: string) => { const m = [...new Set(workouts.find((w) => w.id === id)!.slots.filter((q) => BY_ID[q.ex]?.size === 'big').flatMap((q) => BY_ID[q.ex].main))]; return m.length ? m.reduce((a, k) => a + (ready[k] ?? 1), 0) / m.length : 1; };
  let run = 0; for (let d = 1; d <= 6; d++) { const k = new Date(now - d * DAY).toDateString(); if (sessions.some((q) => new Date(q.start).toDateString() === k)) run++; else break; }
  const due = open.filter((o) => o.day <= today), left = open.length, daysLeft = 7 - today;
  if (!due.length) return { ...base, kind: 'rest', pick: later!.id, day: later!.day, why: `Rest day. ${name(later!.id)} is next, ${dayOf(later!)}.` };
  if (run >= 4 && left < daysLeft) return { ...base, kind: 'rest', pick: due[0].id, day: due[0].day, why: `${run} days in a row. Take today off, there is still room for ${name(due[0].id)} this week.` };
  const first = due[0], swap = fresh(first.id) < 0.6 ? open.filter((o) => o.id !== first.id).map((o) => ({ o, f: fresh(o.id) })).filter((q) => q.f >= 0.75).sort((a, b) => b.f - a.f)[0]?.o : undefined;
  if (fresh(first.id) < 0.6 && !swap && left < daysLeft) return { ...base, kind: 'rest', pick: first.id, day: first.day, why: `Those muscles are still recovering. Rest today and do ${name(first.id)} tomorrow.` };
  if (swap) return { ...base, kind: 'train', pick: swap.id, day: swap.day, why: `${name(first.id)} was up, but those muscles are still recovering. ${name(swap.id)} is ready.` };
  const late = first.day < today;
  return { ...base, kind: 'train', pick: first.id, day: first.day, late, why: late ? `${DAYS[first.day]}'s ${name(first.id)} is still open, so pick it up today.` : `${name(first.id)} is planned for today.` };
}

const SPREAD: Record<number, number[]> = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };
/** The same split over a different number of days, with the rest days spread out. Fewer days drops from the end, more goes round again. */
export function relay(days: Split, n: number): Split {
  const on = days.filter((v): v is string => !!v), list = on.length ? on : ['*'], out: Split = Array<string | null>(7).fill(null);
  SPREAD[Math.max(1, Math.min(7, n))].forEach((d, i) => { out[d] = list[i % list.length]; });
  return out;
}

// ---------- Goals
export interface Goal { ex: string; lb: number; reps: number; /** when it was set, and the best estimate then */ t: number; from: number }
export interface GoalState { pct: number; done: boolean; /** when you should get there at the current pace */ eta?: number; why: string }
/** Progress toward a weight for a number of reps, and a straight-line guess at the date. */
export function goalState(g: Goal, sessions: Session[], now = Date.now()): GoalState {
  const h = historyOf(g.ex, sessions), need = g.lb * (1 + g.reps / 30);
  if (h.some((p) => p.sets.some((s) => s.w >= g.lb - 0.05 && s.r >= g.reps))) return { pct: 1, done: true, why: 'You did it.' };
  const pts = h.filter((p) => now - p.t < 90 * DAY).map((p) => ({ t: p.t, v: Math.max(...p.sets.map((s) => s.w * (1 + s.r / 30))) })), best = Math.max(0, ...pts.slice(-6).map((p) => p.v));
  const pct = Math.max(0, Math.min(0.99, (best - g.from) / Math.max(1, need - g.from)));
  if (pts.length < 4 || pts[pts.length - 1].t - pts[0].t < 14 * DAY) return { pct, done: false, why: 'A few more sessions and you get a date.' };
  const mt = pts.reduce((a, p) => a + p.t, 0) / pts.length, mv = pts.reduce((a, p) => a + p.v, 0) / pts.length, slope = pts.reduce((a, p) => a + (p.t - mt) * (p.v - mv), 0) / pts.reduce((a, p) => a + (p.t - mt) ** 2, 0);
  const days = slope > 0 ? (need - Math.max(best, mv + slope * (now - mt))) / slope / DAY : Infinity;
  if (!(days < 366)) return { pct, done: false, why: 'Flat lately, so there is no date yet.' };
  return { pct, done: false, eta: now + Math.max(1, days) * DAY, why: '' };
}
