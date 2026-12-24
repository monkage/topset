import { readHits } from './food';
import test from 'node:test';
import assert from 'node:assert/strict';
import { BY_ID, DEFAULT_PLAN, TEMPLATES } from './data/exercises';
import { afterSet, buildDay, recovery, records, isStalled, historyOf, nextSet, oneRepMax, platesPerSide, repsAt, suggest, swapsFor, type Session, type SetLog, type Settings } from './engine';

const S: Settings = {
  big: { lo: 6, hi: 10 }, small: { lo: 10, hi: 15 }, body: { lo: 10, hi: 15 }, per: {}, rest: 90, gymMax: 75, homeMax: 50, weeklySets: 10,
  gear: { dumbbell: true, barbell: true, smith: true, cable: true, machine: true, plates: true, bodyweight: true }, home: { dumbbells: true, bench: true, chair: true, bed: true, backpack: true, bands: true, bar: true },
};
const D = 86400000, NOW = Date.UTC(2026, 11, 22, 12);
const ses = (ago: number, ex: string, w: number, rs: number[], left: 0 | 1 | 3 = 1): Session => ({
  id: String(ago), day: 'A', place: 'gym', start: NOW - ago * D, end: NOW - ago * D + 1, items: [{ ex, target: rs.length, sets: rs.map((r): SetLog => ({ w, r, left })) }],
});
const go = (ex: string, h: Session[], place: 'gym' | 'home' = 'gym') => suggest(BY_ID[ex], h, S, place, NOW);

test('no history gives a light start', () => assert.equal(go('db-bench', []).dir, 'start'));
test('all sets at the top: add 5 lb', () => { const r = go('db-bench', [ses(3, 'db-bench', 40, [10, 10, 10])]); assert.equal(r.w, 45); assert.equal(r.dir, 'up'); });
test('inside the range: same weight, one more rep', () => { const r = go('db-bench', [ses(3, 'db-bench', 40, [9, 8, 7])]); assert.equal(r.w, 40); assert.equal(r.aim, 10); });
test('one miss holds, two misses drop', () => {
  assert.equal(go('db-bench', [ses(3, 'db-bench', 50, [6, 5, 4])]).w, 50);
  const r = go('db-bench', [ses(6, 'db-bench', 50, [6, 5, 4]), ses(3, 'db-bench', 50, [6, 5, 5])]); assert.equal(r.w, 45); assert.equal(r.dir, 'down');
});
test('a big relative jump asks for more reps first', () => {
  assert.equal(go('lateral', [ses(3, 'lateral', 10, [15, 15], 0)]).w, 10);
  assert.equal(go('lateral', [ses(3, 'lateral', 10, [18, 18], 0)]).w, 15);
});
test('two weeks off eases back', () => { const r = go('db-bench', [ses(20, 'db-bench', 60, [10, 10, 10])]); assert.equal(r.w, 55); });
test('never above the heaviest dumbbell', () => {
  assert.equal(go('db-bench', [ses(3, 'db-bench', 75, [10, 10, 10])]).w, 75);
  assert.equal(go('db-bench', [ses(3, 'db-bench', 60, [10, 10, 10])], 'home').w, 50);
});
test('next set reacts to how it felt', () => {
  const x = BY_ID['db-bench'], s = go('db-bench', []);
  assert.equal(nextSet(x, [{ w: 30, r: 10, left: 3 }], s, S, 'gym').w, 35);
  assert.equal(nextSet(x, [{ w: 30, r: 8, left: 1 }], s, S, 'gym').w, 30);
  assert.equal(nextSet(x, [{ w: 60, r: 4, left: 0 }], s, S, 'gym').w, 50);
});
test('stall after three flat sessions', () => {
  const h = [12, 9, 6, 3].map((d) => ses(d, 'db-bench', 40, [8, 8, 8]));
  assert.equal(isStalled(historyOf('db-bench', h)), true);
  assert.equal(isStalled(historyOf('db-bench', h.slice(1))), false);
});
test('plates', () => { assert.deepEqual(platesPerSide(135, 45), [45]); assert.deepEqual(platesPerSide(180, 0), [45, 45]); assert.deepEqual(platesPerSide(100, 45), [25, 2.5]); });
test('home day only uses home exercises and never repeats', () => {
  for (const d of ['A', 'B'] as const) { const l = buildDay(DEFAULT_PLAN[d], S, 'home', false); assert.ok(l.length >= 6); assert.ok(l.every((q) => BY_ID[q.ex].home)); assert.equal(new Set(l.map((q) => q.ex)).size, l.length); }
  assert.equal(buildDay(DEFAULT_PLAN.A, S, 'gym', true).length, 4);
});
test('every exercise has a swap at the gym', () => Object.values(BY_ID).forEach((x) => assert.ok(swapsFor(x, S, 'gym').length, x.id)));
test('6 to 10 fits a 5 lb dumbbell jump, 8 to 10 does not', () => {
  const r = repsAt(oneRepMax({ w: 40, r: 10, left: 0 }), 45); assert.ok(r > 5 && r < 7, String(r));
});
test('a lifter who follows it for 12 weeks gets stronger without runaway jumps', () => {
  let max = 60; const h: Session[] = []; const seen: number[] = [];
  for (let i = 0; i < 30; i++) {
    const r = suggest(BY_ID['db-bench'], h, S, 'gym', NOW + i * 3 * D); max *= 1.006;
    const rs = [0, 1, 2].map((k) => Math.max(1, Math.floor(repsAt(max * (1 - k * 0.02), r.w) - 1.5)));
    seen.push(r.w); h.push({ ...ses(0, 'db-bench', r.w, rs), start: NOW + i * 3 * D });
  }
  console.log('weights', seen.join(' '), '| final max', max.toFixed(0));
  seen.forEach((w, i) => i && assert.ok(w - seen[i - 1] <= 5)); assert.ok(seen.at(-1)! > seen[0]);
});
test('filling out later sets is progress, not a stall', () => {
  const h = [[10, 8, 7], [10, 9, 7], [10, 9, 8], [10, 10, 8]].map((r, i) => ses(12 - i * 3, 'db-bench', 40, r));
  assert.equal(isStalled(historyOf('db-bench', h)), false);
});

test('superset goes partner, rest, back, until both are done', () => {
  const items = [{ ex: 'curl', target: 2, sets: [] as SetLog[], pair: true }, { ex: 'pushdown', target: 2, sets: [] as SetLog[] }];
  const path: string[] = []; let i = 0;
  for (let k = 0; k < 4; k++) { items[i].sets.push({ w: 20, r: 10, left: 1 }); const n = afterSet(items, i); path.push(`${i}${n.rest ? 'r' : ''}`); i = n.at; }
  assert.deepEqual(path, ['0', '1r', '0', '1r']);
});
test('recovery rises with time, records keep the best set', () => {
  const h = [ses(2, 'db-bench', 40, [10, 10, 10]), ses(1, 'db-bench', 35, [8])];
  const early = recovery([h[0]], NOW - 1.5 * D).chest!, late = recovery([h[0]], NOW).chest!;
  assert.ok(early < late && late <= 1); assert.equal(records(h)[0].w, 40);
});
test('templates only use real exercises', () => TEMPLATES.forEach((q) => q.slots.forEach((x) => assert.ok(BY_ID[x.ex], x.ex))));
import { averageSteps, bmi, dayKey, resting, target, type Me } from './food';
import { MOVES, warmupFor } from './data/moves';
import { frames, POINTS } from './figure';
import { medals, monthOf, total, toCsv, wantsEasyWeek } from './engine';
const me: Me = { sex: 'm', age: 20, cm: 185, goal: 'lose' };
const inp = (o: object = {}) => ({ me, lb: 187, steps: {}, liftMinutes: 165, eaten: {}, weights: [], now: NOW, ...o });
test('calories: sensible for an adult cutting slowly', () => {
  const r = target(inp())!; console.log('target', r.kcal, 'burn', r.burn, 'protein', r.protein, 'pace', r.pace.toFixed(2));
  assert.ok(r.kcal > 1900 && r.kcal < 2200); assert.ok(r.pace > -1.1 && r.pace < -0.5); assert.ok(r.kcal >= r.rest);
});
test('calories: none under 18, never below resting burn, no cutting when underweight', () => {
  assert.equal(target(inp({ me: { ...me, age: 17 } })), null);
  for (const lb of [95, 110, 130, 187, 260]) for (const sex of ['m', 'f'] as const) for (const cm of [150, 165, 185]) {
    const r = target(inp({ lb, me: { ...me, sex, cm }, liftMinutes: 0, steps: { [dayKey(NOW - D)]: 1500 } }))!;
    assert.ok(r.kcal >= Math.floor(resting({ ...me, sex, cm }, lb)) - 10, `${sex} ${lb} ${cm}`); assert.ok(r.pace > -1.05);
    if (bmi(cm, lb) < 18.5) assert.equal(r.goal, 'keep');
  }
});
test('calories: more steps raise the target, and logging teaches it', () => {
  const st = (n: number) => Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((i) => [dayKey(NOW - i * D), n]));
  assert.equal(averageSteps(st(9000), NOW), 9000);
  assert.ok(target(inp({ steps: st(12000) }))!.kcal > target(inp({ steps: st(4000) }))!.kcal + 150);
  const eaten = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [dayKey(NOW - (i + 1) * D), 2300])), weights = [20, 15, 10, 5, 1].map((d) => ({ t: NOW - d * D, lb: 187 }));
  const r = target(inp({ eaten, weights }))!; assert.equal(r.learned, true); assert.ok(r.burn < target(inp())!.burn);
});
test('every move gives clean frames that loop', () => MOVES.forEach((m) => { const f = frames(m, 60); assert.equal(f.length, 61); assert.ok(f.every((q) => q.length === POINTS * 2 && q.every(Number.isFinite)), m.id); if (m.id !== 'w-circles') f[0].forEach((v, i) => assert.ok(Math.abs(v - f[60][i]) < 0.5, m.id)); }));
test('warm-ups match the workout', () => { assert.ok(warmupFor(DEFAULT_PLAN.A).length >= 5); const pull = warmupFor(TEMPLATES[1].slots); assert.ok(pull.includes('w-circles') && !pull.includes('w-swings')); });
test('month, medals, easy week, spreadsheet', () => {
  const h = [ses(9, 'db-bench', 40, [10, 10]), ses(2, 'db-bench', 45, [8, 8])], m = monthOf(h, 0, NOW);
  assert.equal(m.count, 2); assert.equal(m.lb, (40 * 20 + 45 * 16) * 2); const md = medals(h, 1); assert.equal(md[0].at, h[0].start); assert.equal(md.find((q) => q.id === 'weeks2')!.at, h[1].start); assert.equal(md.find((q) => q.id === 'n10')!.at, undefined); assert.equal(total(h, NOW).lb, Math.round(oneRepMax({ w: 45, r: 8, left: 1 }) * 2));
  assert.equal(wantsEasyWeek(h, 3, 0, NOW), null); assert.equal(toCsv(h, () => 'A').split('\n').length, 5);
  const easy = suggest(BY_ID['db-bench'], h, { ...S, easyUntil: NOW + D }, 'gym', NOW); assert.equal(easy.w, 40);
});
import big from './data/foods.json';
import { FOODS, fromLabel, ideas, portion, search, weightNow, type Row } from './food';
test('food list is sane', () => {
  const r = big as Row[]; assert.ok(r.length > 4000);
  FOODS.forEach((f) => { const k = f.p * 4 + f.c! * 4 + f.f! * 9; assert.ok(Math.abs(k - f.kcal) <= Math.max(25, f.kcal * 0.18), `${f.name} ${k} vs ${f.kcal}`); });
});
test('search finds the plain thing first', () => {
  const f = (q: string) => search(q, FOODS, big as Row[]).slice(0, 3).map((x) => x.name); console.log(f('egg'), f('chicken breast'), f('mango'), f('rice'));
  assert.equal(f('egg')[0], '2 large eggs'); assert.ok(f('mango')[0].startsWith('Mango')); assert.equal(search('zzzz', FOODS, big as Row[]).length, 0);
});
test('portions scale, labels parse, junk is refused', () => {
  const x = portion(FOODS[1], 300); assert.ok(Math.abs(x.kcal - 500) <= 4);
  const l = fromLabel('123', { product: { product_name: 'Bar', brands: 'Acme, Other', serving_quantity: '40', nutriments: { 'energy-kcal_100g': 400, proteins_100g: '10', carbohydrates_100g: 60, fat_100g: 12 } } })!;
  assert.equal(l.kcal, 160); assert.equal(l.name, 'Bar, Acme'); assert.equal(fromLabel('1', { product: { nutriments: {} } }), null);
  assert.equal(Math.round(fromLabel('1', { product: { nutriments: { energy_100g: 1674 } } })!.kcal), 400);
});
test('ideas fit what is left', () => { for (const k of [150, 400, 900]) ideas(k, 60).forEach((q) => assert.ok(q.kcal <= k * 1.05)); assert.equal(ideas(80, 60).length, 0); });
test('weight guess moves gently between weigh-ins', () => {
  const w = [{ t: NOW - 10 * D, lb: 187 }], eat = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [dayKey(NOW - i * D), 1990]));
  assert.equal(weightNow(w, eat, 2490, NOW)!.lb, 185.6); assert.equal(weightNow(w, {}, 2490, NOW)!.lb, 187); assert.equal(weightNow([], {}, null, NOW), null);
});

import { advise, homeGap, matchWeek, type Split } from './engine';
import { EXERCISES, HOME_LABEL, type HomeGear } from './data/exercises';
import { figureOf } from './data/moves';
import fs from 'node:fs';
test('every mix of home gear gives a full session that only uses what you have', () => {
  const keys = Object.keys(HOME_LABEL) as HomeGear[]; let least = 9;
  for (let m = 0; m < 1 << keys.length; m++) {
    const home = Object.fromEntries(keys.map((k, i) => [k, !!(m & (1 << i))])) as Settings['home'], s = { ...S, home };
    for (const slots of [DEFAULT_PLAN.A, DEFAULT_PLAN.B, ...TEMPLATES.map((q) => q.slots)]) {
      const l = buildDay(slots, s, 'home', false); least = Math.min(least, l.length);
      assert.ok(l.length >= 5, `${m} ${l.map((q) => q.ex)}`); assert.equal(new Set(l.map((q) => q.ex)).size, l.length);
      l.forEach((q) => { const x = BY_ID[q.ex]; if (!home.dumbbells) assert.notEqual(x.gear, 'dumbbell'); if (!home.chair && !home.bed && !home.bench) assert.ok(!['dip', 'split-squat', 'incline-pushup'].includes(x.id)); });
    }
  }
  const none = { ...S, home: Object.fromEntries(keys.map((k) => [k, false])) as Settings['home'] };
  console.log('no gear, pull:', buildDay(TEMPLATES[1].slots, none, 'home', false).map((q) => q.ex).join(' '), '| push:', buildDay(TEMPLATES[0].slots, none, 'home', false).map((q) => q.ex).join(' '));
  assert.ok(homeGap(TEMPLATES[1].slots, none)); assert.equal(homeGap(TEMPLATES[1].slots, S), null);
});
test('gym days never show home-only moves, and every exercise has a picture', () => {
  assert.ok(buildDay(DEFAULT_PLAN.A, S, 'gym', false).every((q) => !BY_ID[q.ex].homeOnly)); const art = fs.readFileSync('src/data/images.ts', 'utf8');
  // These show the muscles they work instead of a drawing.
  const map = ['tbar-row', 'machine-row', 'bb-thrust', 'face-pull', 'cable-lateral', 'plate-press', 'plate-row', 'plate-shoulder', 'high-row', 'one-arm-row', 'low-fly', 'machine-lateral', 'rear-machine', 'trap-deadlift', 'reverse-curl', 'wrist-curl', 'reverse-wrist-curl', 'hanging-raise', 'chair-raise', 'machine-crunch']; EXERCISES.forEach((x) => assert.ok(art.includes(`'${x.id}':`) || figureOf(x.id) || map.includes(x.id), x.id)); EXERCISES.forEach((x) => x.harder && assert.ok(BY_ID[x.harder], x.harder));
});
test('split: a missed day moves, order stays flexible', () => {
  const W = [{ id: 'pull', name: 'Pull', slots: TEMPLATES[1].slots }, { id: 'push', name: 'Push', slots: TEMPLATES[0].slots }, { id: 'legs', name: 'Legs', slots: TEMPLATES[2].slots }];
  const sp: Split = ['pull', null, 'push', null, 'legs', null, null], day = (d: number, h = 12) => new Date(2026, 11, 21 + d, h).getTime();
  const did = (id: string, d: number, ex = 'db-bench'): Session => ({ ...ses(0, ex, 40, [10, 10, 10]), id: `${id}${d}`, day: id, start: day(d, 10), end: day(d, 11) });
  assert.equal(advise(sp, [], W, 'pull', day(0)).pick, 'pull');
  const wed = advise(sp, [], W, 'pull', day(2)); assert.equal(wed.pick, 'pull'); assert.equal(wed.late, true); console.log(wed.why);
  const wed2 = advise(sp, [did('push', 2)], W, 'pull', day(3)); assert.equal(wed2.pick, 'pull'); assert.deepEqual(matchWeek(sp, [did('push', 2)], day(3)).done.map(Boolean), [false, false, true, false, false, false, false]);
  const tue = advise(sp, [did('pull', 0, 'cable-row')], W, 'pull', day(1)); assert.equal(tue.kind, 'rest'); console.log(tue.why);
  assert.equal(advise(sp, [did('pull', 0), did('push', 2), did('legs', 4)], W, 'pull', day(5)).pick, null);
  const tired = advise(['push', 'push', 'legs', null, null, null, null], [did('push', 0)], W, 'push', day(1, 9)); console.log(tired.why); assert.notEqual(tired.pick === 'push' && tired.kind === 'train', true);
  assert.equal(advise(['*', null, '*', null, null, null, null], [], W, 'legs', day(0)).pick, 'legs');
});

import { estimate, KINDS } from './data/guess';
import { FOOD_ART, iconFor } from './data/foodart';
test('estimates: numbers add up, range is honest, pictures match', () => KINDS.forEach((q) => {
  const [kc, p, c, f] = q.per; assert.ok(Math.abs(p * 4 + c * 4 + f * 9 - kc) <= Math.max(14, kc * 0.16), `${q.name} ${p * 4 + c * 4 + f * 9} vs ${kc}`); assert.ok(FOOD_ART[q.icon]); assert.equal(iconFor(q.name), q.icon, q.name);
  const a = estimate(q, q.sizes[1], true), b = estimate(q, q.sizes[1], false); assert.ok(a.low <= a.kcal + 5 && a.high >= a.kcal - 5 && b.high - b.low >= a.high - a.low);
}));

import { lasted, rangeFor, repsText, stepOf, tuned } from './engine';
import { AREA_OF, MOB_MOVES, ROUTINES } from './data/mobility';
import { MOVE } from './data/moves';
test('your own reps and the jump picked while logging drive the suggestions', () => {
  const x = BY_ID['db-bench'], own = (p: Partial<Settings>): Settings => ({ ...S, big: { lo: 8, hi: 10 }, small: { lo: 8, hi: 10 }, ...p }), by = (id: string, step: number) => own({ per: { [id]: { step } } });
  const at = (s: Settings, w: number, r: number[], id = 'db-bench') => suggest(BY_ID[id], [ses(3, id, w, r)], s, 'gym', NOW);
  assert.equal(at(by('db-bench', 2.5), 40, [10, 10, 10]).w, 42.5); assert.equal(at(by('db-bench', 1), 40, [10, 10, 10]).w, 41); assert.equal(at(by('db-bench', 1.5), 25, [10, 10, 10]).w, 26.5); assert.equal(at(by('lateral', 2.5), 12.5, [13, 13], 'lateral').w, 15);
  const two = own({ per: { 'db-bench': { step: 5, stepHome: 2.5 } } }); assert.equal(stepOf(x, two, 'home'), 2.5); assert.equal(stepOf(x, two, 'gym'), 5); assert.equal(stepOf(x, own({}), 'gym'), 5);
  assert.deepEqual(rangeFor(x, own({ per: { 'db-bench': { lo: 5, hi: 5 } } })), { lo: 5, hi: 5 }); assert.equal(repsText({ lo: 5, hi: 5 }), '5'); assert.equal(at(own({ per: { 'db-bench': { lo: 5, hi: 5 } } }), 60, [5, 5, 5]).w, 65);
  const up = at(own({}), 60, [15, 15, 15], 'leg-ext'), down = at(own({ small: { lo: 12, hi: 20 } }), 60, [8, 8, 8], 'leg-ext'); assert.ok(up.w >= 65 && up.w <= 75); assert.ok(down.w < 60 && down.w >= 45);
  assert.equal(tuned(BY_ID['push-up'], own({}), 'gym').step, 1); assert.deepEqual(platesPerSide(47.5, 45), [1.25]);
});
test('8 to 10 with 5 lb jumps still climbs', () => {
  let max = 60; const h: Session[] = [], s = { ...S, big: { lo: 8, hi: 10 } }, seen: number[] = [];
  for (let i = 0; i < 36; i++) { const r = suggest(BY_ID['db-bench'], h, s, 'gym', NOW + i * 3 * D); max *= 1.006; seen.push(r.w); h.push({ ...ses(0, 'db-bench', r.w, [0, 1, 2].map((k) => Math.max(1, Math.floor(repsAt(max * (1 - k * 0.02), r.w) - 1.5)))), start: NOW + i * 3 * D }); }
  console.log('8-10', seen.join(' ')); assert.ok(seen.at(-1)! >= seen[0] + 10);
});
test('paused time does not count', () => assert.equal(lasted({ start: 0, end: 100, idle: 40 }), 60));
test('mobility: every move is drawn, placed and used', () => {
  assert.ok(MOB_MOVES.every((m) => AREA_OF[m.id] && m.cue && m.sec)); Object.keys(AREA_OF).forEach((id) => assert.ok(MOVE[id], id)); ROUTINES.forEach((r) => r.moves.forEach((q) => assert.ok(AREA_OF[q], q)));
});

import { relay } from './engine';
import { WARM_ALL } from './data/moves';
test('a split can change size and keeps its order', () => {
  const ppl: Split = ['a', null, 'b', null, 'c', null, null];
  assert.deepEqual(relay(ppl, 2), ['a', null, null, 'b', null, null, null]); assert.deepEqual(relay(relay(ppl, 2), 3), ['a', null, 'b', null, 'a', null, null]); assert.deepEqual(relay(ppl, 6), ['a', 'b', 'c', 'a', 'b', 'c', null]);
  for (let n = 1; n <= 7; n++) assert.equal(relay(Array(7).fill(null), n).filter(Boolean).length, n);
});
test('warm-up styles: standing never touches the floor', () => {
  const floor = ['w-catcow', 'w-inch', 'w-bridge', 'w-deadbug'];
  for (const q of TEMPLATES) { const l = warmupFor(q.slots); assert.equal(l.length, 5); assert.ok(l.every((k) => MOVE[k]?.cue && !floor.includes(k) && k !== 'w-jacks')); assert.ok(warmupFor(q.slots, 'cardio').length === 3); assert.equal(warmupFor(q.slots, 'sets').length, 0); assert.ok(warmupFor(q.slots, 'floor').includes('w-catcow')); }
  assert.deepEqual(warmupFor([], 'own', 'gym', ['w-hugs', 'gone']), ['w-hugs']); assert.ok(WARM_ALL.length >= 16);
});

import { goalState } from './engine';
import { mergeHealth, nights, outgoing, sleepNote } from './health';
import { reminderList } from './health';
test('goals: progress, a date, and done', () => {
  const h = [40, 40, 45, 45, 50, 50].map((w, i) => ses(30 - i * 5, 'db-bench', w, [8, 8, 8])), g = { ex: 'db-bench', lb: 60, reps: 8, t: NOW - 30 * D, from: 40 * (1 + 8 / 30) };
  const a = goalState(g, h, NOW); assert.ok(a.pct > 0.4 && a.pct < 0.6, String(a.pct)); assert.ok(a.eta && a.eta > NOW + 5 * D && a.eta < NOW + 60 * D);
  assert.equal(goalState({ ...g, lb: 50 }, h, NOW).done, true); assert.equal(goalState(g, [ses(1, 'db-bench', 40, [8])], NOW).eta, undefined);
  assert.equal(goalState(g, [30, 24, 18, 12, 6].map((d) => ses(d, 'db-bench', 40, [8])), NOW).eta, undefined);
});
test('sleep from two trackers is counted once', () => {
  const at = (d: number, h: number) => new Date(2026, 11, d, h).getTime(), n = nights([{ start: at(20, 23), end: at(21, 7) }, { start: at(20, 23) + 9e5, end: at(21, 6) }, { start: at(21, 14), end: at(21, 15) }]);
  assert.deepEqual(n, { '2026-12-21': 540 }); assert.ok(sleepNote(300)); assert.equal(sleepNote(420), null); assert.equal(sleepNote(undefined), null);
});
test('health sync: your own weigh-ins win, imports never bounce back, repeats do not pile up', () => {
  const t = new Date(2026, 11, 20, 8).getTime(), base = { steps: { a: 1 }, body: [{ t, lb: 180 }], sleep: {}, pulse: {} }, h = { steps: { b: 2 }, weights: [{ t: t + 36e5, lb: 999 }, { t: t + D, lb: 181.04 }], sleep: {}, pulse: {} };
  const one = mergeHealth(base, h), two = mergeHealth(one, h); assert.deepEqual(one.body.map((q) => q.lb), [180, 181]); assert.deepEqual(two.body, one.body); assert.deepEqual(one.steps, { a: 1, b: 2 });
  assert.equal(outgoing({ sessions: [], cardio: [], body: one.body }, 0).weights.length, 1); assert.equal(outgoing({ sessions: [ses(3, 'db-bench', 40, [8])], cardio: [], body: [] }, NOW).sessions.length, 0);
});
test('reminders follow the split and mobility days', () => {
  const W = [{ id: 'p', name: 'Pull', color: 'green' as const, slots: [] }], l = reminderList({ split: ['p', null, '*', null, null, null, null], mobPlan: [['hips'], ['back'], [], [], [], [], []], routines: [], workouts: W });
  assert.deepEqual(l.map((q) => [q.day, q.title]), [[0, 'Pull today'], [1, 'Better back today'], [2, 'Workout today']]);
});
test('history lookups stay in date order and notice changes', () => { const l = [ses(1, 'curl', 20, [8]), ses(5, 'curl', 15, [8])]; assert.deepEqual(historyOf('curl', l).map((p) => p.sets[0].w), [15, 20]); assert.equal(historyOf('curl', [...l, ses(0, 'curl', 25, [8])]).length, 3); });

import { newer, readRelease } from './update';
test('updates: only a later, finished release with our own APK counts', () => {
  assert.ok(newer('1.8.0', '1.7.9')); assert.ok(newer('v1.10.0', '1.9.0')); assert.ok(newer('2.0.0', '1.99.9')); assert.equal(newer('1.8.0', '1.8.0'), false); assert.equal(newer('1.7.0', '1.8.0'), false);
  const ok = { tag_name: 'v1.8.0', body: 'Hello\n\n- One thing\r\n* Another\nOpen this on your phone', html_url: 'https://github.com/monkage/topset/releases/tag/v1.8.0', assets: [{ name: 'topset-1.8.0.apk', size: 42959427, browser_download_url: 'https://github.com/monkage/topset/releases/download/v1.8.0/topset-1.8.0.apk' }] };
  assert.deepEqual(readRelease(ok), { version: '1.8.0', notes: ['One thing', 'Another'], url: ok.assets[0].browser_download_url, page: ok.html_url, mb: 43 });
  for (const bad of [null, {}, { ...ok, draft: true }, { ...ok, prerelease: true }, { ...ok, assets: [] }, { ...ok, tag_name: 'nightly' }, { ...ok, assets: [{ ...ok.assets[0], browser_download_url: 'https://evil.example/topset.apk' }] }]) assert.equal(readRelease(bad), null);
});
test('when it names a number of reps to reach, reaching it really does raise the weight', () => {
  let told = 0;
  for (const id of ['db-squat', 'db-bench', 'pulldown', 'curl', 'lateral', 'leg-press']) for (const range of [{ lo: 6, hi: 10 }, { lo: 8, hi: 10 }, { lo: 8, hi: 12 }, { lo: 10, hi: 10 }]) for (let w = 10; w <= 70; w += 5) for (const left of [0, 1, 3] as const) {
    const st = { ...S, big: range, small: range }, now = 1.7e12, log = (t: number, r: number[]): Session => ({ id: String(t), day: 'A', place: 'gym', start: now + t, end: now + t + 1, items: [{ ex: id, target: 3, sets: r.map((q) => ({ w, r: q, left })) }] });
    const first = [log(0, [range.hi, range.hi, range.hi - 1])], said = /every set to (\d+)( and)?/.exec(suggest(BY_ID[id], first, st, 'gym', now + 1000).why);
    if (!said?.[2]) continue; told++;
    const n = Number(said[1]), next = suggest(BY_ID[id], [...first, log(5e8, [n, n, n])], st, 'gym', now + 5e8 + 1000);
    assert.equal(next.dir, 'up', `${id} ${w} lb ${range.lo}-${range.hi}, left ${left}: told ${n}, got "${next.why}"`);
  }
  assert.ok(told > 100);
});

test('packaged food by name: only real answers get through', () => {
  const l = readHits({ hits: [{ code: '0888849044634', brands: ['xx:Quest'], serving_quantity: 60, nutriments: { 'energy-kcal_100g': 300, fat_100g: 11.7, carbohydrates_100g: 40, proteins_100g: 33.3 }, product_name: 'Quest bar' }, { code: '1', product_name: 'Quest bar' }, null, { code: 5, product_name: 7 }, { code: '0888849044635', brands: ['xx:Quest'], serving_quantity: 60, nutriments: { 'energy-kcal_100g': 301 }, product_name: 'Quest bar' }] });
  assert.equal(l.length, 1); assert.match(l[0].name, /Quest/); assert.equal(l[0].kcal, 180); assert.equal(l[0].p, 20); assert.deepEqual(readHits(null), []); assert.deepEqual(readHits({ hits: 'x' }), []);
});
