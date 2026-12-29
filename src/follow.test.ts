import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Slot } from './data/exercises';
import { follow } from './follow';
import { DEFAULTS, type Active } from './store';

const list: Slot[] = [{ ex: 'smith-squat', sets: 3 }, { ex: 'db-bench', sets: 3 }, { ex: 'curl', sets: 2 }], done = { w: 100, r: 8, left: 1 as const };
const run = (at = 0, sets: number[] = [0, 0, 0]): Active => ({ id: 'w1', day: 'A', place: 'gym', start: 1, end: 0, at, restEnd: 0, items: list.map((q, i) => ({ ex: q.ex, target: q.sets, sets: Array(sets[i]).fill(done) })) });
const to = (ex: string) => list.map((q) => (q.ex === 'smith-squat' ? { ...q, ex } : q)), yes = () => true, names = (a: Active) => a.items.map((q) => q.ex);

test('replacing an exercise on the list replaces it in the workout that is running', () => {
  assert.deepEqual(names(follow(run(), list, to('hack-squat'), yes)), ['hack-squat', 'db-bench', 'curl']);
  const b = follow(run(1, [3, 1, 0]), list, to('hack-squat'), yes); assert.deepEqual(names(b), ['smith-squat', 'db-bench', 'curl'], 'finished sets stay what they were'); assert.equal(b.at, 1);
  const c = follow(run(0, [2, 0, 0]), list, to('hack-squat'), yes); assert.deepEqual(c.items.slice(0, 2).map((q) => [q.ex, q.target, q.sets.length]), [['smith-squat', 2, 2], ['hack-squat', 1, 0]]); assert.equal(c.at, 1);
  const d = follow(run(2, [2, 0, 0]), list, to('hack-squat'), yes); assert.equal(d.items[d.at].ex, 'curl', 'the page stays where it was');
  const e = run(); assert.equal(follow(e, list, to('hack-squat'), () => false), e, 'not something this place has'); assert.equal(follow(e, list, list, yes), e);
});
test('adding, removing and set counts carry over too', () => {
  assert.deepEqual(names(follow(run(), list, [...list, { ex: 'lateral', sets: 3 }], yes)), ['smith-squat', 'db-bench', 'curl', 'lateral']);
  const b = follow(run(2), list, list.slice(1), yes); assert.deepEqual(names(b), ['db-bench', 'curl']); assert.equal(b.items[b.at].ex, 'curl');
  assert.equal(follow(run(0, [1, 0, 0]), list, list.slice(1), yes).items.length, 3, 'nothing with sets in it disappears');
  const one = { ...run(), items: run().items.slice(0, 1) }; assert.equal(follow(one, list, list.slice(1), yes).items.length, 1, 'never an empty workout');
  const more = list.map((q, i) => (i ? q : { ...q, sets: 1 })); assert.equal(follow(run(0, [2, 0, 0]), list, more, yes).items[0].target, 2); assert.equal(follow(run(), list, more, yes).items[0].target, 1);
  assert.equal(follow(run(), list, [list[1], list[0], list[2]], yes).items.length, 3);
});
test('the app does this by itself when the list changes, only for the same workout', async () => {
  const S = await import('./store'); S.set({ ...DEFAULTS, ready: true, workouts: [{ id: 'A', name: 'A', color: 'blue', slots: list }, { id: 'B', name: 'B', color: 'red', slots: list }], active: run() });
  S.patchWorkout('B', { slots: to('hack-squat') }); assert.equal(S.get().active?.items[0].ex, 'smith-squat');
  S.patchWorkout('A', { slots: to('hack-squat') }); assert.equal(S.get().active?.items[0].ex, 'hack-squat'); assert.equal(S.get().workouts[0].slots[0].ex, 'hack-squat');
  S.patchWorkout('A', { name: 'Legs' }); assert.equal(S.get().active?.items[0].ex, 'hack-squat');
});
