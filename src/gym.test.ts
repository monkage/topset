import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BY_ID, MUSCLE_LABEL, TRACKED } from './data/exercises';
import { buildDay, setsPerMuscle } from './engine';
import { GYMS, gymSplit, KIND_NAMES, kindFor, type Has } from './gym';
import { DEFAULTS } from './store';

const has = (id: string, easy = false): Has => { const g = GYMS.find((q) => q.id === id)!; return { gear: { ...DEFAULTS.settings.gear, barbell: !!g.rack, smith: !!g.smith }, floor: !!g.floor, easy }; };
const names = (kind: string, h: Has) => gymSplit(kind, h).workouts.flatMap((w) => w.slots.map((q) => q.ex));

test('every gym and every split gives workouts you can really do there', () => {
  for (const g of GYMS) for (const easy of [false, true]) for (const kind of KIND_NAMES) {
    const h = has(g.id, easy), r = gymSplit(kind, h), s = { ...DEFAULTS.settings, gear: h.gear };
    for (const w of r.workouts) {
      assert.ok(w.slots.length >= 6, `${g.id} ${kind} ${w.name}`);
      assert.equal(new Set(w.slots.map((q) => q.ex)).size, w.slots.length);
      for (const q of w.slots) assert.ok(BY_ID[q.ex] && h.gear[BY_ID[q.ex].gear], `${g.id}: ${q.ex}`);
      assert.deepEqual(buildDay(w.slots, s, 'gym', false).map((q) => q.ex), w.slots.map((q) => q.ex), 'nothing gets swapped out later');
    }
    for (const id of r.days) assert.ok(id === null || r.workouts.some((w) => w.id === id));
    // Every tracked muscle gets enough in a week, so the split page never calls a ready-made one light.
    const week = setsPerMuscle(r.days.flatMap((id) => r.workouts.find((w) => w.id === id)?.slots.map((q) => ({ ex: q.ex, n: q.sets })) ?? []));
    const light = TRACKED.filter((m) => (week[m] ?? 0) < 6).map((m) => `${MUSCLE_LABEL[m]} ${week[m] ?? 0}`);
    assert.deepEqual(light, [], `${g.id} ${kind} easy=${easy}`);
  }
});
test('the big lifts follow the gym', () => {
  const good = names('Push, pull, legs', has('goodlife')); for (const x of ['bb-bench', 'bb-ohp', 'deadlift', 'back-squat', 'bb-rdl']) assert.ok(good.includes(x), x);
  // A rack but nowhere to deadlift from the floor.
  const four = names('Push, pull, legs', has('fit4less')); assert.ok(four.includes('bb-bench') && four.includes('back-squat') && four.includes('bb-rdl') && !four.includes('deadlift'));
  const planet = names('Upper, lower', has('planet')); assert.ok(planet.includes('smith-squat') && planet.includes('db-bench') && planet.every((x) => BY_ID[x].gear !== 'barbell'));
  // Someone new keeps to dumbbells and machines, even with a rack.
  for (const k of KIND_NAMES) assert.ok(names(k, has('goodlife', true)).every((x) => BY_ID[x].gear !== 'barbell'));
});
test('heavy deadlifts are never on two days in a row, or twice a week', () => {
  for (const k of KIND_NAMES) { const r = gymSplit(k, has('goodlife')), d = r.days.filter((id) => r.workouts.find((w) => w.id === id)?.slots.some((q) => q.ex === 'deadlift')).length; assert.equal(d, 1, k); }
});
test('it sits next to what you already have', () => {
  const r = gymSplit('Push, pull, legs', has('goodlife'), 3, ['Push', 'pull ', 'Legs']); assert.deepEqual(r.workouts.map((w) => w.name), ['Push 2', 'Pull 2', 'Legs 2']);
  assert.deepEqual(gymSplit('Upper, lower', has('goodlife'), 4, ['Lower']).workouts.map((w) => w.name), ['Upper', 'Lower 2', 'Upper 2', 'Lower 3']);
  assert.equal(gymSplit('Full body', has('goodlife'), 2).days.filter(Boolean).length, 2); assert.equal(gymSplit('Full body', has('goodlife'), 2).workouts.length, 2);
  assert.equal(kindFor(3, ['Push', 'Pull', 'Legs']), 'Push, pull, legs'); assert.equal(kindFor(3, ['Workout A']), 'Full body'); assert.equal(kindFor(6, []), 'Push, pull, legs twice');
  for (const g of GYMS) assert.ok(!g.max || (g.max >= 50 && g.max <= 150));
});
test('adding it keeps the old split and workouts, now or from Monday', async () => {
  const S = await import('./store'); S.set({ ...DEFAULTS, ready: true }); S.addSplit('Full body', ['*', null, '*', null, '*', null, null]);
  const old = S.get(), h = has('goodlife'), r = gymSplit('Full body', h, 3, old.workouts.map((w) => w.name), 'a');
  S.addWeek(r, true); let q = S.get(); assert.equal(q.splitId, old.splitId); assert.deepEqual(q.split, old.split); assert.equal(q.splits.length, 2); assert.equal(q.nextSplit?.id, q.splits[1].id); assert.equal(q.splits[1].name, 'Full body 2'); assert.deepEqual(q.workouts.slice(0, old.workouts.length), old.workouts);
  S.turnWeek(q.nextSplit!.from + 1); assert.deepEqual(S.get().split, r.days);
  await new Promise((k) => setTimeout(k, 5)); S.addWeek(gymSplit('Upper, lower', h, 4, [], 'b'), false); q = S.get(); assert.equal(q.splits.length, 3); assert.equal(q.splitId, q.splits[2].id); assert.equal(q.nextSplit, null);
});
test('what comes next is always from the split in use', async () => {
  const S = await import('./store'), r = gymSplit('Push, pull, legs', has('goodlife'), 3, [], 'z'), base = { ...DEFAULTS, workouts: [...DEFAULTS.workouts, ...r.workouts], split: r.days }, did = (day: string) => [{ id: 'x', day, place: 'gym' as const, start: 1, end: 2, items: [] }];
  assert.equal(S.nextWorkout({ ...base, sessions: did('A') }).id, 'gz0'); assert.equal(S.nextWorkout({ ...base, sessions: did('gz0') }).id, 'gz1'); assert.equal(S.nextWorkout({ ...base, sessions: did('gz2') }).id, 'gz0'); assert.equal(S.nextWorkout({ ...base, sessions: [] }).id, 'gz0');
  assert.equal(S.nextWorkout({ ...base, split: null, sessions: did('A') }).id, 'B'); assert.equal(S.nextWorkout({ ...base, split: ['*', null, null, null, null, null, null], sessions: did('A') }).id, 'B');
});
