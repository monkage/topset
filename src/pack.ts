import { deflateSync, Inflate, strFromU8, strToU8 } from 'fflate';
import { bool, color, custom, list, num, obj, one, orNull, str, when, type Check } from './backup';
import { BY_ID, type Color, type Exercise, type Slot } from './data/exercises';
import type { AppState } from './store';

// ---------- Bytes and text
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export function b64(b: Uint8Array): string {
  const out: string[] = [];
  for (let i = 0; i < b.length; i += 3) { const n = (b[i] << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0); out.push(A[n >> 18] + A[(n >> 12) & 63] + (i + 1 < b.length ? A[(n >> 6) & 63] : '') + (i + 2 < b.length ? A[n & 63] : '')); }
  return out.join('');
}
const BACK = new Map([...A].map((c, i) => [c, i]));
export function unb64(t: string): Uint8Array {
  const n = Math.floor((t.length * 3) / 4), out = new Uint8Array(n); let o = 0;
  for (let i = 0; i < t.length; i += 4) { const q = [0, 1, 2, 3].map((k) => (i + k < t.length ? BACK.get(t[i + k]) ?? -1 : 0)); if (q.includes(-1)) throw new Error('bad text'); const v = (q[0] << 18) | (q[1] << 12) | (q[2] << 6) | q[3]; if (o < n) out[o++] = v >> 16; if (o < n) out[o++] = (v >> 8) & 255; if (o < n) out[o++] = v & 255; }
  return out;
}
export const squeeze = (text: string) => deflateSync(strToU8(text), { level: text.length > 400000 ? 3 : 6 });
/** Opens squeezed text. Never makes more than `max` bytes, whatever the file claims. */
export function unsqueeze(b: Uint8Array, max: number): string {
  const bits: Uint8Array[] = []; let n = 0;
  new Inflate((d) => { n += d.length; if (n > max) throw new Error('too big'); bits.push(d); }).push(b, true);
  const all = new Uint8Array(n); let at = 0; for (const d of bits) { all.set(d, at); at += d.length; }
  return strFromU8(all);
}

// ---------- A split you can hand to someone
export interface ShareWorkout { name: string; color: Color; slots: Slot[] }
/** Days hold the number of a workout, '*' for next in turn, or null for rest. */
export interface ShareSplit { v: 1; name: string; days: (number | '*' | null)[]; workouts: ShareWorkout[]; custom: Exercise[] }
export function makeShare(s: Pick<AppState, 'splits' | 'workouts' | 'custom'>, id: string): ShareSplit | null {
  const q = s.splits.find((k) => k.id === id); if (!q) return null;
  const used = q.days.includes('*') ? s.workouts : s.workouts.filter((w) => q.days.includes(w.id));
  const days = q.days.map((d) => { if (d === null || d === '*') return d; const i = used.findIndex((w) => w.id === d); return i < 0 ? null : i; });
  const mine = new Set(used.flatMap((w) => w.slots.map((k) => k.ex)));
  return { v: 1, name: q.name.trim() || 'My split', days, workouts: used.map((w) => ({ name: w.name, color: w.color, slots: w.slots.map((k) => ({ ex: k.ex, sets: k.sets, ...(k.pair ? { pair: true } : {}) })) })), custom: s.custom.filter((x) => mine.has(x.id)) };
}
/** Only lets sensible splits through, wherever they came from. */
export function readShare(raw: unknown): ShareSplit | null {
  const own = list(custom, 60)((raw as { custom?: unknown } | null)?.custom) ?? [], ids = new Set(own.map((x) => x.id));
  const slot: Check<Slot> = obj<Slot>({ ex: when(str(80), (e) => ids.has(e) || Object.hasOwn(BY_ID, e)), sets: num(1, 20) }, { pair: bool });
  const r = obj<Omit<ShareSplit, 'custom'>>({ v: one(1 as const), name: str(24), days: when(list(orNull((v: unknown) => (v === '*' ? '*' : num(0, 40)(v)) as number | '*' | undefined) as Check<number | '*' | null>, 7), (d) => d.length === 7), workouts: list(obj<ShareWorkout>({ name: str(40), color, slots: list(slot, 40) }, {}), 30) }, {})(raw);
  if (!r || !r.workouts.length || !r.days.some((d) => d !== null)) return null;
  return { ...r, days: r.days.map((d) => (typeof d === 'number' && (!Number.isInteger(d) || d >= r.workouts.length) ? null : d)), custom: own };
}
const HEAD = 'TOPSET.';
/** The whole split as text, for when there is no server or no signal. */
export const shareText = (q: ShareSplit) => HEAD + b64(squeeze(JSON.stringify(q)));
/** Finds a split in anything pasted, like a whole chat message. */
export function shareFrom(text: string): ShareSplit | null {
  const m = /TOPSET\.([A-Za-z0-9_-]{20,60000})/.exec(text.replace(/[\s\u200b]+(?=[A-Za-z0-9_-]{30,})/g, '')); if (!m) return null;
  try { return readShare(JSON.parse(unsqueeze(unb64(m[1]), 200000))); } catch { return null; }
}
/** A seven letter code from the server, if that is what was typed. */
export const codeFrom = (text: string): string | null => { const q = /(?:^|\s)([2-9A-HJ-NP-Za-hj-np-z]{7})(?:\s|$|\.|,)/.exec(text.trim()); return q ? q[1].toUpperCase() : null; };

const same = (a: Slot[], b: Slot[]) => a.length === b.length && a.every((q, i) => q.ex === b[i].ex && q.sets === b[i].sets && !!q.pair === !!b[i].pair);
/** Adds a shared split to what is already there, and uses workouts you already have when they are the same. Nothing of yours changes. */
export function addShare(s: Pick<AppState, 'splits' | 'workouts' | 'custom'>, q: ShareSplit, now = Date.now(), by?: string | null): { workouts: AppState['workouts']; custom: Exercise[]; splits: AppState['splits']; id: string } {
  const k = now.toString(36), swap = new Map<string, string>(), fresh: Exercise[] = [];
  q.custom.forEach((x, i) => { const have = s.custom.find((c) => c.name.trim().toLowerCase() === x.name.trim().toLowerCase() && c.gear === x.gear); if (have) swap.set(x.id, have.id); else if (Object.hasOwn(BY_ID, x.id) || s.custom.some((c) => c.id === x.id)) { const id = `c${k}${i}`; swap.set(x.id, id); fresh.push({ ...x, id }); } else fresh.push(x); });
  const made: AppState['workouts'] = [], ids = q.workouts.map((w, i) => {
    const slots = w.slots.map((o) => ({ ...o, ex: swap.get(o.ex) ?? o.ex })), have = [...s.workouts, ...made].find((o) => o.name.trim().toLowerCase() === w.name.trim().toLowerCase() && same(o.slots, slots)); if (have) return have.id;
    const id = `k${k}${i}`; made.push({ id, name: w.name.trim() || 'Workout', color: w.color, slots }); return id;
  });
  const id = `s${k}`, names = new Set(s.splits.map((o) => o.name)); let name = q.name.trim() || 'My split'; if (names.has(name) && by) name = `${by}'s split`.slice(0, 24); for (let i = 2; names.has(name); i++) name = `${(by ? `${by}'s split` : q.name.trim()).slice(0, 20)} ${i}`;
  return { workouts: [...s.workouts, ...made], custom: [...s.custom, ...fresh], splits: [...s.splits, { id, name, days: q.days.map((d) => (typeof d === 'number' ? ids[d] : d)) }], id };
}
