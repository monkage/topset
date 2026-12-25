import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import type { Session } from './engine';
import Module from 'node:module';

// The phone's storage, as a plain list.
const box = new Map<string, string>(), fake = { getItem: async (k: string) => box.get(k) ?? null, setItem: async (k: string, v: string) => { box.set(k, v); }, removeItem: async (k: string) => { box.delete(k); }, getAllKeys: async () => [...box.keys()], multiGet: async (l: string[]) => l.map((k) => [k, box.get(k) ?? null]), multiSet: async (l: [string, string][]) => { l.forEach(([k, v]) => box.set(k, v)); }, multiRemove: async (l: string[]) => { l.forEach((k) => box.delete(k)); } };
const load0 = (Module as unknown as { _load: (n: string, ...r: unknown[]) => unknown })._load;
(Module as unknown as { _load: unknown })._load = (n: string, ...r: unknown[]) => (n === '@react-native-async-storage/async-storage' ? { __esModule: true, default: fake } : load0(n, ...r));
const { cardOf } = require('./card') as typeof import('./card');
const { batches, itsRight, lookAt, mend, mended, reread, suspect, toPlates, unmend } = require('./mend') as typeof import('./mend');
const { rankOf, rankName, tierOf } = require('./rank/rank') as typeof import('./rank/rank');
const { muscleRanks, balance } = require('./rank/muscle') as typeof import('./rank/muscle');
const S = require('./store') as typeof import('./store');
const { lift, PER, setUnits, unitsFor, unlift } = require('./units') as typeof import('./units');

const T0 = Date.UTC(2026, 6, 1, 17), D = 86400000, LB = unitsFor('US'), KG = { ...unitsFor('DE') }, WHO = { sex: 'm' as const, body: [{ t: T0, lb: 165 }] };
/** A half year of the lifts from a real export, with the numbers as they stand in the file. */
const LIFTS: [string, number, number][][] = [[['incline-db', 52.9109, 10], ['cable-row', 110.231, 12], ['lateral', 19.8416, 12]], [['bb-bench', 132.277, 4], ['bb-bench', 88.1849, 10], ['pulldown', 130.073, 10]], [['back-squat', 176.37, 8], ['leg-press', 220.462, 12]]];
const file = (n: number, as: (v: number) => number, batch?: string, unit?: 'lb' | 'kg'): Session[] => Array.from({ length: n }, (_, k) => ({ id: `in${k}${batch ?? ''}`, day: 'in:x', from: 'your file', ...(batch ? { batch } : {}), ...(unit ? { unit } : {}), place: 'gym' as const, start: T0 + k * 2 * D, end: T0 + k * 2 * D + 3600000, items: LIFTS[k % 3].map(([ex, w, r]) => ({ ex, target: 1, sets: [{ w: as(w), r, left: 1 as const }] })) }));
const own: Session = { id: 'mine', day: 'A', place: 'gym', start: T0 + 400 * D, end: T0 + 400 * D + 1, items: [{ ex: 'bb-bench', target: 1, sets: [{ w: 135, r: 5, left: 1 }] }] };
/** How 1.17 saved a kilo reading: turned into pounds and rounded. */
const old = (v: number) => { const lb = v * 2.20462, near = Math.round(lb / 2.5) * 2.5; return Math.abs(lb - near) <= 0.7 ? near : Math.round(lb * 10) / 10; };
const top = (l: Session[], ex: string) => Math.max(...l.flatMap((s) => s.items.filter((i) => i.ex === ex).flatMap((i) => i.sets.map((q) => q.w))));
beforeEach(() => { S.set({ ...S.DEFAULTS, ready: true, units: LB, body: WHO.body }); });
afterEach(() => S.set({ units: LB }));

test('pounds read as kilos: found, fixed, and the rank is real again', async () => {
  S.set({ units: KG, sessions: [...file(60, old), own] }); const b = batches(S.get().sessions); assert.equal(b.length, 1); assert.equal(b[0].list.length, 60); assert.equal(b[0].unit, null);
  assert.equal(tierOf(rankOf(b[0].list, WHO).step!), 7); assert.equal(suspect(b[0], WHO), 'lb'); const q = lookAt(b[0].list, 'lb')!; assert.equal(q.ex, 'bb-bench'); assert.equal(lift(q.then), 60);
  assert.equal(await mend('old', 'lb'), 60); const s = S.get().sessions; assert.deepEqual(['incline-db', 'cable-row', 'lateral', 'pulldown', 'back-squat', 'leg-press'].map((ex) => lift(top(s, ex))), [24, 50, 9, 59, 80, 100]);
  assert.deepEqual(s.find((x) => x.id === 'mine'), own); assert.equal(s[0].unit, 'lb'); assert.ok(tierOf(rankOf(s, WHO).step!) <= 4, rankName(rankOf(s, WHO).step!)); assert.equal(suspect(batches(s)[0], WHO), null);
});
test('kilos read as pounds: the other way round', async () => {
  const kilos = (v: number) => Math.round((v / PER) * 2) / 2; S.set({ units: KG, sessions: [...file(60, kilos), own] }); const b = batches(S.get().sessions)[0]; assert.equal(suspect(b, WHO), 'kg');
  assert.equal(await mend('old', 'kg'), 60); const s = S.get().sessions; assert.deepEqual(['incline-db', 'bb-bench', 'leg-press'].map((ex) => lift(top(s.filter((x) => x.from), ex))), [24, 60, 100]); assert.equal(top([s.find((x) => x.id === 'mine')!], 'bb-bench'), 135); assert.equal(s[0].unit, 'kg');
});
test('twice by accident changes nothing', async () => {
  S.set({ sessions: file(12, old) }); const [a, b] = await Promise.all([mend('old', 'lb'), mend('old', 'lb')]); assert.equal(a + b, 12); const once = JSON.stringify(S.get().sessions);
  assert.equal(await mend('old', 'lb'), 0); assert.equal(JSON.stringify(S.get().sessions), once); assert.deepEqual(reread(S.get().sessions, 'lb'), S.get().sessions);
});
test('undo puts every weight back, and the question is not asked again', async () => {
  const start = file(12, old), mine = { ...own }; S.set({ sessions: [...start, mine] }); assert.equal(await mended(), null); await mend('old', 'lb'); assert.equal(await mended(), 'old');
  assert.equal(await unmend(), 12); assert.deepEqual(S.get().sessions, [...start, mine]); assert.equal(await mended(), null); assert.equal(await unmend(), 0); assert.deepEqual(S.get().unitAsked, ['old']);
});
test('a set edited after the fix keeps its place when undone', async () => {
  S.set({ sessions: file(3, old) }); await mend('old', 'lb'); S.set((s) => ({ sessions: s.sessions.map((q, i) => (i ? q : { ...q, items: q.items.map((x, j) => (j ? x : { ...x, sets: [...x.sets, { w: 50, r: 5, left: 1 as const }] })) })) })); await unmend(); assert.equal(S.get().sessions[0].items[0].sets.length, 2); assert.equal(S.get().sessions[1].items[0].sets[0].w, file(3, old)[1].items[0].sets[0].w);
});
test('only the import that was wrong changes', async () => {
  const a = file(6, (v) => v, 'iA', 'lb'), b = file(6, old, 'iB', 'kg').map((s) => ({ ...s, start: s.start + D })); S.set({ sessions: [...a, ...b] }); assert.equal(await mend('iB', 'lb'), 6); assert.deepEqual(S.get().sessions.filter((s) => s.batch === 'iA'), a);
  assert.equal(S.takeOut('iB'), 6); assert.deepEqual(S.get().sessions, a);
});
test('real numbers are left alone', () => {
  assert.equal(suspect(batches(file(60, (v) => v))[0], WHO), null); assert.equal(suspect(batches(file(10, (v) => v / 2.2))[0], WHO), null);
  // A known pound file is never made lighter, however strong it looks.
  assert.equal(suspect(batches(file(60, old, 'x', 'lb'))[0], WHO), null);
});
test('the answer is remembered, new imports carry their unit and are not asked about', () => {
  S.set({ sessions: file(6, old) }); itsRight('old'); itsRight('old'); assert.deepEqual(S.get().unitAsked, ['old']); S.bringIn(file(2, (v) => v, undefined, 'lb').map((s) => ({ ...s, id: `n${s.id}` })), []); const b = batches(S.get().sessions); assert.equal(b.length, 2); assert.equal(b[1].unit, 'lb'); assert.ok(S.get().unitAsked.includes(b[1].key));
});
test('friends get the fixed numbers', async () => {
  S.set({ units: KG, sessions: file(60, old) }); const card = () => cardOf(S.get(), rankOf(S.get().sessions, WHO), { weights: true, split: false, fights: true }, T0 + 121 * D), a = card(); await mend('old', 'lb'); const b = card(); const w = (c: typeof a) => c.lifts.find((l) => /barbell bench/i.test(l.n))!.w!; assert.ok(w(a) > 280); assert.equal(lift(w(b)), 60); assert.ok(b.stats.strength < a.stats.strength);
});
test('converted weights land on sizes that exist', () => { setUnits(LB); assert.deepEqual([52.9, 119.05, 88.2, 6.6, 0].map(toPlates), [52.5, 120, 87.5, 7, 0]); setUnits(KG); assert.deepEqual([52.9109, 49.6, 88.2, 116.65 / PER].map((w) => lift(toPlates(w))), [24, 22.5, 40, 24]); });

test('each muscle gets a rank from its own lifts', () => {
  const l = file(60, (v) => v), at = T0 + 121 * D, m = muscleRanks(l, WHO, at), of = (k: string) => m.find((q) => q.m === k)!; assert.equal(of('chest').lifts[0].ex, 'incline-db'); assert.ok(of('chest').step !== null && of('upper-back').step !== null && of('quadriceps').step !== null); assert.equal(of('triceps').step, null); assert.equal(of('calves').step, null);
  assert.equal(of('chest').change, 0); assert.ok(of('chest').sets > 0); assert.ok(balance(m)); assert.ok(muscleRanks(l, WHO, at + 300 * D).find((q) => q.m === 'chest')!.old);
});
test('a trend follows strength, not a change of exercise', () => {
  const at = T0 + 160 * D, go = (f: (d: number) => [string, number][]) => Array.from({ length: 40 }, (_, k): Session => ({ id: `t${k}`, day: 'A', place: 'gym', start: T0 + k * 4 * D, end: T0 + k * 4 * D + 1, items: f(k * 4).map(([ex, w]) => ({ ex, target: 1, sets: [{ w, r: 8, left: 1 }] })) })), chest = (l: Session[]) => muscleRanks(l, WHO, at).find((q) => q.m === 'chest')!;
  assert.ok(chest(go((d) => [['bb-bench', 100 + d / 4]])).change! >= 12); assert.ok(chest(go((d) => [['bb-bench', 140 - d / 4]])).change! <= -10); assert.equal(chest(go((d) => (d < 80 ? [['bb-bench', 200]] : [['pec-deck', 60]]))).change, 0); assert.equal(chest(go(() => [['bb-bench', 100]])).change, 0);
});
