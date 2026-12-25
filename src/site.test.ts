import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, test } from 'node:test';
import { BY_ID } from './data/exercises';
import { suggest } from './engine';
import { DEFAULTS } from './store';
import { lift, setUnits, unitsFor, unlift } from './units';

type Pick = (w: number, r: number, kg: boolean) => { w: number; r: number; why: string };
const PICK = new Function(`${readFileSync('site/pick.js', 'utf8')};return PICK`)() as Pick, T = Date.UTC(2026, 11, 20), S = { ...DEFAULTS.settings, big: { lo: 8, hi: 10 }, gear: { ...DEFAULTS.settings.gear, barbell: true } };
afterEach(() => setUnits(unitsFor('US')));
for (const kg of [false, true]) test(`the website picks the same bench press as the app, in ${kg ? 'kilos' : 'pounds'}`, () => {
  setUnits(unitsFor(kg ? 'DE' : 'US'));
  for (let w = kg ? 20 : 45; w <= (kg ? 220 : 495); w += kg ? 2.5 : 5) for (let r = 1; r <= 12; r++) {
    const g = suggest(BY_ID['bb-bench'], [{ id: 'a', day: 'A', place: 'gym', start: T, end: T + 1, items: [{ ex: 'bb-bench', target: 3, sets: [0, 1, 2].map(() => ({ w: unlift(w), r, left: 1 as const })) }] }], S, 'gym', T + 4 * 86400000), p = PICK(w, r, kg);
    assert.deepEqual([p.w, p.r, p.why], [lift(g.w), g.aim, g.why], `${w} x ${r}`);
  }
});
