import assert from 'node:assert/strict';
import Module from 'node:module';
import { test } from 'node:test';

process.env.EXPO_PUBLIC_TOPSET_URL = 'http://127.0.0.1:1'; process.env.EXPO_PUBLIC_TOPSET_KEY = 'test';
const box = new Map<string, string>(), fake = { getItem: async (k: string) => box.get(k) ?? null, setItem: async (k: string, v: string) => { box.set(k, v); }, removeItem: async (k: string) => { box.delete(k); }, getAllKeys: async () => [...box.keys()], multiGet: async (l: string[]) => l.map((k) => [k, box.get(k) ?? null]) };
const load0 = (Module as unknown as { _load: (n: string, ...r: unknown[]) => unknown })._load;
(Module as unknown as { _load: unknown })._load = (n: string, ...r: unknown[]) => (n === '@react-native-async-storage/async-storage' ? { __esModule: true, default: fake } : n === 'react-native' ? { Platform: { OS: 'android' } } : load0(n, ...r));
const { next, readTally, setCounted, tally } = require('./tally') as typeof import('./tally'), S = require('./store') as typeof import('./store');
const D = 86400000, T0 = new Date(2026, 11, 26, 9).getTime(), sent: Record<string, unknown>[] = []; let up = true;
(globalThis as { fetch: unknown }).fetch = async (u: string, q: { body: string }) => { if (!up) throw new Error('offline'); assert.match(u, /count_me$/); sent.push(JSON.parse(q.body)); return { ok: true, status: 200, json: async () => 'ok' }; };
const begin = (agreed: number, sessions: unknown[] = []) => { box.clear(); sent.length = 0; up = true; S.set({ ...S.DEFAULTS, ready: true, agreed: { v: 5, at: agreed }, sessions: sessions as never }); };

test('a new person is counted once a day, and once as new', async () => {
  begin(T0); await Promise.all([tally('1.19.0', T0 + 1000), tally('1.19.0', T0 + 1000)]); await tally('1.19.0', T0 + 5 * 3600000); assert.deepEqual(sent, [{ p_new: true, p_week: true, p_back: null, p_phone: 'android', p_app: '1.19.0' }]);
  await tally('1.19.0', T0 + D); await tally('1.19.0', T0 + 2 * D); assert.deepEqual(sent.slice(1).map((q) => [q.p_new, q.p_week]), [[false, false], [false, true]]);
});
test('coming back the week after is said once, and only then', async () => {
  begin(T0); for (const d of [0, 3, 6, 8, 9, 12, 20]) await tally('1.19.0', T0 + d * D); assert.deepEqual(sent.map((q) => q.p_back), [null, null, null, 8, null, null, null]);
  begin(T0); for (const d of [0, 15]) await tally('1.19.0', T0 + d * D); assert.deepEqual(sent.map((q) => q.p_back), [null, null]);
});
test('somebody who already had Topset is not new', async () => {
  begin(T0 - 40 * D, [{ id: 'a', start: T0, items: [] }]); await tally('1.19.0', T0); await tally('1.19.0', T0 + 8 * D); assert.deepEqual(sent.map((q) => [q.p_new, q.p_back]), [[false, null], [false, null]]);
});
test('offline on the first day still counts as new later', async () => {
  begin(T0); up = false; await tally('1.19.0', T0 + 1000); assert.equal(sent.length, 0); up = true; await tally('1.19.0', T0 + 3 * D); assert.equal(sent.length, 1); assert.equal(sent[0].p_new, true);
});
test('switched off means nothing is sent, and nothing about the person ever is', async () => {
  begin(T0); await setCounted(false); await tally('1.19.0', T0); assert.equal(sent.length, 0); await setCounted(true); await tally('1.19.0', T0 + 60000); assert.deepEqual(Object.keys(sent[0]).sort(), ['p_app', 'p_back', 'p_new', 'p_phone', 'p_week']); assert.equal((await readTally()).off, false);
  begin(T0); S.set({ agreed: null }); await tally('1.19.0', T0); S.set({ agreed: { v: 5, at: T0 }, example: true }); await tally('1.19.0', T0); assert.equal(sent.length, 0); assert.equal(next({ off: true }, T0), null);
});
