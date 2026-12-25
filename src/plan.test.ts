import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BY_ID, DEFAULT_PLAN, EXERCISES, TEMPLATES } from './data/exercises';
import { buildDay, minutesFor, suggest } from './engine';
import { bmi } from './food';
import { BLANK, bigStep, easyDays, firstWeights, fitTime, planFor, type Answers } from './plan';
import { DEFAULTS } from './store';

const all = function* (): Generator<Answers> {
  for (const aim of ['strong', 'muscle', 'lean', 'fit', null] as const) for (const level of ['new', 'some', 'years', null] as const) for (const now of [0, 2, 4, 6, null] as const) for (const days of [2, 3, 4, 5, 6]) for (const [sex, age, cm, lb] of [['m', 20, 178, 170], ['f', 34, 163, 140], ['m', 15, 170, 130], ['f', 70, 155, 120], ['f', 25, 175, 115], [null, null, null, null]] as const) yield { ...BLANK, aim, level, now, days, sex, age, cm, lb, minutes: 45, steps: 5500 };
};
test('every mix of answers gives a sensible plan', () => {
  let n = 0;
  for (const a of all()) {
    const p = planFor(a); n++;
    assert.ok(p.big.lo >= 5 && p.big.lo < p.big.hi && p.big.hi <= 15 && p.rest >= 60 && p.rest <= 180);
    assert.ok(p.scale >= 0.4 && p.scale <= 2);
    assert.ok(p.why.length >= 3 && p.why.every((w) => w.h && w.p && !/undefined|null|NaN/.test(w.h + w.p)));
    if (!a.sex) { assert.equal(p.me, null); assert.equal(p.food, null); }
  }
  assert.ok(n > 2000);
});
test('nobody under 18 gets a calorie target, a weight-loss goal or sets of five', () => {
  for (const a of all()) if (a.age && a.age < 18) { const p = planFor(a); assert.equal(p.food, null); assert.equal(p.me!.goal, 'keep'); assert.ok(p.big.lo >= 8); assert.ok(!p.why.some((w) => /\d calories/.test(w.h))); }
});
test('someone already light is never put on a deficit', () => {
  for (const a of all()) if (a.lb && a.age! >= 18 && bmi(a.cm!, a.lb) < 18.5) assert.notEqual(planFor(a).food!.goal, 'lose');
});
test('first weights stay careful and can really be loaded', () => {
  const me = (p: Partial<Answers>) => ({ ...BLANK, sex: 'm' as const, age: 20, cm: 178, lb: 170, ...p });
  assert.equal(firstWeights(me({ level: 'new' })), 1);
  assert.ok(firstWeights(me({ sex: 'f', level: 'new' })) < 0.8);
  assert.ok(firstWeights(me({ level: 'years', now: 0 })) < firstWeights(me({ level: 'years', now: 4 })), 'lighter after a break');
  for (const a of all()) for (const x of EXERCISES) {
    if (x.kind !== 'weight') continue;
    const g = suggest(x, [], { ...DEFAULTS.settings, scale: planFor(a).scale }, 'gym');
    assert.ok(g.w > 0 && g.w % 2.5 === 0, `${x.id} ${g.w}`); assert.ok(g.w <= Math.max(x.start * 2, 45)); if (x.gear === 'barbell' && x.size === 'big') assert.ok(g.w >= 45);
  }
});
test('workouts fit the time, keep the big lifts and never get tiny', () => {
  for (const slots of [DEFAULT_PLAN.A, DEFAULT_PLAN.B, ...TEMPLATES.map((q) => q.slots)]) for (const min of [30, 45, 60]) for (const rest of [90, 120, 180]) {
    const out = fitTime(slots, min, rest);
    assert.ok(out.length >= 3); assert.ok(minutesFor(out, rest) <= min || out.length === 3);
    if (out.some((q) => BY_ID[q.ex].size === 'small') && out.length > 3) assert.equal(out.filter((q) => BY_ID[q.ex].size === 'big').length, slots.filter((q) => BY_ID[q.ex].size === 'big').length);
  }
  assert.deepEqual(fitTime(DEFAULT_PLAN.A, 0, 90), DEFAULT_PLAN.A);
});
test('the days it suggests never come with a warning', () => {
  for (const now of [0, 2, 4, 6, null] as const) for (const level of ['new', 'some', 'years', null] as const) { const q = { now, level }; assert.equal(bigStep({ ...q, days: easyDays(q) }), false); }
  assert.equal(bigStep({ now: 0, level: 'new', days: 5 }), true);
});
test('the suggested days are a step up from now, not a leap', () => {
  assert.equal(easyDays({ now: 0, level: 'new' }), 2); assert.equal(easyDays({ now: 2, level: 'new' }), 3); assert.equal(easyDays({ now: 6, level: 'years' }), 5); assert.equal(easyDays({ now: null, level: null }), 3);
});

test('with a rack the big lifts are barbell lifts, for the same muscles', () => {
  const { DEFAULT_WORKOUTS, racked } = require('./data/exercises') as typeof import('./data/exercises'), S = { ...DEFAULTS.settings, gear: { ...DEFAULTS.settings.gear, barbell: true } };
  const ids = (n: string) => racked([...TEMPLATES, ...DEFAULT_WORKOUTS].find((q) => q.name === n)!.slots).map((q) => q.ex);
  assert.deepEqual(ids('Push').slice(0, 3), ['bb-bench', 'bb-ohp', 'incline-db']); assert.ok(ids('Pull').includes('bb-row')); assert.deepEqual(ids('Legs').slice(0, 2), ['back-squat', 'bb-rdl']); assert.deepEqual(ids('Lower').slice(0, 3), ['back-squat', 'bb-rdl', 'leg-press']); assert.deepEqual(ids('Workout A').slice(0, 4), ['back-squat', 'bb-bench', 'pulldown', 'bb-rdl']); assert.ok(ids('Workout B').includes('leg-press'));
  for (const w of [...TEMPLATES, ...DEFAULT_WORKOUTS]) { const r = racked(w.slots); assert.equal(r.length, w.slots.length); assert.equal(new Set(r.map((q) => q.ex)).size, r.length); assert.deepEqual(racked(r), r); assert.equal(buildDay(r, S, 'gym', false).length, r.length); r.forEach((q, i) => { assert.equal(q.sets, w.slots[i].sets); assert.ok(BY_ID[q.ex].main.some((m) => BY_ID[w.slots[i].ex].main.includes(m)), q.ex); }); }
  // Without a rack nothing breaks: the day falls back to what is there.
  for (const w of TEMPLATES) assert.ok(buildDay(racked(w.slots), DEFAULTS.settings, 'gym', false).every((q) => BY_ID[q.ex].gear !== 'barbell'));
  // Something already in the workout is never doubled.
  assert.deepEqual(racked([{ ex: 'bb-bench', sets: 3 }, { ex: 'db-bench', sets: 2 }]).map((q) => q.ex), ['bb-bench', 'db-bench']);
});
