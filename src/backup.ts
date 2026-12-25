// Reads backup files. A file can come from anywhere, so only known, sensible values get into the app.
import type { Units } from './units';
import { BY_ID, GEAR_LABEL, MUSCLE_LABEL, type Color, type Exercise, type Gear, type HomeGear, type Muscle, type Slot, type Workout } from './data/exercises';
import type { Routine } from './data/mobility';
import type { WarmStyle } from './data/moves';
import type { Aim, Goal, Item, Range, Session, SetLog, Settings } from './engine';
import type { Answers } from './plan';
import type { Food, Me, Meal, Pick as Dish } from './food';
import type { Cardio, CardioKind, Weigh } from './health';
import type { AppState, Part, SavedSplit } from './store';

/** What stays on this phone and never goes into a backup file. */
export type OnlyHere = 'ready' | 'example' | 'active' | 'clips' | 'photos' | 'health' | 'later' | 'agreed' | 'keep' | 'trouble' | 'setUp' | 'online';
export type Saved = Omit<AppState, OnlyHere>;
export const FORMAT = 3, MAX_TEXT = 20 * 1024 * 1024;

export type Check<X> = (v: unknown) => X | undefined;
type Must<X> = { [K in keyof X as undefined extends X[K] ? never : K]-?: Check<X[K]> };
type May<X> = { [K in keyof X as undefined extends X[K] ? K : never]-?: Check<NonNullable<X[K]>> };
const BAD = new Set(['__proto__', 'constructor', 'prototype']);
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

export const str = (max = 200): Check<string> => (v) => (typeof v === 'string' ? v.slice(0, max) : undefined);
export const num = (lo: number, hi: number): Check<number> => (v) => (typeof v === 'number' && v >= lo && v <= hi ? v : undefined);
export const bool: Check<boolean> = (v) => (typeof v === 'boolean' ? v : undefined);
export const one = <X extends string | number>(...all: X[]): Check<X> => (v) => all.find((q) => q === v);
export const orNull = <X,>(c: Check<X>): Check<X | null> => (v) => (v === null ? null : c(v));
/** Keeps the good entries and leaves out the rest. */
export const list = <X,>(c: Check<X>, max = 20000): Check<X[]> => (v) => (Array.isArray(v) ? v.slice(-max).map(c).filter((q): q is Awaited<X> & X => q !== undefined) : undefined);
export const map = <X,>(c: Check<X>, key: RegExp = /^.{1,80}$/): Check<Record<string, X>> => (v) => {
  if (!isObj(v)) return undefined;
  const out: Record<string, X> = {};
  for (const [k, q] of Object.entries(v)) { const r = !BAD.has(k) && key.test(k) ? c(q) : undefined; if (r !== undefined) out[k] = r; }
  return out;
};
/** An object is only used when everything it must have is there. Extras are dropped. The types make sure no field is forgotten. */
export const obj = <X extends object>(must: Must<X>, may: May<X>): Check<X> => (v) => {
  if (!isObj(v)) return undefined;
  const out: Record<string, unknown> = {};
  for (const [k, c] of Object.entries(must as Record<string, Check<unknown>>)) { const r = c(v[k]); if (r === undefined) return undefined; out[k] = r; }
  for (const [k, c] of Object.entries(may as Record<string, Check<unknown>>)) { const r = v[k] === undefined ? undefined : c(v[k]); if (r !== undefined) out[k] = r; }
  return out as X;
};
export const when = <X,>(c: Check<X>, ok: (x: X) => boolean): Check<X> => (v) => { const r = c(v); return r !== undefined && ok(r) ? r : undefined; };

const DAY = /^\d{4}-\d{2}-\d{2}$/, id = str(80), time = num(0, 4e12), lb = num(0, 2000), reps = num(0, 10000);
const web = when(str(2000), (u) => /^https?:\/\/[^\s"'<>]+$/i.test(u));
export const color = one<Color>('blue', 'yellow', 'red', 'green', 'pink', 'black'), place = one('gym' as const, 'home' as const);
export const muscle = one(...(Object.keys(MUSCLE_LABEL) as Muscle[])), gear = one(...(Object.keys(GEAR_LABEL) as Gear[]));
const homeGear = one<HomeGear>('dumbbells', 'bench', 'chair', 'bed', 'backpack', 'bands', 'bar');
const range = when(obj<Range>({ lo: num(1, 1000), hi: num(1, 1000) }, {}), (r) => r.lo <= r.hi);
const food4 = when(list(num(0, 1000), 4), (q) => q.length === 4) as Check<[number, number, number, number]>;
const DISH = { name: str(200), kcal: num(0, 20000), p: num(0, 5000) }, DISH_MAY = { c: num(0, 5000), f: num(0, 5000), g: num(0, 20000), per: food4, code: str(40) };
const dish = obj<Dish>(DISH, DISH_MAY);
const eaten = obj<Food>({ ...DISH, id }, { ...DISH_MAY, meal: one<Meal>('breakfast', 'lunch', 'dinner', 'snack') });
const PATTERN = [...new Set(Object.values(BY_ID).map((x) => x.pattern))], CARDIO: CardioKind[] = ['walk', 'run', 'bike', 'row', 'stairs', 'cross', 'sport'];

export const custom: Check<Exercise> = obj<Exercise>({
  id, name: str(80), gear, pattern: one(...PATTERN), main: list(muscle, 20), also: list(muscle, 20), size: one('big' as const, 'small' as const), kind: one('weight' as const, 'reps' as const, 'time' as const), step: num(0, 200), start: lb, home: bool, cues: list(str(500), 20),
}, { hidden: bool, homeOnly: bool, harder: id, needs: list((v: unknown) => (Array.isArray(v) ? list(homeGear, 10)(v) : homeGear(v)), 10) as Check<NonNullable<Exercise['needs']>> });

/** Checks for everything a backup holds. `known` says whether an exercise exists. */
const shape = (known: (ex: string) => boolean): { [K in keyof Saved]-?: Check<Saved[K]> } => {
  const ex = when(id, known);
  const setLog = obj<SetLog>({ w: lb, r: reps, left: one(0 as const, 1 as const, 3 as const) }, {});
  const item = obj<Item>({ ex, target: num(0, 100), sets: list(setLog, 100) }, { pair: bool });
  const slot = obj<Slot>({ ex, sets: num(1, 100) }, { pair: bool });
  const session = when(obj<Session>({ id, day: id, place, start: time, end: time, items: list(item, 100) }, { name: str(80), split: str(80), from: str(40), batch: str(40), unit: one('lb' as const, 'kg' as const), color, idle: time, note: str(5000), feel: one(1 as const, 2 as const, 3 as const) }), (q) => q.items.length > 0);
  const week = when(list(orNull(id), 7), (d) => d.length === 7);
  const parts = map(list(obj<{ t: number; v: number }>({ t: time, v: num(0, 1000) }, {})), /^(waist|chest|arm|thigh|hips)$/) as Check<Partial<Record<Part, { t: number; v: number }[]>>>;
  const on = map(bool);
  return {
    appearance: one('auto' as const, 'light' as const, 'dark' as const), place,
    settings: obj<Settings>({ big: range, small: range, body: range, per: map(obj<Settings['per'][string]>({}, { lo: reps, hi: reps, step: lb, stepHome: lb, kg: lb, kgHome: lb })), rest: num(5, 1800), gear: on, home: on as Check<Settings['home']>, gymMax: lb, homeMax: lb, weeklySets: num(1, 200) }, { easyUntil: time, scale: num(0.3, 3), floor: bool }),
    workouts: list(obj<Workout>({ id, name: str(80), color, slots: list(slot, 100) }, { warm: bool, mob: id }), 200),
    custom: list(custom, 500), links: map(list(web, 50)), notes: map(str(5000)), measures: parts,
    routines: list(obj<Routine>({ id, name: str(80), moves: list(id, 100) }, {}), 200), mobPlan: when(list(list(id, 50), 7), (d) => d.length === 7), mobLog: map(list(id, 100), DAY), showMob: bool, showClock: bool, autoPause: bool,
    prep: obj<AppState['prep']>({ day: id, done: list(id, 200) }, {}),
    me: orNull(obj<Me>({ sex: one('m' as const, 'f' as const), age: num(1, 120), cm: num(50, 280), goal: one('lose' as const, 'keep' as const, 'gain' as const) }, {})),
    about: orNull(obj<Answers>({ aim: orNull(one('strong' as const, 'muscle' as const, 'lean' as const, 'fit' as const)), level: orNull(one('new' as const, 'some' as const, 'years' as const)), now: orNull(one(0 as const, 2 as const, 4 as const, 6 as const)), days: num(1, 7), minutes: orNull(one(0 as const, 30 as const, 45 as const, 60 as const)), place, sex: orNull(one('m' as const, 'f' as const)), age: orNull(num(1, 120)), cm: orNull(num(50, 280)), lb: orNull(num(20, 1500)), steps: orNull(num(0, 100000)) }, {})),
    food: map(list(eaten, 300), DAY), water: map(num(0, 200), DAY), steps: map(num(0, 500000), DAY), healthCm: orNull(num(50, 280)), sleep: map(num(0, 1440), DAY), pulse: map(num(20, 250), DAY),
    cardio: list(obj<Cardio>({ id, t: time, kind: one(...CARDIO), min: num(0, 2880) }, { km: num(0, 1000) })),
    goals: list(obj<Goal>({ ex, lb, reps, t: time, from: lb }, {}), 200),
    remind: obj<AppState['remind']>({ on: bool, hour: num(0, 23), minute: num(0, 59) }, {}),
    myFoods: list(dish, 2000), scanned: map(dish), usual: list(obj<AppState['usual'][number]>({ id, name: str(80), items: list(dish, 100) }, {}), 500), showFood: bool, pals: bool, sounds: bool, foodList: bool, ownGoal: orNull(obj<NonNullable<AppState['ownGoal']>>({ kcal: num(800, 10000), p: num(0, 1000), c: num(0, 2000), f: num(0, 1000) }, {})),
    aims: list(obj<Aim>({ t: time, n: num(1, 7) }, {}), 2000), nextSplit: orNull(obj<NonNullable<AppState['nextSplit']>>({ id, from: time }, {})),
    units: obj<Units>({ lift: one('lb' as const, 'kg' as const), body: one('lb' as const, 'kg' as const, 'st' as const), tall: one('ft' as const, 'cm' as const), far: one('km' as const, 'mi' as const) }, {}),
    unitAsked: list(str(40), 500), weekGoal: num(1, 7), split: orNull(week), splits: list(obj<SavedSplit>({ id, name: str(80), days: week }, {}), 200), splitId: orNull(id),
    warmStyle: one<WarmStyle>('stand', 'floor', 'sets', 'own'), warmOwn: list(id, 100), homeSet: bool, easyAsk: time, gymName: str(40), gymAsked: bool,
    sessions: list(session), body: list(obj<Weigh>({ t: time, lb: num(20, 1500) }, { from: one('h' as const) })),
  };
};
/** Takes what is usable out of a saved state. Anything missing or wrong is left out, so the app's own default is used. */
export function clean(from: Record<string, unknown>): Partial<Saved> {
  const own = list(custom, 500)(from.custom) ?? [], mine = new Set(own.map((q) => q.id));
  const out: Record<string, unknown> = {};
  for (const [k, c] of Object.entries(shape((ex) => mine.has(ex) || Object.hasOwn(BY_ID, ex)))) { const r = (c as Check<unknown>)(from[k]); if (r !== undefined) out[k] = r; }
  const r = out as Partial<Saved>;
  if (r.workouts && !r.workouts.length) delete r.workouts;
  r.sessions?.sort((a, b) => a.start - b.start); r.body?.sort((a, b) => a.t - b.t);
  return r;
}
export const pack = (s: AppState): string => {
  const { ready: _1, example: _2, active: _3, clips: _4, photos: _5, health: _6, later: _7, agreed: _8, keep: _9, trouble: _0, setUp: _a, online: _b, ...rest } = s;
  return JSON.stringify(rest satisfies Saved);
};
export const wrap = (packed: string): string => `{"app":"topset","v":${FORMAT},"saved":"${new Date().toISOString()}",${packed.slice(1)}`;
/** Opens a backup file. Throws a message that can be shown as it is. */
export function open(text: string): Record<string, unknown> {
  if (text.length > MAX_TEXT) throw new Error('That file is too big to be a Topset backup.');
  let d: unknown;
  try { d = JSON.parse(text.replace(/^\uFEFF/, '')); } catch { throw new Error('That is not a Topset backup, or part of it is missing.'); }
  if (!isObj(d) || d.app !== 'topset' || !Array.isArray(d.sessions)) throw new Error('That is not a Topset backup.');
  if (typeof d.v === 'number' && d.v > FORMAT) throw new Error('That backup is from a newer Topset. Update the app, then try again.');
  return d;
}

export interface KeepFile { uri: string; name: string; where: 'drive' | 'phone' | 'other'; /** Last good save, and how many workouts were in it. */ at: number; n: number; /** Set when the last save did not work. */ bad?: boolean }
export interface Keep { file: KeepFile | null; /** The last copy saved by hand. */ copied: { at: number; n: number }; /** No reminders before this. */ hush: number }
export const whereOf = (app: string): KeepFile['where'] => (/^com\.google\.android\.apps\.docs/.test(app) ? 'drive' : /^(com\.android\.(externalstorage|providers\.)|media$)/.test(app) ? 'phone' : 'other');
const FRESH = 14 * 86400000;
/** Would the progress survive losing this phone today? */
export function safety(keep: Keep, workouts: number, cloud: number, now = Date.now(), online: { at: number; n: number } | null = null): 'online' | 'google' | 'file' | 'copy' | null {
  const f = keep.file;
  if (online && workouts - online.n < 5) return 'online';
  if (f && !f.bad && f.at && f.where !== 'phone' && workouts - f.n < 5) return 'file';
  if (cloud && now - cloud < FRESH) return 'google';
  if (keep.copied.at && workouts - keep.copied.n < 5) return 'copy';
  return null;
}
