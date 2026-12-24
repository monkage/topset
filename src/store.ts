import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { DEFAULT_WORKOUTS, registerCustom, type Color, type Exercise, type Slot, type Workout } from './data/exercises';
import { clean, open, pack, wrap, type Keep } from './backup';
import type { Goal, Place, Session, Settings, Split } from './engine';
import type { Cardio, Weigh } from './health';
import { dayKey, type Food, type Me, type Pick } from './food';
import { ROUTINES, routinesOf, type Routine } from './data/mobility';
import type { WarmStyle } from './data/moves';
import type { Answers } from './plan';
import { startOfWeek } from './engine';

export interface Clip { uri: string; from: number; to: number }
export interface Active extends Session {
  at: number; restEnd: number; restFor?: number;
  /** Set while paused, with the rest that was left. `auto` when it paused by itself. */
  pausedAt?: number; restLeft?: number; auto?: boolean;
  /** Last time anything was done in it. */
  last?: number;
}
export type Part = 'waist' | 'chest' | 'arm' | 'thigh' | 'hips';
export interface SavedSplit { id: string; name: string; days: Split }
export interface AppState {
  ready: boolean;
  example: boolean;
  appearance: 'auto' | 'light' | 'dark';
  settings: Settings;
  workouts: Workout[];
  custom: Exercise[];
  /** Links to form videos, by exercise. */
  links: Record<string, string[]>;
  notes: Record<string, string>;
  measures: Partial<Record<Part, { t: number; v: number }[]>>;
  /** Routines you made, and your versions of the built-in ones. */
  routines: Routine[];
  /** Routine ids for each weekday, Monday first. */
  mobPlan: string[][];
  /** Routines finished, by day. */
  mobLog: Record<string, string[]>;
  showMob: boolean;
  showClock: boolean;
  autoPause: boolean;
  /** Warm-ups and stretches ticked off today. Starts over each day. */
  prep: { day: string; done: string[] };
  me: Me | null;
  /** What was answered in the first-time questions. */
  about: Answers | null;
  /** What was eaten, water in cups and steps, by day (2026-12-23). */
  food: Record<string, Food[]>;
  water: Record<string, number>;
  steps: Record<string, number>;
  /** The phone's health store: what was allowed, and when it last synced. */
  health: { on: boolean; got: string[]; last: number; sent: number };
  healthCm: number | null;
  /** Minutes asleep and resting heart rate, by day. */
  sleep: Record<string, number>;
  pulse: Record<string, number>;
  cardio: Cardio[];
  goals: Goal[];
  /** The update that was put off, and until when. */
  later: { v: string; until: number };
  remind: { on: boolean; hour: number; minute: number };
  /** True once the first questions were answered or skipped. */
  setUp: boolean;
  /** Which version of the terms was agreed to, and when. */
  agreed: { v: number; at: number } | null;
  /** Backup copies made from this phone. */
  keep: Keep;
  /** 'read' when the saved data could not be opened, 'write' when saving fails. */
  trouble: 'read' | 'write' | null;
  myFoods: Pick[];
  /** Barcodes scanned before, so they work offline. */
  scanned: Record<string, Pick>;
  usual: { id: string; name: string; items: Pick[] }[];
  showFood: boolean;
  /** Whether the mascots show up. */
  pals: boolean;
  photos: { t: number; uri: string }[];
  weekGoal: number;
  /** The days of the split in use. */
  split: Split | null;
  /** Every split you have saved. */
  splits: SavedSplit[];
  splitId: string | null;
  warmStyle: WarmStyle;
  warmOwn: string[];
  /** True once the home gear has been looked at. */
  homeSet: boolean;
  easyAsk: number;
  gymName: string;
  sessions: Session[];
  active: Active | null;
  body: Weigh[];
  clips: Record<string, Clip>;
  place: Place;
}

export const DEFAULTS: AppState = {
  ready: false, example: false, appearance: 'auto', place: 'gym',
  settings: {
    big: { lo: 8, hi: 10 }, small: { lo: 8, hi: 10 }, body: { lo: 10, hi: 15 }, per: {}, rest: 90, gymMax: 75, homeMax: 50, weeklySets: 10,
    // Fit4Less lists dumbbells, machines and plate-loaded gear. Racks vary by club, so barbell starts off.
    gear: { dumbbell: true, barbell: false, smith: true, cable: true, machine: true, plates: true, bodyweight: true },
    home: { dumbbells: true, bench: false, chair: true, bed: true, backpack: true, bands: false, bar: false },
  },
  workouts: DEFAULT_WORKOUTS, custom: [], links: {}, notes: {}, measures: {}, routines: [], mobPlan: [[], [], [], [], [], [], []], mobLog: {}, showMob: true, showClock: true, autoPause: true, prep: { day: '', done: [] }, me: null, about: null, food: {}, water: {}, steps: {}, health: { on: false, got: [], last: 0, sent: 0 }, healthCm: null, sleep: {}, pulse: {}, cardio: [], goals: [], remind: { on: false, hour: 17, minute: 0 }, later: { v: '', until: 0 }, setUp: false, agreed: null, keep: { file: null, copied: { at: 0, n: 0 }, hush: 0 }, trouble: null, myFoods: [], scanned: {}, usual: [], showFood: true, pals: true, photos: [], weekGoal: 3, split: null, splits: [], splitId: null, warmStyle: 'stand', warmOwn: [], homeSet: false, easyAsk: 0, gymName: 'Gym', sessions: [], active: null, body: [], clips: {},
};

const KEY = 'topset.v1';
let state: AppState = DEFAULTS;
const subs = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;

// History and food are split by year and month, so one save stays small however long you use the app.
// Lists that did not change since the last save are not turned into text again.
let kept: { sessions?: Session[]; food?: AppState['food']; s: Record<string, string>; f: Record<string, string> } = { s: {}, f: {} };
const parts = (s: AppState): Record<string, string> => {
  const { sessions, food, trouble: _t, ...core } = s, by = <T,>(rows: [string, T][]) => rows.reduce<Record<string, T[]>>((m, [k, v]) => { (m[k] ??= []).push(v); return m; }, {});
  if (kept.sessions !== sessions) kept = { ...kept, sessions, s: Object.fromEntries(Object.entries(by(sessions.map((q) => [String(new Date(q.start).getFullYear()), q]))).map(([y, v]) => [`${KEY}.s.${y}`, JSON.stringify(v)])) };
  if (kept.food !== food) kept = { ...kept, food, f: Object.fromEntries(Object.entries(by(Object.entries(food).map((q) => [q[0].slice(0, 7), q]))).map(([m, v]) => [`${KEY}.f.${m}`, JSON.stringify(v)])) };
  const out: Record<string, string> = { ...kept.s, ...kept.f };
  out[KEY] = JSON.stringify({ ...core, parts: Object.keys(out) });
  return out;
};
let written: Record<string, string> = {};
async function write() {
  // After a failed read the data on the phone may still be fine, so it is never written over.
  if (!state.ready || state.trouble === 'read') return;
  const next = parts(state);
  const changed = Object.entries(next).filter(([k, v]) => written[k] !== v), gone = Object.keys(written).filter((k) => !(k in next));
  try {
    // Data first, then the index that points to it.
    for (const [k, v] of changed.sort(([a], [b]) => Number(a === KEY) - Number(b === KEY))) await AsyncStorage.setItem(k, v);
    for (const k of gone) await AsyncStorage.removeItem(k);
    written = next;
    if (state.trouble) tell({ trouble: null });
  } catch { if (!state.trouble) tell({ trouble: 'write' }); /* Tried again on the next change. */ }
}
async function read(): Promise<Old | null> {
  const raw = await AsyncStorage.getItem(KEY); if (!raw) return null;
  const { parts: keys, ...core } = JSON.parse(raw) as Old & { parts?: string[] };
  if (!keys) return core;
  const sessions: Session[] = [], food: Record<string, Food[]> = {};
  for (const k of keys) { const v = await AsyncStorage.getItem(k); if (!v) continue; if (k.includes('.s.')) sessions.push(...JSON.parse(v)); else (JSON.parse(v) as [string, Food[]][]).forEach(([d, l]) => { food[d] = l; }); }
  return { ...core, sessions: sessions.sort((a, b) => a.start - b.start), food };
}
const tell = (p: Partial<AppState>) => { state = { ...state, ...p }; subs.forEach((f) => f()); };
export const watch = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const get = () => state;
export function set(patch: Partial<AppState> | ((s: AppState) => Partial<AppState>)) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  subs.forEach((f) => f());
  clearTimeout(timer);
  timer = setTimeout(write, 150);
}
/** Saves at once, for when the app goes to the background. */
export const flush = () => { clearTimeout(timer); return write(); };

export function useApp<T>(pick: (s: AppState) => T): T {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => pick(state), () => pick(state));
}

type Old = Partial<AppState> & { plan?: Record<'A' | 'B', Slot[]>; mobility?: { day: string; done: number[] } };
/** Reads data saved by any earlier version. */
export function upgrade(from: Old): Partial<AppState> {
  const { plan, mobility: _m, ...rest } = from;
  const list = rest.workouts?.length ? rest.workouts : plan ? DEFAULT_WORKOUTS.map((w) => ({ ...w, slots: plan[w.id as 'A' | 'B'] ?? w.slots })) : DEFAULT_WORKOUTS;
  // Hip mobility used to be switched on for you. Mobility is now only there if you pick it.
  const workouts = list.map((w) => { const { mobility: _old, ...k } = w as Workout & { mobility?: boolean }; return k; });
  const settings = { ...DEFAULTS.settings, ...rest.settings, gear: { ...DEFAULTS.settings.gear, ...rest.settings?.gear }, home: { ...DEFAULTS.settings.home, ...rest.settings?.home } };
  // Untouched old rep ranges move to the new default. Anything you chose stays.
  if (rest.settings && !rest.settings.per) { if (settings.big.lo === 6 && settings.big.hi === 10) settings.big = DEFAULTS.settings.big; if (settings.small.lo === 10 && settings.small.hi === 15) settings.small = DEFAULTS.settings.small; }
  // Weight jumps moved from Settings to the set you are logging.
  delete (settings as { steps?: unknown }).steps;
  // The gym name used to start as Fit4Less.
  if (rest.settings && !rest.gymName) rest.gymName = 'Fit4Less';
  if (rest.split && !rest.splits) { rest.splits = [{ id: 's1', name: 'My split', days: rest.split }]; rest.splitId = 's1'; }
  return { ...rest, workouts, settings };
}
export async function load(seed?: () => Partial<AppState>) {
  let saved: Old | null = null, next: Partial<AppState> = {};
  try {
    try { saved = await read(); } catch { await new Promise((ok) => setTimeout(ok, 400)); saved = await read(); }
    next = upgrade(saved ?? seed?.() ?? {});
  } catch { state = { ...DEFAULTS, trouble: 'read', ready: true }; subs.forEach((f) => f()); return; }
  state = { ...DEFAULTS, ...next, trouble: null, ready: true };
  registerCustom(state.custom);
  subs.forEach((f) => f());
}
/** Everything saved, exactly as it is on the phone. For getting data out when it cannot be opened. */
export const rawText = async () => JSON.stringify(Object.fromEntries(await AsyncStorage.multiGet((await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(KEY)))));
/** Removes everything Topset has saved and starts over, as if it was just installed. */
export async function wipe() {
  clearTimeout(timer);
  const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(KEY));
  if (keys.length) await AsyncStorage.multiRemove(keys);
  written = {}; kept = { s: {}, f: {} };
  registerCustom([]);
  state = { ...DEFAULTS, ready: true };
  subs.forEach((f) => f());
}

export const setSettings = (p: Partial<Settings>) => set((s) => ({ settings: { ...s.settings, ...p } }));
/** The workout after the last one done, going round the list. */
export const nextWorkout = (s: AppState): Workout => { const l = s.sessions[s.sessions.length - 1]; return s.workouts[(s.workouts.findIndex((w) => w.id === l?.day) + 1) % s.workouts.length]; };
const daysOf = (d: Split) => ({ split: d, weekGoal: Math.max(1, d.filter(Boolean).length) });
/** Saves a weigh-in. One a day, the newest wins. */
export const saveWeight = (lb: number) => { const day = new Date().toDateString(); set((s) => ({ body: [...s.body.filter((b) => new Date(b.t).toDateString() !== day), { t: Date.now(), lb }] })); };
/** Changes the days of the split in use. */
export const setSplit = (d: Split) => set((s) => ({ ...daysOf(d), splits: s.splits.map((q) => (q.id === s.splitId ? { ...q, days: d } : q)) }));
export const addSplit = (name: string, days: Split) => set((s) => { const id = `s${Date.now().toString(36)}`; return { splits: [...s.splits, { id, name, days }], splitId: id, ...daysOf(days) }; });
/** Switches to a saved split, or to none. */
export const pickSplit = (id: string | null) => set((s) => { const q = s.splits.find((k) => k.id === id); return q ? { splitId: q.id, ...daysOf(q.days) } : { splitId: null, split: null }; });
export const nameSplit = (id: string, name: string) => set((s) => ({ splits: s.splits.map((q) => (q.id === id ? { ...q, name } : q)) }));
export const dropSplit = (id: string) => { set((s) => ({ splits: s.splits.filter((q) => q.id !== id) })); if (state.splitId === id) pickSplit(state.splits[0]?.id ?? null); };
export const patchWorkout = (id: string, p: Partial<Workout>) => set((s) => ({ workouts: s.workouts.map((w) => (w.id === id ? { ...w, ...p } : w)) }));
export function saveCustom(x: Exercise) { const custom = [...state.custom.filter((q) => q.id !== x.id), x]; registerCustom(custom); set({ custom }); }

/** Name, colour and badge letter for a past or running workout. */
export function tagOf(q: Session, list: Workout[]): { name: string; color: Color; letter: string } {
  const w = list.find((k) => k.id === q.day);
  const name = q.name ?? w?.name ?? `Workout ${q.day}`;
  return { name, color: q.color ?? w?.color ?? 'blue', letter: letterOf(name) };
}
export const letterOf = (name: string) => (/^workout\s+(\S)/i.exec(name)?.[1] ?? name.trim()[0] ?? '?').toUpperCase();
export const today = () => new Date().toDateString();

export const backupText = () => wrap(pack(state));
let before: AppState | null = null;
/** Replaces what is in the app with a backup. Returns how many workouts it held. Throws a message that can be shown. */
export function restore(text: string): number {
  const d = open(text);
  let next: ReturnType<typeof clean>;
  try { next = clean(upgrade(d as Old) as Record<string, unknown>); } catch { throw new Error('That backup is damaged and could not be read.'); }
  before = state;
  registerCustom(next.custom ?? []);
  const { clips, photos, health, later, agreed, keep } = state;
  set({ ...DEFAULTS, ...next, ready: true, setUp: true, clips, photos, health, later, agreed, keep });
  return next.sessions?.length ?? 0;
}
/** Puts back what the last restore replaced. Works until the app is closed. */
export function undoRestore() { if (!before) return; const { keep, agreed } = state; registerCustom(before.custom); set({ ...before, keep, agreed }); before = null; }

export const prepDone = (s: AppState): string[] => (s.prep.day === today() ? s.prep.done : NONE);
const NONE: string[] = [];
export const tickPrep = (id: string, on: boolean) => set((s) => { const d = prepDone(s); return { ...(s.active && !s.active.pausedAt ? { active: { ...s.active, last: Date.now() } } : {}), prep: { day: today(), done: on ? [...new Set([...d, id])] : d.filter((q) => q !== id) } }; });
export const setSteps = (rows: Record<string, number>) => set((s) => ({ steps: { ...s.steps, ...rows } }));
export const totals = (s: AppState, k = dayKey()) => (s.food[k] ?? []).reduce((a, q) => ({ kcal: a.kcal + q.kcal, p: a.p + q.p, c: a.c + (q.c ?? 0), f: a.f + (q.f ?? 0) }), { kcal: 0, p: 0, c: 0, f: 0 });

// ---------- Mobility
export { routinesOf };
export const saveRoutine = (r: Routine) => set((s) => ({ routines: s.routines.some((q) => q.id === r.id) ? s.routines.map((q) => (q.id === r.id ? r : q)) : [...s.routines, r] }));
/** Deletes your own routine, or puts a built-in one back the way it was. */
export const dropRoutine = (id: string) => set((s) => { const routines = s.routines.filter((q) => q.id !== id); return ROUTINES.some((q) => q.id === id) ? { routines } : { routines, mobPlan: s.mobPlan.map((l) => l.filter((q) => q !== id)), workouts: s.workouts.map((w) => (w.mob === id ? { ...w, mob: undefined } : w)) }; });
export const flipMobDay = (id: string, day: number) => set((s) => ({ mobPlan: s.mobPlan.map((l, i) => (i === day ? (l.includes(id) ? l.filter((q) => q !== id) : [...l, id]) : l)) }));
export const logMob = (id: string) => set((s) => { const k = dayKey(), l = s.mobLog[k] ?? NONE; return l.includes(id) ? {} : { mobLog: { ...s.mobLog, [k]: [...l, id] } }; });
export const weekday = (t = Date.now()) => (new Date(t).getDay() + 6) % 7;
/** Day keys of this week, Monday first. */
export const weekKeys = (): string[] => { const d = new Date(startOfWeek()); return Array.from({ length: 7 }, (_, i) => { const q = new Date(d); q.setDate(q.getDate() + i); return dayKey(q.getTime()); }); };

/** Wipes everything logged. Workouts, splits, routines, clips and settings stay. */
export const NO_HISTORY: Partial<AppState> = { sessions: [], body: [], measures: {}, food: {}, water: {}, steps: {}, mobLog: {}, sleep: {}, pulse: {}, cardio: [], goals: [], active: null, example: false };
