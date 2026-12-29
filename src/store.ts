import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { BY_ID, DEFAULT_WORKOUTS, registerCustom, type Color, type Exercise, type Slot, type Workout } from './data/exercises';
import { clean, open, pack, wrap, type Keep } from './backup';
import type { Aim, Goal, Place, Session, Settings, Split } from './engine';
import type { Cardio, Weigh } from './health';
import { dayKey, type Food, type Me, type Pick } from './food';
import { ROUTINES, routinesOf, type Routine } from './data/mobility';
import type { WarmStyle } from './data/moves';
import type { Answers } from './plan';
import { available, startOfWeek } from './engine';
import { follow } from './follow';
import { b64, squeeze, unb64, unsqueeze } from './pack';
import { PER, regionNow, setUnits, unitsFor, unlift, type Units } from './units';

export interface Clip { uri: string; from: number; to: number }
export interface Active extends Session {
  at: number; restEnd: number; restFor?: number;
  /** Set while paused, with the rest that was left. `auto` when it paused by itself. */
  pausedAt?: number; restLeft?: number; auto?: boolean;
  /** Last time anything was done in it. */
  last?: number;
}
export type Part = 'waist' | 'chest' | 'arm' | 'thigh' | 'hips';
export interface Online {
  key: string; id: string; name: string; groups: { id: string; code: string; name: string; mine: boolean; size: number }[]; wins: number; losses: number;
  /** What friends can see, and whether they can start a fight. */
  show: { weights: boolean; split: boolean; fights: boolean }; backup: boolean; /** Last good backup, and how many workouts were in it. */ saved: { at: number; n: number } | null; /** When the code was written down. */ noted?: boolean; /** Kept in the person's own Google account, so Google brings it back. */ google?: boolean; /** Alerts about fights others start. On unless switched off. */ alerts?: boolean; /** Only for whoever gets the feedback: how many are new, and the last one. */ mail?: { n: number; last: number };
}
export interface SavedSplit { id: string; name: string; days: Split }
export interface AppState {
  ready: boolean;
  example: boolean;
  appearance: 'auto' | 'light' | 'dark';
  /** Imports the wrong-unit question was answered for. */
  unitAsked: string[];
  /** What weights, heights and distances are shown in. */
  units: Units;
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
  /** Sound effects. */
  sounds: boolean;
  /** Food as a plain list of numbers instead of a plate. */
  foodList: boolean;
  /** Your own daily numbers, instead of the ones worked out for you. */
  ownGoal: { kcal: number; p: number; c: number; f: number } | null;
  /** Your place on the Topset server, if you joined. The key is what proves it is you. */
  online: Online | null;
  photos: { t: number; uri: string }[];
  weekGoal: number;
  /** Every change to the weekly goal, so old weeks keep the goal they had. */
  aims: Aim[];
  /** A split that takes over on a coming Monday. */
  nextSplit: { id: string; from: number } | null;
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
  /** The offer to pick a gym and get a split for it was answered. */
  gymAsked: boolean;
  sessions: Session[];
  active: Active | null;
  body: Weigh[];
  clips: Record<string, Clip>;
  place: Place;
}

export const DEFAULTS: AppState = {
  ready: false, example: false, appearance: 'auto', unitAsked: [], units: { lift: 'lb', body: 'lb', tall: 'ft', far: 'km' }, place: 'gym',
  settings: {
    big: { lo: 8, hi: 10 }, small: { lo: 8, hi: 10 }, body: { lo: 10, hi: 15 }, per: {}, rest: 90, gymMax: 75, homeMax: 50, weeklySets: 10,
    // Fit4Less lists dumbbells, machines and plate-loaded gear. Racks vary by club, so barbell starts off.
    gear: { dumbbell: true, barbell: false, smith: true, cable: true, machine: true, plates: true, bodyweight: true },
    home: { dumbbells: true, bench: false, chair: true, bed: true, backpack: true, bands: false, bar: false },
  },
  workouts: DEFAULT_WORKOUTS, custom: [], links: {}, notes: {}, measures: {}, routines: [], mobPlan: [[], [], [], [], [], [], []], mobLog: {}, showMob: true, showClock: true, autoPause: true, prep: { day: '', done: [] }, me: null, about: null, food: {}, water: {}, steps: {}, health: { on: false, got: [], last: 0, sent: 0 }, healthCm: null, sleep: {}, pulse: {}, cardio: [], goals: [], remind: { on: false, hour: 17, minute: 0 }, later: { v: '', until: 0 }, setUp: false, agreed: null, keep: { file: null, copied: { at: 0, n: 0 }, hush: 0 }, trouble: null, myFoods: [], scanned: {}, usual: [], showFood: true, pals: true, sounds: true, foodList: false, ownGoal: null, online: null, photos: [], weekGoal: 3, aims: [], nextSplit: null, split: null, splits: [], splitId: null, warmStyle: 'stand', warmOwn: [], homeSet: false, easyAsk: 0, gymName: 'Gym', gymAsked: false, sessions: [], active: null, body: [], clips: {},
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
    // Data first, then the index that points to it. Each piece is read back, so a save that quietly failed is noticed at once.
    for (const [k, v] of changed.sort(([a], [b]) => Number(a === KEY) - Number(b === KEY))) { await AsyncStorage.setItem(k, v); if ((await AsyncStorage.getItem(k)) !== v) throw new Error('not saved'); }
    for (const k of gone) await AsyncStorage.removeItem(k);
    written = next;
    if (state.trouble) tell({ trouble: null });
  } catch { if (!state.trouble) tell({ trouble: 'write' }); /* Tried again on the next change. */ }
}
const sound = (v: string | null): v is string => { if (!v) return false; try { JSON.parse(v); return true; } catch { return false; } };

// ---------- Safety copies: one from just before the last update, one from the day before.
const SAFE = 'topset.safe.', VER = 'topset.ver';
interface Copy { at: number; v: string; n: number; raw: Record<string, string> }
const COPIES = ['update', 'day'] as const;
export type CopyName = (typeof COPIES)[number];
const readCopy = async (k: CopyName): Promise<Copy | null> => { try { const v = await AsyncStorage.getItem(SAFE + k); return v ? (JSON.parse(unsqueeze(unb64(v), 60e6)) as Copy) : null; } catch { return null; } };
// Squeezed to about a tenth, so the copies never crowd out the real thing.
const writeCopy = (k: CopyName, c: Copy) => AsyncStorage.setItem(SAFE + k, b64(squeeze(JSON.stringify(c))));
async function fromCopies(key: string): Promise<string | null> { for (const k of ['day', 'update'] as const) { const v = (await readCopy(k))?.raw?.[key]; if (sound(v ?? null)) return v!; } return null; }
/** Copies everything exactly as it is, before a new version of the app touches it, and once a day. */
export async function safeguard(version: string, now = Date.now()) {
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(KEY)); if (!keys.includes(KEY)) { await AsyncStorage.setItem(VER, version); return; }
    const old = await AsyncStorage.getItem(VER), day = await readCopy('day'), fresh = old !== version, daily = !day || now - day.at > 20 * 3600000;
    if (!fresh && !daily) return;
    const raw = Object.fromEntries((await AsyncStorage.multiGet(keys)).filter((q): q is [string, string] => q[1] !== null));
    if (!sound(raw[KEY])) return;
    const n = keys.filter((k) => k.includes('.s.')).reduce((a, k) => { try { return a + (JSON.parse(raw[k]) as unknown[]).length; } catch { return a; } }, 0);
    // An empty app never replaces a copy that has workouts in it.
    if (daily && !(n === 0 && day && day.n > 0)) await writeCopy('day', { at: now, v: old ?? '', n, raw });
    if (fresh) { await writeCopy('update', { at: now, v: old ?? '', n, raw }); await AsyncStorage.setItem(VER, version); }
  } catch { /* The copies are extra. Never in the way of opening the app. */ }
}
export const safeCopies = async (): Promise<{ k: CopyName; at: number; v: string; n: number }[]> => (await Promise.all(COPIES.map(async (k) => ({ k, c: await readCopy(k) })))).flatMap(({ k, c }) => (c ? [{ k, at: c.at, v: c.v, n: c.n }] : []));
/** Puts a safety copy back. Returns how many workouts it held. */
export async function goBack(k: CopyName): Promise<number> {
  const c = await readCopy(k); if (!c) throw new Error('That copy is gone.');
  const { parts: keys = [], ...core } = JSON.parse(c.raw[KEY]) as Old & { parts?: string[] }, sessions: Session[] = [...(core.sessions ?? [])], food: Record<string, Food[]> = { ...core.food };
  for (const q of keys) { const v = c.raw[q]; if (!sound(v ?? null)) continue; if (q.includes('.s.')) sessions.push(...JSON.parse(v)); else (JSON.parse(v) as [string, Food[]][]).forEach(([d, l]) => { food[d] = l; }); }
  const next = upgrade({ ...core, sessions: sessions.sort((a, b) => a.start - b.start), food });
  before = state; registerCustom(next.custom ?? []);
  const { clips, photos, health, later, agreed, keep, online } = state;
  set({ ...DEFAULTS, ...next, ready: true, active: null, clips, photos, health, later, agreed, keep, online });
  return sessions.length;
}
async function read(): Promise<Old | null> {
  const raw = await AsyncStorage.getItem(KEY); if (!raw) return null;
  const { parts: keys, ...core } = JSON.parse(raw) as Old & { parts?: string[] };
  if (!keys) return core;
  const sessions: Session[] = [], food: Record<string, Food[]> = {};
  for (const k of keys) {
    let v = await AsyncStorage.getItem(k);
    // A missing or broken piece is looked for in the safety copies before anything is given up.
    if (!sound(v)) v = await fromCopies(k);
    if (!v) continue; if (k.includes('.s.')) sessions.push(...JSON.parse(v)); else (JSON.parse(v) as [string, Food[]][]).forEach(([d, l]) => { food[d] = l; });
  }
  return { ...core, sessions: sessions.sort((a, b) => a.start - b.start), food };
}
const swap = (s: AppState) => { state = s; setUnits(s.units); };
const tell = (p: Partial<AppState>) => { swap({ ...state, ...p }); subs.forEach((f) => f()); };
export const watch = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const get = () => state;
export function set(patch: Partial<AppState> | ((s: AppState) => Partial<AppState>)) {
  swap({ ...state, ...(typeof patch === 'function' ? patch(state) : patch) });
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
/** The heaviest dumbbells in the other unit: a size that exists, not 34.02. */
const caps = (s: Settings, to: Units['lift']): Settings => { setUnits({ ...state.units, lift: to }); const f = (lb: number, usual: number, kg: number) => (to === 'lb' ? Math.max(5, Math.round(lb / 5) * 5) : unlift(lb === usual ? kg : Math.max(2, Math.round(lb / PER / 2) * 2))); const out = { ...s, gymMax: f(s.gymMax, 75, 40), homeMax: f(s.homeMax, 50, 24) }; setUnits(state.units); return out; };
/** Units for someone who never picked any. Whoever already logs in pounds here keeps pounds. */
export function firstUnits(s: AppState, there: Units): Partial<AppState> {
  if (s.sessions.some((q) => !q.from)) return { units: DEFAULTS.units };
  if (there.lift === 'lb') return { units: there };
  // Workouts brought in earlier were rounded to pounds. In a kilo country they were kilos to begin with, so 52.5 goes back to being 24.
  const fix = (w: number) => { const k = Math.round(w / PER); return w > 0 && Math.abs(w / PER - k) < 0.36 ? Math.round(k * PER * 1e4) / 1e4 : w; };
  return { units: there, settings: caps(s.settings, 'kg'), sessions: s.sessions.map((q) => ({ ...q, items: q.items.map((i) => ({ ...i, sets: i.sets.map((k) => ({ ...k, w: fix(k.w) })) })) })) };
}
export const pickUnits = (p: Partial<Units>) => set((s) => ({ units: { ...s.units, ...p }, ...(p.lift && p.lift !== s.units.lift ? { settings: caps(s.settings, p.lift) } : {}) }));
export async function load(seed?: () => Partial<AppState>, version?: string) {
  if (version) await safeguard(version);
  let saved: Old | null = null, next: Partial<AppState> = {};
  try {
    try { saved = await read(); } catch { await new Promise((ok) => setTimeout(ok, 400)); saved = await read(); }
    next = upgrade(saved ?? seed?.() ?? {});
  } catch { swap({ ...DEFAULTS, trouble: 'read', ready: true }); subs.forEach((f) => f()); return; }
  swap({ ...DEFAULTS, ...next, ...(next.units || next.example ? {} : firstUnits({ ...DEFAULTS, ...next }, unitsFor(regionNow()))), trouble: null, ready: true });
  registerCustom(state.custom);
  subs.forEach((f) => f());
  turnWeek();
}
/** Everything saved, exactly as it is on the phone. For getting data out when it cannot be opened. */
export const rawText = async () => JSON.stringify(Object.fromEntries(await AsyncStorage.multiGet((await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(KEY)))));
/** Removes everything Topset has saved and starts over, as if it was just installed. */
export async function wipe() {
  clearTimeout(timer);
  const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(KEY) || k.startsWith(SAFE) || k === 'topset-told');
  if (keys.length) await AsyncStorage.multiRemove(keys);
  written = {}; kept = { s: {}, f: {} };
  registerCustom([]);
  swap({ ...DEFAULTS, ...firstUnits(DEFAULTS, unitsFor(regionNow())), ready: true });
  subs.forEach((f) => f());
}

export const setSettings = (p: Partial<Settings>) => set((s) => ({ settings: { ...s.settings, ...p } }));
/** The workout after the last one done, going round the list. */
export const nextWorkout = (s: AppState): Workout => {
  const l = s.sessions[s.sessions.length - 1], days = s.split?.includes('*') ? [] : (s.split ?? []).filter((v) => s.workouts.some((w) => w.id === v));
  // With a split, what comes next is in the split. Workouts from an older one stay out of it.
  if (days.length) { const id = days[(days.findIndex((v) => v === l?.day) + 1) % days.length]; return s.workouts.find((w) => w.id === id)!; }
  return s.workouts[(s.workouts.findIndex((w) => w.id === l?.day) + 1) % s.workouts.length];
};
/** Changes the weekly goal and remembers since when. */
export const aimNow = (n: number, s: { aims: Aim[]; weekGoal: number }, t = Date.now()): { aims: Aim[]; weekGoal: number } => {
  if (n === s.weekGoal && s.aims.length) return { aims: s.aims, weekGoal: n };
  const old = s.aims.length ? s.aims : [{ t: 0, n: s.weekGoal }];
  // Trying out a few splits in a row leaves one entry, not ten.
  const last = old[old.length - 1], kept = old.length > 1 && t - last.t < 3600000 ? old.slice(0, -1) : old;
  return { weekGoal: n, aims: kept[kept.length - 1].n === n ? kept : [...kept, { t, n }] };
};
const daysOf = (d: Split, s: AppState) => ({ split: d, ...aimNow(Math.max(1, d.filter(Boolean).length), s) });
/** Saves a weigh-in. One a day, the newest wins. */
export const saveWeight = (lb: number) => { const day = new Date().toDateString(); set((s) => ({ body: [...s.body.filter((b) => new Date(b.t).toDateString() !== day), { t: Date.now(), lb }] })); };
/** Changes the days of the split in use. */
export const setSplit = (d: Split) => set((s) => ({ ...daysOf(d, s), splits: s.splits.map((q) => (q.id === s.splitId ? { ...q, days: d } : q)) }));
export const addSplit = (name: string, days: Split) => set((s) => { const id = `s${Date.now().toString(36)}`; return { splits: [...s.splits, { id, name, days }], splitId: id, nextSplit: null, ...daysOf(days, s) }; });
/** Adds a ready-made week with its own workouts. What was there stays. It starts now, or next Monday. */
export function addWeek(r: { name: string; days: Split; workouts: Workout[] }, monday: boolean) {
  const same = state.splits.filter((q) => q.name === r.name || q.name.startsWith(`${r.name} `)).length, name = same ? `${r.name} ${same + 1}` : r.name;
  set((s) => ({ workouts: [...s.workouts, ...r.workouts] }));
  if (!monday) { addSplit(name, r.days); return; }
  const id = `w${Date.now().toString(36)}`; set((s) => ({ splits: [...s.splits, { id, name, days: r.days }] })); planSplit(id);
}
/** Switches to a saved split, or to none. */
export const pickSplit = (id: string | null) => set((s) => { const q = s.splits.find((k) => k.id === id); return q ? { splitId: q.id, nextSplit: null, ...daysOf(q.days, s) } : { splitId: null, split: null, nextSplit: null }; });
/** Lines a split up for next Monday, or takes that back. */
export const planSplit = (id: string | null) => set(() => { const d = new Date(startOfWeek()); d.setDate(d.getDate() + 7); return { nextSplit: id ? { id, from: d.getTime() } : null }; });
/** Switches over once that Monday has come. */
export function turnWeek(now = Date.now()) { const n = state.nextSplit; if (!n || now < n.from || state.active) return; if (state.splits.some((q) => q.id === n.id)) pickSplit(n.id); else set({ nextSplit: null }); }
export const nameSplit = (id: string, name: string) => set((s) => ({ splits: s.splits.map((q) => (q.id === id ? { ...q, name } : q)) }));
export const dropSplit = (id: string) => { set((s) => ({ splits: s.splits.filter((q) => q.id !== id), nextSplit: s.nextSplit?.id === id ? null : s.nextSplit })); if (state.splitId === id) pickSplit(state.splits[0]?.id ?? null); };
/** Changes a workout. If it is running right now, the running one changes with it. */
export const patchWorkout = (id: string, p: Partial<Workout>) => set((s) => {
  const old = s.workouts.find((w) => w.id === id), a = s.active;
  return { workouts: s.workouts.map((w) => (w.id === id ? { ...w, ...p } : w)), ...(a && old && p.slots && a.day === id ? { active: follow(a, old.slots, p.slots, (ex) => !!BY_ID[ex] && available(BY_ID[ex], s.settings, a.place)) } : {}) };
});
export function saveCustom(x: Exercise) { const custom = [...state.custom.filter((q) => q.id !== x.id), x]; registerCustom(custom); set({ custom }); }

/** Name, colour and badge letter for a past or running workout. */
export function tagOf(q: Session, list: Workout[]): { name: string; color: Color; letter: string } {
  const w = list.find((k) => k.id === q.day);
  const name = q.name ?? w?.name ?? `Workout ${q.day}`;
  return { name, color: q.color ?? w?.color ?? 'blue', letter: letterOf(name) };
}
export const letterOf = (name: string) => (/^(?:workout|full body)\s+(\S)/i.exec(name)?.[1] ?? name.trim()[0] ?? '?').toUpperCase();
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
  const { clips, photos, health, later, agreed, keep, online } = state;
  set({ ...DEFAULTS, ...next, ready: true, setUp: true, clips, photos, health, later, agreed, keep, online });
  return next.sessions?.length ?? 0;
}
/** Adds workouts from somewhere else to what is already here. Nothing of yours is changed, and it can be undone. */
export function bringIn(sessions: Session[], custom: Exercise[], split?: { splits: SavedSplit[]; workouts: Workout[]; id: string; days: Record<string, string> } | null, runs: Cardio[] = []) {
  before = state; const own = [...state.custom, ...custom]; registerCustom(own);
  // A workout that became part of the split carries on where it left off.
  const key = `i${Date.now().toString(36)}`; sessions = sessions.map((s) => ({ ...s, batch: key }));
  const add = split ? sessions.map((s) => ({ ...s, day: split.days[(s.name ?? '').toLowerCase()] ?? s.day })) : sessions;
  // Whatever was used in those workouts is clearly in the gym.
  const gear = { ...state.settings.gear }; add.forEach((s) => s.items.forEach((i) => { const g = BY_ID[i.ex]?.gear; if (g && g !== 'bag' && g !== 'band') gear[g] = true; }));
  set((s) => ({ settings: { ...s.settings, gear }, example: false, unitAsked: [...s.unitAsked, key], custom: own, sessions: [...s.sessions, ...add].sort((a, b) => a.start - b.start), cardio: runs.length ? [...s.cardio, ...runs.filter((q) => !s.cardio.some((c) => c.t === q.t && c.kind === q.kind))].sort((a, b) => a.t - b.t) : s.cardio, ...(split ? { splits: split.splits, workouts: split.workouts } : {}) }));
}
/** Workouts that came from another app or a file. */
export const broughtIn = (s: { sessions: Session[] }) => s.sessions.filter((q) => q.from);
/** Takes out everything that was brought in, in case it was the wrong file or the wrong unit. What was logged here stays. */
export function takeOut(batch?: string) {
  const mine = (q: Session) => !!q.from && (batch === undefined || (q.batch ?? 'old') === batch), gone = state.sessions.filter(mine), used = new Set(gone.flatMap((q) => q.items.map((i) => i.ex))), sessions = state.sessions.filter((q) => !mine(q)), all = !sessions.some((q) => q.from), days = new Set(gone.map((q) => new Date(q.start).toDateString())); if (!gone.length) return 0; before = state;
  const kept = new Set([...sessions.flatMap((q) => q.items.map((i) => i.ex)), ...state.workouts.flatMap((w) => w.slots.map((q) => q.ex))]), custom = state.custom.filter((x) => !used.has(x.id) || kept.has(x.id));
  registerCustom(custom); set((s) => ({ sessions, custom, cardio: s.cardio.filter((q) => !q.id.startsWith('in') || (!all && !days.has(new Date(q.t).toDateString()))) })); return gone.length;
}
/** Puts back what the last restore replaced. Works until the app is closed. */
export function undoRestore() { if (!before) return; const { keep, agreed, online } = state; registerCustom(before.custom); set({ ...before, keep, agreed, online }); before = null; }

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
