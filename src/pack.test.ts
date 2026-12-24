import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { test } from 'node:test';
import type { Exercise } from './data/exercises';
import { authKey, lock, newSecret, pretty, tidy, unlock } from './lock';
import { addShare, b64, codeFrom, makeShare, readShare, shareFrom, shareText, squeeze, unb64, unsqueeze } from './pack';

const rnd = (n: number) => new Uint8Array(randomBytes(n));
const mine: Exercise = { id: 'cown', name: 'Landmine press', gear: 'barbell', pattern: 'press', main: ['chest'], also: [], size: 'big', kind: 'weight', step: 5, start: 45, home: false, cues: [] } as unknown as Exercise;
const s = { splits: [{ id: 's1', name: 'My PPL', days: ['a', null, 'b', null, 'a', null, null] }], workouts: [{ id: 'a', name: 'Push', color: 'red' as const, slots: [{ ex: 'db-bench', sets: 3 }, { ex: 'cown', sets: 4, pair: true }] }, { id: 'b', name: 'Pull', color: 'green' as const, slots: [{ ex: 'pulldown', sets: 3 }] }, { id: 'z', name: 'Other', color: 'blue' as const, slots: [{ ex: 'curl', sets: 3 }] }], custom: [mine] };

test('text survives the trip', () => { for (let n = 0; n < 50; n++) { const b = rnd(n); assert.deepEqual(unb64(b64(b)), b); } assert.equal(unsqueeze(squeeze('Benché 💪 ×'.repeat(500)), 1e5), 'Benché 💪 ×'.repeat(500)); assert.throws(() => unsqueeze(squeeze('a'.repeat(1e6)), 1e5)); });
test('a split can be handed over as text, even inside a chat message', () => {
  const q = makeShare(s, 's1')!; assert.equal(q.workouts.length, 2); assert.deepEqual(q.days, [0, null, 1, null, 0, null, null]);
  const text = shareText(q); assert.ok(text.length < 900, String(text.length)); assert.deepEqual(shareFrom(`Try mine bro:\n${text}\n\nPaste it in Topset`), q);
  assert.equal(shareFrom('hello'), null); assert.equal(shareFrom(text.slice(0, -9)), null);
});
test('saving a shared split changes nothing you had', () => {
  const q = makeShare(s, 's1')!, empty = { splits: [], workouts: [], custom: [] }, a = addShare(empty, q);
  assert.equal(a.workouts.length, 2); assert.equal(a.custom.length, 1); assert.equal(a.splits[0].days.filter(Boolean).length, 3); assert.ok(a.workouts.some((w) => w.id === a.splits[0].days[0]));
  const again = addShare(s, q); assert.equal(again.workouts.length, s.workouts.length); assert.equal(again.custom.length, 1); assert.equal(again.splits.length, 2); assert.notEqual(again.splits[1].name, 'My PPL'); assert.deepEqual(again.splits[1].days, s.splits[0].days);
  const clash = addShare({ ...empty, custom: [{ ...mine, name: 'Something else' }] }, q); assert.notEqual(clash.custom[1].id, 'cown'); assert.ok(clash.workouts[0].slots.some((k) => k.ex === clash.custom[1].id));
});
test('nonsense is not a split', () => { for (const q of [null, 4, {}, { v: 1 }, { v: 1, name: 'x', days: [9, null, null, null, null, null, null], workouts: [] }, { v: 1, name: 'x', days: [0, 0], workouts: [{ name: 'a', color: 'red', slots: [] }] }]) assert.equal(readShare(q), null); const q = readShare({ v: 1, name: 'x', days: [0, 5, 1.5, null, '*', null, null], workouts: [{ name: 'a', color: 'red', slots: [{ ex: 'nope', sets: 3 }, { ex: 'curl', sets: 3 }, { ex: '__proto__', sets: 3 }] }] })!; assert.deepEqual(q.days, [0, null, null, null, '*', null, null]); assert.equal(q.workouts[0].slots.length, 1); });
test('short codes are found', () => { assert.equal(codeFrom(' ab3k9xz '), 'AB3K9XZ'); assert.equal(codeFrom('hello'), null); });
test('a backup only opens with its own code', () => {
  const a = newSecret(rnd), b = newSecret(rnd), text = JSON.stringify({ app: 'topset', sessions: Array(900).fill({ w: 135, r: 8 }) }), l = lock(a, text, rnd);
  assert.equal(unlock(a, l), text); assert.throws(() => unlock(b, l), /another recovery code/); assert.throws(() => unlock(a, `${l.slice(0, -3)}AAA`)); assert.ok(!l.includes('topset')); assert.notEqual(l, lock(a, text, rnd));
  assert.equal(tidy(pretty(a).toLowerCase()), a); assert.equal(tidy('abc'), null); assert.equal(authKey(a).length, 43); assert.notEqual(authKey(a), authKey(b)); assert.ok(!authKey(a).includes(a));
});
