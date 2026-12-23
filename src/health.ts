import { dayKey, type Reading } from './food';
import { routinesOf, type Routine } from './data/mobility';
import type { Session, Split } from './engine';

/** What Topset can read from, and send to, the phone's health store. */
export interface HealthIn { steps: Record<string, number>; weights: Reading[]; cm?: number; sleep: Record<string, number>; pulse: Record<string, number> }
export interface Weigh extends Reading { /** 'h' when it came from the health store, so it is never sent back. */ from?: 'h' }
export type CardioKind = 'walk' | 'run' | 'bike' | 'row' | 'stairs' | 'cross' | 'sport';
export interface Cardio { id: string; t: number; kind: CardioKind; min: number; km?: number }
export const CARDIO: Record<CardioKind, { name: string; pic: string; dist: boolean; /** effort next to lifting, for the calorie estimate; walking and running are already in the step count */ x: number; hc: number }> = {
  walk: { name: 'Walk', pic: 'w-walk', dist: true, x: 0, hc: 79 }, run: { name: 'Run', pic: 'c-run', dist: true, x: 0, hc: 56 }, bike: { name: 'Bike', pic: 'w-bike', dist: true, x: 1.8, hc: 9 }, row: { name: 'Rower', pic: 'c-row', dist: true, x: 2, hc: 54 },
  stairs: { name: 'Stairs', pic: 'step-up', dist: false, x: 2, hc: 69 }, cross: { name: 'Elliptical', pic: 'w-march', dist: false, x: 1.6, hc: 25 }, sport: { name: 'Sport', pic: 'w-jacks', dist: false, x: 1.8, hc: 0 },
};

/** Minutes asleep per night, filed under the day you woke up. Two trackers covering the same night are not counted twice. */
export function nights(list: { start: number; end: number }[]): Record<string, number> {
  const out: Record<string, number> = {}; let a = 0, b = 0;
  const add = () => { if (b > a) { const k = dayKey(b); out[k] = (out[k] ?? 0) + Math.round((b - a) / 60000); } };
  for (const q of [...list].sort((x, y) => x.start - y.start)) { if (!(q.end > q.start)) continue; if (q.start <= b && b) b = Math.max(b, q.end); else { add(); a = q.start; b = q.end; } }
  add(); return out;
}
/** Folds new readings into what is stored. Weigh-ins you typed always win over imported ones. */
export function mergeHealth(s: { steps: Record<string, number>; body: Weigh[]; sleep: Record<string, number>; pulse: Record<string, number> }, h: HealthIn) {
  const mine = s.body.filter((q) => q.from !== 'h'), typed = new Set(mine.map((q) => dayKey(q.t))), last = new Map<string, Reading>();
  for (const q of [...h.weights].sort((a, b) => a.t - b.t)) last.set(dayKey(q.t), q);
  const old = s.body.filter((q) => q.from === 'h' && !last.has(dayKey(q.t)) && !typed.has(dayKey(q.t)));
  const body = [...mine, ...old, ...[...last].filter(([k]) => !typed.has(k)).map(([, q]) => ({ t: q.t, lb: Math.round(q.lb * 10) / 10, from: 'h' as const }))].sort((a, b) => a.t - b.t);
  return { steps: { ...s.steps, ...h.steps }, body, sleep: { ...s.sleep, ...h.sleep }, pulse: { ...s.pulse, ...h.pulse } };
}
/** Everything finished since the last time, ready to send. */
export const outgoing = (s: { sessions: Session[]; cardio: Cardio[]; body: Weigh[] }, since: number) => ({ sessions: s.sessions.filter((q) => q.end > since), cardio: s.cardio.filter((q) => q.t > since), weights: s.body.filter((q) => q.t > since && q.from !== 'h') });
export const hm = (min: number) => `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60}` : ''}`;
/** A nudge after a short night. Null when there is nothing worth saying. */
export const sleepNote = (min?: number): string | null => (min && min >= 60 && min < 330 ? `Short night, about ${hm(min)}. Keep today's weights the same and stop a rep or two early.` : null);

export interface Reminder { /** Monday is 0 */ day: number; title: string; body: string }
/** One line per training or mobility day of the week in use. */
export function reminderList(s: { split: Split | null; mobPlan: string[][]; routines: Routine[]; workouts: { id: string; name: string }[] }): Reminder[] {
  const mobs = routinesOf(s.routines);
  return Array.from({ length: 7 }, (_, day) => {
    const v = s.split?.[day], w = v ? (v === '*' ? 'Workout' : s.workouts.find((k) => k.id === v)?.name) : undefined, m = s.mobPlan[day].map((id) => mobs.find((r) => r.id === id)?.name).filter(Boolean).join(' and ');
    return w ? { day, title: `${w} today`, body: m ? `Plus ${m.toLowerCase()} mobility.` : 'Whenever suits you.' } : m ? { day, title: `${m} today`, body: 'A few minutes of mobility.' } : null;
  }).filter((q): q is Reminder => !!q);
}
