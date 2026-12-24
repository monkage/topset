import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { clean, open, pack, safety, whereOf, wrap, type Keep } from './backup';
import { exampleHistory } from './seed';
import { DEFAULTS, upgrade, type AppState } from './store';

const full = (): AppState => ({
  ...DEFAULTS, ...exampleHistory(), ready: true, active: null,
  custom: [{ id: 'my1', name: 'Belt squat', gear: 'machine', pattern: 'squat', main: ['quadriceps'], also: ['gluteal'], size: 'big', kind: 'weight', step: 5, start: 20, home: true, cues: ['Slow'], needs: ['chair', ['bed', 'bench']] }],
  links: { my1: ['https://youtu.be/abc'] }, notes: { 'db-bench': 'Seat 4' }, measures: { waist: [{ t: 1.7e12, v: 33.5 }] },
  settings: { ...DEFAULTS.settings, per: { 'db-bench': { lo: 6, hi: 9, step: 2.5 } }, easyUntil: 1.8e12 },
  routines: [{ id: 'r1', name: 'Hips', moves: ['a', 'b'] }], mobPlan: [['r1'], [], [], [], [], [], []], mobLog: { '2026-12-01': ['r1'] }, about: { aim: 'muscle', level: 'some', now: 2, days: 4, minutes: 45, place: 'gym', sex: 'm', age: 20, cm: 178, lb: 170, steps: 5500 }, me: { sex: 'm', age: 20, cm: 178, goal: 'gain' },
  sleep: { '2026-12-01': 430 }, pulse: { '2026-12-01': 58 }, healthCm: 178, myFoods: [{ name: 'Nihari', kcal: 420, p: 30 }], scanned: { '0123': { name: 'Bar', kcal: 200, p: 20, per: [400, 40, 30, 10] } }, usual: [{ id: 'u1', name: 'Lunch', items: [{ name: 'Rice', kcal: 200, p: 4 }] }],
  split: ['A', null, 'B', null, 'A', null, null], splits: [{ id: 's1', name: 'Mine', days: ['A', null, 'B', null, 'A', null, null] }], splitId: 's1',
});

test('a backup gives back everything it was made from', () => {
  const s = full(), back = clean(upgrade(open(wrap(pack(s)))));
  assert.deepEqual(back, JSON.parse(pack(s)));
  assert.ok(back.sessions!.length > 10);
});
test('nothing that belongs to this phone goes into a backup', () => {
  const d = open(wrap(pack({ ...full(), keep: { file: { uri: 'content://x', name: 'x', where: 'drive', at: 1, n: 1 }, copied: { at: 0, n: 0 }, hush: 0 }, photos: [{ t: 1, uri: 'photos/me.jpg' }] })));
  for (const k of ['keep', 'photos', 'clips', 'agreed', 'health', 'active']) assert.equal(k in d, false, k);
});
test('files that are not backups are refused with a plain message', () => {
  for (const [t, m] of [['hello', /part of it is missing/], ['[]', /not a Topset backup/], ['{"app":"other","sessions":[]}', /not a Topset backup/], ['{"app":"topset","v":99,"sessions":[]}', /newer Topset/], [wrap(pack(full())).slice(0, 5000), /part of it is missing/]] as const) assert.throws(() => open(t), m);
});
test('bad or hostile values are left out and the good ones stay', () => {
  const good = full().sessions[0], evil = JSON.parse(`{"app":"topset","v":3,"__proto__":{"polluted":1},"extra":{"x":1},"weekGoal":"3","gymName":${JSON.stringify('x'.repeat(9999))},
    "links":{"db-bench":["javascript:alert(1)","https://ok.example/v","intent://x#Intent;end"],"__proto__":["https://a.b"]},
    "food":{"2026-12-01":[{"id":"1","name":"Egg","kcal":1e99,"p":1},{"id":"2","name":"Rice","kcal":200,"p":4},null],"nonsense":[]},
    "body":[{"t":1,"lb":-5},{"t":2,"lb":"180"},{"t":3,"lb":181}],"split":["A"],"settings":{"rest":1}}`);
  evil.sessions = [good, null, 5, { ...good, items: [{ ex: 'no-such-exercise', target: 3, sets: [] }] }, { ...good, start: 'soon' }, { ...good, items: [{ ex: 'db-bench', target: 3, sets: [{ w: 40, r: 8, left: 1 }, { w: 1e9, r: 8, left: 1 }, { w: 40, r: 8, left: 7 }] }] }];
  const r = clean(evil);
  assert.equal(r.sessions!.length, 2); assert.equal(r.sessions![1].items[0].sets.length, 1);
  assert.deepEqual(r.links, { 'db-bench': ['https://ok.example/v'] });
  assert.deepEqual(Object.keys(r.food!), ['2026-12-01']); assert.equal(r.food!['2026-12-01'].length, 1);
  assert.deepEqual(r.body, [{ t: 3, lb: 181 }]);
  assert.equal(r.gymName!.length, 40);
  for (const k of ['weekGoal', 'split', 'settings', 'extra', 'polluted']) assert.equal(k in r, false, k);
  assert.equal(({} as Record<string, unknown>).polluted, undefined);
});
test('it knows when progress would be lost with the phone', () => {
  const k = (p: Partial<Keep>): Keep => ({ file: null, copied: { at: 0, n: 0 }, hush: 0, ...p }), now = 1e12, file = { uri: 'u', name: 'n', where: 'drive' as const, at: now, n: 10 };
  assert.equal(safety(k({}), 10, 0, now), null);
  assert.equal(safety(k({}), 10, now - 86400000, now), 'google');
  assert.equal(safety(k({}), 10, now - 30 * 86400000, now), null);
  assert.equal(safety(k({ file }), 11, 0, now), 'file');
  assert.equal(safety(k({ file: { ...file, bad: true } }), 11, 0, now), null);
  assert.equal(safety(k({ file: { ...file, where: 'phone' } }), 11, 0, now), null, 'a copy on the same phone does not count');
  assert.equal(safety(k({ copied: { at: now, n: 10 } }), 12, 0, now), 'copy');
  assert.equal(safety(k({ copied: { at: now, n: 10 } }), 30, 0, now), null);
  assert.equal(whereOf('com.google.android.apps.docs.storage'), 'drive'); assert.equal(whereOf('com.android.externalstorage.documents'), 'phone'); assert.equal(whereOf('com.android.providers.downloads.documents'), 'phone'); assert.equal(whereOf('com.microsoft.skydrive.content'), 'other');
});
test('the privacy policy and terms on the website match the ones in the app', async () => {
  const { DOCS, toMarkdown, LEGAL_V } = await import('./data/legal'), { MIN_AGE } = await import('./age');
  assert.equal(MIN_AGE, 16); assert.ok(LEGAL_V >= 3); assert.ok(toMarkdown('terms').includes(`You must be at least ${MIN_AGE}.`)); assert.ok(toMarkdown('privacy').includes(`people aged ${MIN_AGE} and over`)); assert.ok(readFileSync('site/index.html', 'utf8').includes(`For people aged ${MIN_AGE} and over.`));
  for (const f of ['site/index.html', 'README.md', DOCS.privacy.file, DOCS.terms.file]) assert.ok(!/\b13\b/.test(readFileSync(f, 'utf8').replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, '').replace(/<[^>]*>/g, '')), `${f} still says 13`);
  for (const d of ['privacy', 'terms'] as const) assert.equal(readFileSync(DOCS[d].file, 'utf8'), toMarkdown(d), `${DOCS[d].file} is out of date. Run npm run legal.`);
});
