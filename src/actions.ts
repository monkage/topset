import type { Slot, Workout } from './data/exercises';
import { get, set, type Active } from './store';
import type { SetLog } from './engine';
import { BY_ID } from './data/exercises';
import { cancelRest, scheduleRest } from './lib/rest';

export function startWorkout(w: Pick<Workout, 'id' | 'name' | 'color'>, slots: Slot[]) {
  set((s) => ({ active: { id: `w${Date.now()}`, day: w.id, name: w.name, color: w.color, split: s.split ? s.splits.find((q) => q.id === s.splitId)?.name.trim() || undefined : undefined, place: s.place, start: Date.now(), last: Date.now(), end: 0, at: 0, restEnd: 0, items: slots.map((q) => ({ ex: q.ex, target: q.sets, pair: q.pair, sets: [] })) } }));
}
export const patchActive = (p: Partial<Active>) => set((s) => (s.active ? { active: { ...s.active, last: Date.now(), ...p } } : {}));
export function setSets(i: number, sets: SetLog[]) {
  const a = get().active; if (!a) return;
  patchActive({ items: a.items.map((q, j) => (j === i ? { ...q, sets } : q)) });
}
export function swapActive(i: number, ex: string) {
  const a = get().active; if (!a) return;
  const cur = a.items[i];
  // Sets already done stay logged under the exercise they were done on.
  const items = cur.sets.length
    ? [...a.items.slice(0, i), { ...cur, pair: false, target: cur.sets.length }, { ex, target: Math.max(1, cur.target - cur.sets.length), sets: [] }, ...a.items.slice(i + 1)]
    : a.items.map((q, j) => (j === i ? { ...q, ex } : q));
  patchActive({ items, at: cur.sets.length ? i + 1 : i });
}
export function finishWorkout(): string | null {
  const a = get().active; if (!a) return null;
  cancelRest();
  const now = Date.now(), idle = (a.idle ?? 0) + (a.pausedAt ? now - a.pausedAt : 0);
  const items = a.items.filter((q) => q.sets.length);
  if (!items.length) { set({ active: null }); return null; }
  const { at: _a, restEnd: _r, restFor: _f, pausedAt: _p, restLeft: _l, auto: _u, last: _t, ...rest } = a;
  set((s) => ({ active: null, sessions: [...s.sessions, { ...rest, idle, items, end: now }] }));
  return a.id;
}
export const discardWorkout = () => { cancelRest(); set({ active: null }); };

export function pauseWorkout(at = Date.now(), auto = false) {
  const a = get().active; if (!a || a.pausedAt) return;
  cancelRest();
  patchActive({ pausedAt: at, auto, restEnd: 0, restLeft: a.restEnd ? Math.max(0, a.restEnd - at) : 0 });
}
export function resumeWorkout() {
  const a = get().active; if (!a?.pausedAt) return;
  const now = Date.now(), left = a.restLeft ?? 0;
  patchActive({ pausedAt: undefined, auto: undefined, restLeft: undefined, idle: (a.idle ?? 0) + now - a.pausedAt, restEnd: left ? now + left : 0 });
  if (left > 1000) scheduleRest(Math.round(left / 1000), BY_ID[a.items[Math.min(a.at, a.items.length - 1)].ex].name);
}
/** Seconds trained so far, without pauses. */
export const elapsed = (a: Active, now: number) => Math.max(0, (a.pausedAt ?? now) - a.start - (a.idle ?? 0)) / 1000;
export const QUIET = 15;
/** Pauses a workout nobody has touched for a while, and takes the quiet time off the clock. */
export function checkQuiet(now = Date.now()) {
  const { active: a, autoPause, settings } = get(); if (!a || a.pausedAt || !autoPause) return;
  const last = Math.max(a.last ?? a.start, a.restEnd || 0);
  if (now - last > QUIET * 60000) pauseWorkout(Math.min(now, last + (settings.rest + 30) * 1000), true);
}
