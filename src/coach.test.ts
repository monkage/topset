import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { BASICS, coach, type CoachIn } from './coach';
import { SOURCES, sourcesPage } from './data/sources';
import type { Left, Session } from './engine';
import { atNight, readWaiting, wording } from './waiting';

const DAY = 86400000, NOW = new Date(2026, 11, 23, 12).getTime();
const base: CoachIn = { sessions: [], settings: { big: { lo: 8, hi: 10 }, small: { lo: 8, hi: 12 }, body: { lo: 8, hi: 15 }, per: {}, rest: 120, gear: {}, home: {} as never, gymMax: 75, homeMax: 50, weeklySets: 10 }, about: null, me: null, cardio: [], sleep: {}, weekGoal: 3, aims: [] };
let id = 0;
/** `ago` in days; each lift is [exercise, sets, weight, reps, reps left]. */
const S = (ago: number, ...l: [string, number, number, number, Left?][]): Session => ({ id: `s${id++}`, day: 'A', place: 'gym', start: NOW - ago * DAY, end: NOW - ago * DAY + 3600000, items: l.map(([ex, n, w, r, left]) => ({ ex, target: n, sets: Array.from({ length: n }, () => ({ w, r, left: left ?? 1 })) })) });
const FULL: [string, number, number, number, Left?][] = [['back-squat', 4, 150, 8], ['bb-bench', 4, 120, 8], ['bb-row', 4, 110, 8], ['bb-rdl', 4, 150, 8], ['bb-ohp', 4, 70, 8]];
const over = (n: number, every: number, make: (k: number) => Session) => Array.from({ length: n }, (_, k) => make(1 + k * every));
const ids = (s: Partial<CoachIn>) => coach({ ...base, ...s }, NOW).map((q) => q.id);

test('nothing is said before there is enough to go on', () => { assert.deepEqual(ids({}), []); assert.deepEqual(ids({ sessions: over(3, 2, (a) => S(a, ...FULL)) }), []); });
test('balanced training three times a week gets no corrections', () => {
  const t = coach({ ...base, sessions: over(12, 2.3, (a) => S(a, ...FULL.map(([e, , w, r]) => [e, 3, Math.round(w * (1 - a / 200)), r] as [string, number, number, number]))) }, NOW);
  assert.deepEqual(t.filter((q) => q.kind !== 'good').map((q) => q.id), []); assert.ok(t.some((q) => q.id === 'even'));
});
test('skipped legs, once a week and too much are each noticed', () => {
  const upper = over(12, 2.3, (a) => S(a, ['bb-bench', 4, 120, 8], ['bb-row', 4, 110, 8], ['bb-ohp', 3, 70, 8])), few = coach({ ...base, sessions: upper }, NOW).find((q) => q.id === 'few')!;
  assert.match(few.title, /quads/); assert.match(few.body, /Four is a sensible minimum/);
  const once = over(4, 7, (a) => S(a, ['bb-bench', 6, 120, 8], ['bb-ohp', 6, 70, 8])).concat(over(4, 7, (a) => S(a + 2, ['bb-row', 8, 110, 8])), over(4, 7, (a) => S(a + 4, ['back-squat', 8, 150, 8], ['bb-rdl', 8, 150, 8])));
  assert.ok(ids({ sessions: once }).includes('once')); assert.ok(!ids({ sessions: once }).includes('few'));
  assert.ok(ids({ sessions: over(12, 2.3, (a) => S(a, ...FULL, ['bb-bench', 6, 120, 8])) }).includes('lots'));
});
test('effort, rest and strength settings are compared with the goal', () => {
  const soft = over(12, 2.3, (a) => S(a, ...FULL.map(([e, n, w, r]) => [e, n, w, r, 3] as [string, number, number, number, Left]))), hard = over(12, 2.3, (a) => S(a, ...FULL.map(([e, n, w, r]) => [e, n, w, r, 0] as [string, number, number, number, Left])));
  const about = (aim: 'strong' | 'muscle', level: 'new' | 'years' = 'years') => ({ aim, level, now: null, days: 3, minutes: null, place: 'gym' as const, sex: null, age: null, cm: null, lb: null, steps: null });
  assert.ok(ids({ sessions: soft, about: about('muscle') }).includes('easy')); assert.ok(!ids({ sessions: soft, about: about('strong') }).includes('easy')); assert.ok(ids({ sessions: hard }).includes('empty'));
  assert.ok(ids({ sessions: soft, settings: { ...base.settings, rest: 45 } }).includes('rest')); assert.ok(!ids({ sessions: soft, settings: { ...base.settings, rest: 60 } }).includes('rest'));
  const high = { ...base.settings, big: { lo: 10, hi: 15 } }; assert.ok(ids({ sessions: soft, about: about('strong'), settings: high }).includes('heavy')); assert.ok(!ids({ sessions: soft, about: about('strong', 'new'), settings: high }).includes('heavy'));
  // Under 18 nobody is told to go heavier or closer to the limit.
  const teen = ids({ sessions: soft, about: { ...about('strong'), age: 16 }, settings: high }); assert.ok(teen.includes('teens')); assert.ok(!teen.includes('heavy')); assert.ok(!ids({ sessions: soft, about: about('muscle'), me: { age: 17 } }).includes('easy'));
});
test('a break silences everything else, and a big jump is flagged', () => {
  assert.deepEqual(ids({ sessions: over(12, 2.3, (a) => S(a + 20, ...FULL)) }), ['back']);
  const jump = over(6, 3.5, (a) => S(a + 7, ...FULL)).concat(over(5, 1, (a) => S(a, ...FULL))), t = ids({ sessions: jump }); assert.equal(t[0], 'jump');
});
test('a stuck lift gets the most likely reason', () => {
  const late = over(12, 2.3, (a) => S(a, ...FULL)); assert.equal(coach({ ...base, sessions: late }, NOW).filter((q) => q.id === 'stuck').length, 1);
  const only = over(10, 2.8, (a) => S(a, ['curl', 3, 30, 10], ['pushdown', 3, 50, 10], ['lateral', 3, 15, 12], ['bb-bench', 4, 120, 8])); assert.match(coach({ ...base, sessions: only }, NOW).find((q) => q.id === 'stuck')!.title, /first$/);
});
test('sleep and cardio only speak up when they are tracked', () => {
  const sessions = over(12, 2.3, (a) => S(a, ...FULL)), key = (d: number) => { const q = new Date(NOW - d * DAY); return `${q.getFullYear()}-${String(q.getMonth() + 1).padStart(2, '0')}-${String(q.getDate()).padStart(2, '0')}`; };
  assert.ok(!ids({ sessions }).includes('sleep')); assert.ok(!ids({ sessions }).includes('cardio'));
  assert.ok(ids({ sessions, sleep: Object.fromEntries([1, 2, 3, 4, 5, 6].map((d) => [key(d), 360])) }).includes('sleep')); assert.ok(!ids({ sessions, sleep: Object.fromEntries([1, 2, 3, 4, 5, 6].map((d) => [key(d), 450])) }).includes('sleep'));
  assert.ok(ids({ sessions, cardio: [{ id: 'c', t: NOW - 3 * DAY, kind: 'walk', min: 60 }] }).includes('cardio')); assert.ok(!ids({ sessions, cardio: [1, 8, 15, 22].map((d) => ({ id: `c${d}`, t: NOW - d * DAY, kind: 'run' as const, min: 80 })) }).includes('cardio'));
});
test('every tip and basic names its research, and SOURCES.md is up to date', () => {
  const used = new Set(BASICS.flatMap((q) => q.src)); BASICS.forEach((q) => assert.ok(q.src.length, q.h));
  const code = readFileSync('src/coach.ts', 'utf8'); for (const k of Object.keys(SOURCES)) assert.ok(used.has(k as never) || code.includes(`'${k}'`), `${k} is listed but not used`);
  assert.equal(readFileSync('SOURCES.md', 'utf8'), sourcesPage(), 'SOURCES.md is out of date. Run npm run legal.'); assert.ok(!/Topset uses|studies show/i.test(code));
});
test('fight alerts say what happened in one line, and never at night', () => {
  const f = (name: string, won: boolean, k = name) => ({ id: k, name, won });
  assert.equal(wording([]), null); assert.match(wording([f('Hamza', true)])!.title, /Hamza picked a fight and lost/); assert.match(wording([f('Hamza', false)])!.title, /Hamza beat you/);
  assert.deepEqual(wording([f('A', true), f('B', false), f('C', true)]), { title: '3 fights while you were away', body: 'You won 2 and lost 1.' }); assert.match(wording([f('A', true), f('B', true)])!.body, /every one/);
  assert.equal(atNight(7), true); assert.equal(atNight(8), false); assert.equal(atNight(21), false); assert.equal(atNight(22), true);
  assert.deepEqual(readWaiting([{ id: 'x', name: 'Hamza', won: true, extra: 1 }, { id: 4 }, null]), [{ id: 'x', name: 'Hamza', won: true }]); assert.equal(readWaiting({ error: 'x' }), undefined);
});
