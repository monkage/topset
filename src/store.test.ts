import assert from 'node:assert/strict';
import Module from 'node:module';
import { test } from 'node:test';

// The phone's storage, as a plain list that can be made to fail.
const box = new Map<string, string>(); let lose = '';
const fake = { getItem: async (k: string) => box.get(k) ?? null, setItem: async (k: string, v: string) => { if (k !== lose) box.set(k, v); }, removeItem: async (k: string) => { box.delete(k); }, getAllKeys: async () => [...box.keys()], multiGet: async (l: string[]) => l.map((k) => [k, box.get(k) ?? null]), multiRemove: async (l: string[]) => l.forEach((k) => box.delete(k)) };
const load0 = (Module as unknown as { _load: (n: string, ...r: unknown[]) => unknown })._load;
(Module as unknown as { _load: unknown })._load = (n: string, ...r: unknown[]) => (n === '@react-native-async-storage/async-storage' ? { __esModule: true, default: fake } : load0(n, ...r));
const S = require('./store') as typeof import('./store');
const ses = (i: number, t: number) => ({ id: `s${i}`, day: 'A', place: 'gym' as const, start: t, end: t + 1, items: [{ ex: 'curl', target: 1, sets: [{ w: 20, r: 8, left: 1 as const }] }] });
const D = 86400000, T0 = Date.UTC(2026, 9, 5, 15), part = () => [...box.keys()].filter((k) => /\.s\./.test(k) && !k.startsWith('topset.safe'));

test('a piece that goes missing is found again in the safety copy', async () => {
  await S.load(undefined, '1.0.0'); S.set({ sessions: [ses(1, T0), ses(2, T0 + 120 * D)], setUp: true }); await S.flush(); assert.equal(part().length, 2);
  await S.load(undefined, '1.1.0'); const copies = await S.safeCopies(); assert.deepEqual(copies.map((c) => [c.k, c.n]), [['update', 2], ['day', 2]]); assert.equal(copies[0].v, '1.0.0');
  box.delete(part()[0]); await S.load(undefined, '1.1.0'); assert.equal(S.get().sessions.length, 2);
  box.set(part()[0], '{broken'); await S.load(undefined, '1.1.0'); assert.equal(S.get().sessions.length, 2);
});
test('going back puts the old workouts in, and can be undone', async () => {
  S.set({ sessions: [] }); await S.flush(); assert.equal(await S.goBack('update'), 2); assert.equal(S.get().sessions.length, 2); S.undoRestore(); assert.equal(S.get().sessions.length, 0); await S.goBack('update');
});
test('an empty app never replaces a copy that has workouts', async () => { const at = Date.now() + 3 * D; S.set({ sessions: [] }); await S.flush(); await S.safeguard('1.1.0', at); assert.equal((await S.safeCopies()).find((c) => c.k === 'day')!.n, 2); await S.goBack('day'); await S.flush(); });
test('a save that quietly fails is noticed', async () => { lose = part()[0] ?? 'x'; const key = lose; S.set((s) => ({ sessions: s.sessions.map((q) => ({ ...q, note: 'hi' })) })); await S.flush(); assert.equal(S.get().trouble, 'write'); lose = ''; S.set({ gymName: 'x' }); await S.flush(); assert.equal(S.get().trouble, null); assert.ok(box.get(key)!.includes('hi')); });
test('changing splits never breaks a streak', async () => {
  const E = require('./engine') as typeof import('./engine'), mon = E.startOfWeek(T0), now = mon + 28 * D + 3600000; S.set({ weekGoal: 3, aims: [], splits: [], splitId: null, split: null });
  const l = [0, 1, 2, 3].flatMap((w) => [0, 2, 4].map((d) => ses(w * 10 + d, mon + (w * 7 + d) * D + 9 * 3600000))); S.set({ sessions: l }); assert.equal(E.weekStreak(l, 3, now, S.get().aims), 4);
  S.addSplit('Six', ['A', 'A', 'A', 'A', 'A', 'A', null]); assert.equal(S.get().weekGoal, 6); assert.equal(E.weekStreak(l, 6, now, S.get().aims.map((a) => ({ ...a, t: a.t && now }))), 4); assert.equal(E.weekStreak(l, 6, now, []), 0);
  S.pickSplit(null); S.addSplit('Two', ['A', null, 'A', null, null, null, null]); const two = S.get().splitId!; S.pickSplit(S.get().splits[0].id); S.planSplit(two); assert.equal(S.get().splitId, S.get().splits[0].id); S.turnWeek(); assert.equal(S.get().splitId, S.get().splits[0].id); S.turnWeek(Date.now() + 8 * D); assert.equal(S.get().splitId, two); assert.equal(S.get().nextSplit, null);
});
test('a wrong import comes out again, and nothing else does', () => {
  const x = { id: 'my-dip9', name: 'Odd lift', gear: 'machine' as const, pattern: 'core' as const, main: [], also: [], size: 'small' as const, kind: 'weight' as const, step: 5, start: 5, home: false, cues: [] };
  S.set({ sessions: [ses(1, T0)], custom: [], cardio: [{ id: 'c1', t: T0, kind: 'walk', min: 20 }] });
  S.bringIn([{ ...ses(5, T0 + D), from: 'your file', items: [{ ex: 'my-dip9', target: 1, sets: [{ w: 20, r: 8, left: 1 as const }] }] }], [x], null, [{ id: 'in1', t: T0 + D, kind: 'run', min: 20 }]); assert.equal(S.get().sessions.length, 2); assert.equal(S.get().cardio.length, 2);
  assert.equal(S.takeOut(), 1); assert.deepEqual(S.get().sessions.map((q) => q.id), ['s1']); assert.equal(S.get().custom.length, 0); assert.deepEqual(S.get().cardio.map((q) => q.id), ['c1']);
  S.undoRestore(); assert.equal(S.get().sessions.length, 2); assert.equal(S.takeOut(), 1); assert.equal(S.takeOut(), 0);
});
