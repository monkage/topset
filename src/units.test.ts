import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { BY_ID } from './data/exercises';
import { goalState, medals, nextSet, platesPerSide, suggest, toCsv, tuned, warmups, type Session } from './engine';
import { firstUnits, DEFAULTS } from './store';
import { build, readText, matches, guessUnit } from './bring';
import { rankOf } from './rank/rank';
import { bodyText, body, far, lift, liftText, PER, setUnits, tallText, unbody, unfar, unitsFor, unlift, tape, untape } from './units';

const LB = unitsFor('US'), KG = unitsFor('DE'), T0 = Date.UTC(2026, 10, 2, 17), D = 86400000, S = DEFAULTS.settings;
const ses = (n: number, ex: string, w: number, r: number, sets = 3, from?: string): Session => ({ id: `s${n}`, day: 'A', from, place: 'gym', start: T0 + n * D, end: T0 + n * D + 3600000, items: [{ ex, target: sets, sets: Array.from({ length: sets }, () => ({ w, r, left: 1 as const })) }] });
afterEach(() => setUnits(LB));
test('what each country starts with', () => { assert.deepEqual(unitsFor('GB'), { lift: 'kg', body: 'kg', tall: 'ft', far: 'mi' }); assert.equal(unitsFor('CA').lift, 'lb'); assert.equal(unitsFor('CA').far, 'km'); assert.deepEqual(unitsFor('PK'), { lift: 'kg', body: 'kg', tall: 'cm', far: 'km' }); assert.equal(unitsFor(null).lift, 'lb'); });
test('every kilo weight a gym has survives being saved and shown again', () => { setUnits(KG); for (let k = 0.25; k <= 400; k += 0.25) assert.equal(lift(unlift(k)), k); for (let k = 30; k < 200; k += 0.1) { const v = Math.round(k * 10) / 10; assert.equal(body(unbody(v)), v); } for (let c = 20; c < 200; c += 0.5) assert.equal(tape(untape(c)), c); });
test('reading it the way people say it', () => { setUnits({ lift: 'kg', body: 'st', tall: 'ft', far: 'mi' }); assert.equal(liftText(unlift(22.5)), '22.5 kg'); assert.equal(bodyText(170), '12 st 2'); assert.equal(bodyText(167.96), '12 st 0'); assert.equal(tallText(178), '5 ft 10 in'); assert.equal(far(unfar(3.1)), 3.1); setUnits(LB); assert.equal(liftText(52.9109), '52.9 lb'); assert.equal(liftText(135), '135 lb'); });
test('suggestions go up in steps a kilo gym has', () => {
  setUnits(KG); const s = (ex: string, k: number, r: number) => suggest(BY_ID[ex], [ses(0, ex, unlift(k), r)], S, 'gym', T0 + 2 * D);
  assert.equal(lift(s('bb-bench', 60, 10).w), 62.5); assert.match(s('bb-bench', 60, 10).why, /at 60 kg, so try 2\.5 more/); assert.equal(lift(s('incline-db', 24, 10).w), 26); assert.equal(lift(s('leg-press', 100, 10).w), 105); assert.equal(lift(s('bb-bench', 60, 9).w), 60);
  // History from the other unit lands on a weight that exists.
  assert.equal(lift(suggest(BY_ID['bb-bench'], [ses(0, 'bb-bench', 135, 9)], S, 'gym', T0 + 2 * D).w), 60);
  assert.equal(lift(suggest(BY_ID['bb-bench'], [], S, 'gym', T0).w) % 2.5, 0); assert.ok(lift(suggest(BY_ID['bb-ohp'], [], { ...S, scale: 0.4 }, 'gym', T0).w) >= 20);
});
test('no number in kilo mode ever says lb', () => {
  setUnits(KG); for (const r of [3, 5, 6, 7, 8, 9, 10, 12, 15]) for (const n of [1, 2, 4, 6]) for (const ex of ['bb-bench', 'incline-db', 'leg-press', 'cable-row', 'lateral']) for (const gap of [2, 20, 100]) { const h = Array.from({ length: n }, (_, i) => ses(i, ex, unlift(20), r)), g = suggest(BY_ID[ex], h, S, 'gym', T0 + (n - 1 + gap) * D); assert.doesNotMatch(g.why, /\blb\b|\d\.\d{3}/, g.why); assert.ok(Math.abs(lift(g.w) * 4 - Math.round(lift(g.w) * 4)) < 1e-9, `${lift(g.w)}`); }
});
test('the next set and the warm-up are in real weights too', () => {
  setUnits(KG); const x = tuned(BY_ID['bb-bench'], S, 'gym'); assert.equal(tuned(x, S, 'gym').step, 2.5); const g = suggest(x, [ses(0, 'bb-bench', unlift(60), 9)], S, 'gym', T0 + 2 * D);
  assert.equal(lift(nextSet(x, [{ w: unlift(60), r: 5, left: 0 }], g, S, 'gym').w) % 2.5, 0); assert.equal(nextSet(x, [{ w: unlift(60), r: 9, left: 1 }], g, S, 'gym').w, unlift(60));
  assert.deepEqual(warmups(x, unlift(60)).map((q) => lift(q.w)), [30, 45]); assert.deepEqual(platesPerSide(100, 20), [25, 15]); assert.deepEqual(platesPerSide(62.5, 20), [20, 1.25]); setUnits(LB); assert.deepEqual(platesPerSide(225, 45), [45, 45]);
});
test('a jump picked for kilos leaves the pounds one alone', () => { const s = { ...S, per: { curl: { step: 2.5, kg: 1 } } }; assert.equal(tuned(BY_ID.curl, s, 'gym').step, 2.5); setUnits(KG); assert.equal(tuned(BY_ID.curl, s, 'gym').step, 1); });
test('plate medals count in kilos', () => { setUnits(KG); const m = medals([ses(0, 'bb-bench', unlift(60), 5)], 3).find((q) => q.id === 'bench135')!; assert.ok(m.at); assert.equal(m.face, '60'); assert.equal(m.how, 'Bench 60 kg for 5'); setUnits(LB); assert.equal(medals([ses(0, 'bb-bench', 130, 5)], 3).find((q) => q.id === 'bench135')!.at, undefined); assert.equal(medals([], 3).find((q) => q.id === 'bench135')!.how, 'Bench 135 lb for 5'); });
test('goals, the rank and the export', () => {
  const h = [ses(0, 'bb-bench', 60 * PER, 5)]; setUnits(KG); assert.ok(goalState({ ex: 'bb-bench', lb: unlift(60), reps: 5, t: 0, from: 100 }, h).done); assert.match(toCsv(h, () => 'A'), /Weight \(kg\)[\s\S]*,60,5,/);
  const who = { sex: 'm' as const, body: [{ t: 0, lb: 180 }] }, a = rankOf(h, who); setUnits(LB); assert.deepEqual(rankOf(h, who), a);
});
test('kilos come in exactly in kilo mode, and an export reads back the same', () => {
  setUnits(KG); const text = 'Date,Exercise Name,Set Order,Weight,Reps\n13/10/2025,Incline Dumbbell Bench Press,0,52.9109,10\n13/10/2025,Tricep Pushdown,0,119.05,12\n13/10/2025,Bench Press,0,88.1849,10', f = readText(text)!, b = build(f, 'lb', Object.fromEntries(matches(f.rows).map((q) => [q.name, q.ex])), []);
  assert.deepEqual(b.sessions[0].items.map((i) => lift(i.sets[0].w)), [24, 54, 40]); assert.equal(b.sessions[0].unit, 'lb'); assert.equal(guessUnit(f.rows.map((r) => r.w)), null);
  const back = readText(toCsv(b.sessions, () => 'A'))!; assert.equal(back.unit, 'kg'); assert.deepEqual(back.rows.map((r) => r.w), [24, 54, 40]);
});
test('who starts in which unit', () => {
  const mine = { ...DEFAULTS, setUp: true, sessions: [ses(0, 'bb-bench', 135, 5)] }; assert.equal(firstUnits(mine, KG).units!.lift, 'lb'); assert.equal(firstUnits(DEFAULTS, KG).units!.lift, 'kg');
  setUnits(KG); const f = firstUnits({ ...DEFAULTS, setUp: true, sessions: [ses(0, 'incline-db', 52.5, 5, 1, 'Strong')] }, KG); setUnits(KG); assert.equal(lift(f.sessions![0].items[0].sets[0].w), 24); assert.equal(lift(f.settings!.gymMax), 40);
});
