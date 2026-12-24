import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EXERCISES } from '../data/exercises';
import type { Session } from '../engine';
import { FIRST_TOP, MARK, NORM, areaOf, normFor, rankName, rankOf, ranked, scoreSet, stepOf, tierOf, waysUp, weightAt, type Who } from './rank';

const D = 86400000, T0 = Date.UTC(2026, 0, 5, 15), me: Who = { sex: 'm', body: [{ t: T0, lb: 180 }] };
let n = 0;
/** A push, pull and legs workout at a given share of an intermediate lifter. */
const day = (at: number, k: number, who = me): Session => ({ id: `s${n++}`, day: 'A', place: 'gym', start: T0 + at * D, end: T0 + at * D + 3600000, items: ['bb-bench', 'pulldown', 'back-squat'].map((ex) => ({ ex, target: 1, sets: [{ w: (normFor(ex, who.sex, weightAt(who, T0 + at * D)) * k) / (1 + 8 / 30), r: 8, left: 0 as const }] })) });
const days = (ks: number[], who = me) => ks.map((k, i) => day(i * 2, k, who));

test('forty steps that always get harder to reach', () => { assert.equal(MARK.length, 40); MARK.forEach((m, i) => { if (i) assert.ok(m > MARK[i - 1]); assert.equal(stepOf(m), i); }); assert.equal(rankName(0), 'Couch Escapee 1'); assert.equal(rankName(39), 'Titan 5'); });
/** Too different from gym to gym, or too small, to compare people by. */
const LOOSE = ['plate-press', 'plate-row', 'plate-shoulder', 'high-row', 'one-arm-row', 'pullover', 'straight-pulldown', 'db-step-up'];
test('every heavy lift in the gym counts, and nothing else does', () => {
  EXERCISES.filter((x) => x.kind === 'weight' && ['press', 'incline', 'overhead', 'row', 'pulldown', 'squat'].includes(x.pattern) && !x.id.startsWith('band') && !LOOSE.includes(x.id)).forEach((x) => assert.ok(ranked(x.id), x.id));
  Object.keys(NORM).forEach((id) => assert.ok(areaOf(id), id)); LOOSE.forEach((id) => assert.ok(!ranked(id), id)); assert.ok(!ranked('curl')); assert.ok(!ranked('plank'));
});
test('one real workout is enough for a rank, and it settles fast', () => {
  assert.equal(rankOf([], me).step, null);
  const arms: Session = { ...day(0, 1), items: [{ ex: 'curl', target: 1, sets: [{ w: 30, r: 10, left: 0 }] }] }; assert.equal(rankOf([arms], me).step, null);
  const one = rankOf(days([0.6]), me); assert.equal(rankName(one.step!), 'Newbie Gains 2'); assert.ok(one.ups[0].first);
  const push = { ...day(0, 0.8), items: day(0, 0.8).items.slice(0, 1) }, k = rankOf([push], me); assert.ok(k.step! > 0 && k.step! < rankOf(days([0.8]), me).step!); assert.deepEqual(k.need, { areas: ['pull', 'legs'] });
  const all = rankOf([push, day(2, 0.8)], me); assert.equal(all.step, rankOf(days([0.8]), me).step); assert.equal(all.ups.length, 2);
  // Going easy the first time does not hold anyone back for weeks.
  assert.equal(rankOf(days([0.4, 1.0]), me).step, stepOf(1.0));
});
test('a rank from the first workouts stops at Absolute Unit, however strong you are', () => { assert.equal(rankOf(days([1.7]), me).step, FIRST_TOP); assert.equal(rankOf(days([1.7, 1.7, 1.7]), me).step, FIRST_TOP); assert.equal(rankName(FIRST_TOP), 'Absolute Unit 5'); });
test('a new tier has to be proved in a second workout', () => {
  const a = days([0.7, 0.7, 0.7, 0.74]), k = rankOf(a, me); assert.equal(rankName(k.step!), 'Newbie Gains 5'); assert.ok(k.proving);
  const easy = rankOf([...a, day(20, 0.6)], me); assert.equal(rankName(easy.step!), 'Newbie Gains 5'); assert.ok(easy.proving);
  const again = rankOf([...a, day(20, 0.6), day(22, 0.74)], me); assert.equal(rankName(again.step!), 'Gym Rat 1'); assert.ok(!again.proving);
});
test('one tier at a time, and it never drops', () => {
  const k = rankOf(days([0.4, 0.4, 0.4, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2]), me); assert.equal(rankName(k.step!), 'Certified Chad 4');
  for (let i = 1; i < k.ups.length; i++) { assert.ok(k.ups[i].to > k.ups[i].from); assert.ok(tierOf(k.ups[i].to) - tierOf(k.ups[i].from) <= 1); }
  assert.equal(rankOf([...days([0.8, 0.8, 0.8]), day(90, 0.4), day(92, 0.4)], me).step, rankOf(days([0.8, 0.8, 0.8]), me).step);
});
test('a mistyped weight is ignored', () => { const a = days([0.6, 0.6, 0.6]), b = day(9, 0.6); b.items[0].sets.push({ w: 1500, r: 8, left: 0 }); assert.equal(rankOf([...a, b], me).step, rankOf(a, me).step); });
test('losing weight never lifts a rank', () => {
  const cut: Who = { sex: 'm', body: [{ t: T0, lb: 200 }, { t: T0 + 30 * D, lb: 160 }] }, a = days([0.6, 0.6, 0.6], cut), same = { ...a[0], id: 'z', start: T0 + 60 * D, end: T0 + 60 * D + 1 };
  assert.equal(rankOf([...a, same], cut).score, rankOf(a, cut).score);
});
test('fair for a smaller woman and a bigger man', () => {
  const w: Who = { sex: 'f', body: [{ t: T0, lb: 130 }] }; assert.equal(rankOf(days([0.8, 0.8, 0.8], w), w).step, rankOf(days([0.8, 0.8, 0.8]), me).step);
  assert.ok(Math.abs(normFor('bb-bench', 'f', 140) - 111) < 2); assert.ok(Math.abs(normFor('pulldown', 'f', 140) - 103) < 3); assert.ok(Math.abs(normFor('back-squat', 'f', 140) - 164) < 5);
});
test('moves without weight count, up to a point', () => {
  assert.ok(Math.abs(scoreSet('pull-up', { w: 0, r: 14, left: 0 }, 'm', 180) - 1) < 0.01); assert.ok(scoreSet('push-up', { w: 0, r: 200, left: 0 }, 'm', 180) < MARK[20]);
  for (const id of ['pull-up', 'push-up', 'air-squat', 'split-squat']) for (let r = 1; r < 90; r++) assert.ok(scoreSet(id, { w: 0, r: r + 1, left: 0 }, 'm', 180) >= scoreSet(id, { w: 0, r, left: 0 }, 'm', 180));
});
test('the suggested set really does reach the next level', () => {
  for (const v of [0.42, 0.6, 0.77, 0.95, 1.12, 1.31, 1.55]) {
    const a = days([v, v, v, v, v, v, v, v, v, v, v]), k = rankOf(a, me); if (k.proving) continue;
    for (const w of waysUp(k, me, () => 5, T0 + 40 * D)) { const s: Session = { id: 'w', day: 'A', place: 'gym', start: T0 + 40 * D, end: T0 + 40 * D, items: [{ ex: w.ex, target: 1, sets: [{ w: w.w, r: w.r, left: 0 }] }] }, up = rankOf([...a, s], me); assert.ok(up.step! > k.step! || up.proving, `${v} ${w.ex}`); }
  }
});
