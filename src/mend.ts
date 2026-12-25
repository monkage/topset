import AsyncStorage from '@react-native-async-storage/async-storage';
import { BY_ID } from './data/exercises';
import { oneRepMax, type Session } from './engine';
import { b64, squeeze, unb64, unsqueeze } from './pack';
import { rankOf, stepOf, tierOf, tooMuch, type Who } from './rank/rank';
import { flush, get, set } from './store';
import { PER, units, unlift } from './units';

// Imports read in the wrong unit. Only workouts with a `from` are ever touched, and never one that was logged in Topset.
type Unit = 'lb' | 'kg';
/** The workouts that came in together. */
export interface Batch { key: string; from: string; /** How the file was read, when that is known. */ unit: Unit | null; list: Session[] }
export const keyOf = (s: Session) => s.batch ?? 'old';
export function batches(sessions: Session[]): Batch[] {
  const m = new Map<string, Session[]>(); for (const s of sessions) if (s.from) { const k = keyOf(s), l = m.get(k); if (l) l.push(s); else m.set(k, [s]); }
  return [...m].map(([key, list]) => ({ key, list, from: list[0].from!, unit: list.every((s) => s.unit === list[0].unit) ? list[0].unit ?? null : null }));
}
/** A converted weight, moved to the nearest one that exists in a gym: whole kilos or 2.5s, or 2.5 lb steps. */
export function toPlates(lb: number): number {
  if (!(lb > 0)) return 0;
  if (units().lift === 'lb') return lb < 10 ? Math.max(1, Math.round(lb)) : Math.round(lb / 2.5) * 2.5;
  const k = lb / PER, a = Math.round(k), b = Math.round(k / 2.5) * 2.5, near = Math.abs(k - a) <= Math.abs(k - b) ? a : b; return unlift(near > 0 ? near : 0.5);
}
const turn = (w: number, to: Unit) => toPlates(to === 'lb' ? w / PER : w * PER);
/** The same workouts as if the file had been in the other unit. Anything already read that way is left alone. */
export const reread = (list: Session[], to: Unit): Session[] => list.map((s) => (!s.from || s.unit === to ? s : { ...s, unit: to, items: s.items.map((i) => ({ ...i, sets: i.sets.map((q) => (q.w > 0 ? { ...q, w: turn(q.w, to) } : q)) })) }));

export interface Look { ex: string; w: number; r: number; /** What the same set becomes. */ then: number }
const KNOWN = [/bench/i, /squat/i, /deadlift/i, /press/i, /pulldown|row/i];
/** The best set of a lift people know by heart, now and after the change. */
export function lookAt(list: Session[], to: Unit): Look | null {
  const sets = list.flatMap((s) => s.items.flatMap((i) => (BY_ID[i.ex]?.kind === 'weight' ? i.sets.filter((q) => q.w > 0).map((q) => ({ ex: i.ex, w: q.w, r: q.r, m: oneRepMax(q) })) : [])));
  const top = (l: typeof sets) => l.reduce<(typeof sets)[number] | null>((a, q) => (!a || q.m > a.m ? q : a), null);
  let best: (typeof sets)[number] | null = null; for (const k of KNOWN) { best = top(sets.filter((q) => k.test(BY_ID[q.ex].name))); if (best) break; } best ??= top(sets);
  return best && { ex: best.ex, w: best.w, r: best.r, then: turn(best.w, to) };
}
const WILD = 6;
/** The share of weights that a kilo gym has and a pound gym does not. */
const kiloLike = (list: Session[]) => { const w = list.flatMap((s) => s.items.flatMap((i) => i.sets.map((q) => q.w))).filter((v) => v > 10); return w.length ? w.filter((v) => Number.isInteger(v * 2) && v % 2.5 !== 0).length / w.length : 0; };
/** Whether an import looks like it was read in the wrong unit, and which one it should have been. Only when the other way makes sense. */
export function suspect(b: Batch, who: Who): Unit | null {
  if (!b.list.length) return null; const k = rankOf(b.list, who), wild = (q: { score: number }) => tierOf(stepOf(q.score)) >= WILD;
  if (b.unit !== 'lb') {
    let over = 0; for (const s of b.list) for (const i of s.items) for (const q of i.sets) if (tooMuch(i.ex, q, who, s.start)) over++;
    if (wild(k) || over >= 3) { const t = rankOf(reread(b.list, 'lb'), who); if (t.step !== null && !wild(t) && t.score > 0.15) return 'lb'; }
  }
  // Kilos read as pounds come out less than half as heavy. Somebody new can really be that light, so it takes a long history to ask.
  // Weights like 24 and 59 are a second sign: pound gyms go up in fives, and in 2.5s.
  if (b.unit !== 'kg' && b.list.length >= 20 && k.lifts.filter((l) => l.w > 0).length >= 2 && (k.score < 0.34 || (k.score < 0.55 && kiloLike(b.list) >= 0.2))) { const t = rankOf(reread(b.list, 'kg'), who); if (t.score > 0.4 && !wild(t)) return 'kg'; }
  return null;
}

const COPY = 'topset.safe.unit';
interface Was { key: string; to: Unit; unit: Record<string, Unit | null>; w: Record<string, number[][]> }
const saved = async (): Promise<Was | null> => { try { const v = await AsyncStorage.getItem(COPY); return v ? (JSON.parse(unsqueeze(unb64(v), 60e6)) as Was) : null; } catch { return null; } };
let busy = false;
/** Changes how one import was read. Returns how many workouts changed. Doing it twice changes nothing the second time. */
export async function mend(key: string, to: Unit): Promise<number> {
  if (busy) return 0; busy = true;
  try {
    const list = get().sessions.filter((s) => s.from && keyOf(s) === key && s.unit !== to); if (!list.length) return 0;
    const was: Was = { key, to, unit: Object.fromEntries(list.map((s) => [s.id, s.unit ?? null])), w: Object.fromEntries(list.map((s) => [s.id, s.items.map((i) => i.sets.map((q) => q.w))])) };
    // The copy is on the phone before anything changes.
    await AsyncStorage.setItem(COPY, b64(squeeze(JSON.stringify(was))));
    let n = 0; set((s) => { const next = s.sessions.map((q) => { if (!q.from || keyOf(q) !== key || q.unit === to || !(q.id in was.w)) return q; n++; return reread([q], to)[0]; }); return { sessions: next, unitAsked: [...new Set([...s.unitAsked, key])] }; });
    await flush(); return n;
  } finally { busy = false; }
}
/** The import that was changed last, if it can still be put back. */
export async function mended(): Promise<string | null> { const c = await saved(); return c && get().sessions.some((s) => s.id in c.w && s.unit === c.to) ? c.key : null; }
/** Puts the old weights back. Sets added or removed since stay as they are. */
export async function unmend(): Promise<number> {
  if (busy) return 0; busy = true;
  try {
    const c = await saved(); if (!c) return 0; let n = 0;
    set((s) => ({ sessions: s.sessions.map((q) => { const old = c.w[q.id]; if (!old || !q.from || q.unit !== c.to) return q; n++; const { unit: _u, ...rest } = q; return { ...rest, ...(c.unit[q.id] ? { unit: c.unit[q.id]! } : {}), items: q.items.map((i, a) => ({ ...i, sets: i.sets.map((k, b) => (old[a]?.length === i.sets.length ? { ...k, w: old[a][b] } : k)) })) }; }) }));
    await AsyncStorage.removeItem(COPY); await flush(); return n;
  } finally { busy = false; }
}
/** Remembers the answer, so nobody is asked twice about the same import. */
export const itsRight = (key: string) => set((s) => ({ unitAsked: [...new Set([...s.unitAsked, key])] }));
