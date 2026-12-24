import assert from 'node:assert/strict';
import { zipSync, strToU8 } from 'fflate';
import { test } from 'node:test';
import { bestOf, build, dateOf, guessUnit, habitOf, longOf, madeUp, matches, matchOf, planToHabit, customFor, readTable, readText, rowsOf, sheetOf, toLb } from './bring';
import { BY_ID } from './data/exercises';

const HEVY = `"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","weight_kg","reps","distance_km","duration_seconds","rpe"
"Push 💪","1 Dec 2025, 18:04","1 Dec 2025, 19:10","","Bench Press (Barbell)",,"felt ""good"", really",0,"warmup",40,10,,,
"Push 💪","1 Dec 2025, 18:04","1 Dec 2025, 19:10","","Bench Press (Barbell)",,"",1,"normal",80,8,,,8.5
"Push 💪","1 Dec 2025, 18:04","1 Dec 2025, 19:10","","Bench Press (Barbell)",,"",2,"failure",80,7,,,10
"Push 💪","1 Dec 2025, 18:04","1 Dec 2025, 19:10","","Cuban Lateral Thing (Machine)",,"",0,"normal",30,12,,,
"Pull","3 Dec 2025, 07:30","3 Dec 2025, 08:20","","Lat Pulldown (Cable)",,"",0,"normal",60,10,,,
"Pull","3 Dec 2025, 07:30","3 Dec 2025, 08:20","","Plank",,"",0,"normal",,,,60,`;
const STRONG = `Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE
2025-12-02 18:04:11,"Evening Workout",55m,"Squat (Barbell)",1,225.0,5,0,0,"","",
2025-12-02 18:04:11,"Evening Workout",55m,"Squat (Barbell)",Rest Timer,0,0,0,90,"","",
2025-12-02 18:04:11,"Evening Workout",55m,"Leg Press",W,90.0,10,0,0,"","",
2025-12-02 18:04:11,"Evening Workout",55m,"Leg Press",1,360.0,10,0,0,"","",`;

test('Hevy: names, kilos, warm-ups and effort', () => {
  const f = readText(HEVY)!; assert.equal(f.app, 'Hevy'); assert.equal(f.unit, 'kg'); assert.equal(f.rows.length, 5); assert.equal(f.twoWays, false);
  const m = matches(f.rows), pick = Object.fromEntries(m.map((q) => [q.name, q.ex])); assert.equal(pick['Bench Press (Barbell)'], 'bb-bench'); assert.equal(pick['Lat Pulldown (Cable)'], 'pulldown'); assert.equal(pick['Cuban Lateral Thing (Machine)'], null);
  const b = build(f, 'kg', pick, []); assert.equal(b.sessions.length, 2); const p = b.sessions[0]; assert.equal(p.name, 'Push'); assert.equal(p.from, 'Hevy'); assert.equal(p.end - p.start, 66 * 60000);
  assert.deepEqual(p.items[0].sets, [{ w: 176.4, r: 8, left: 1 }, { w: 176.4, r: 7, left: 0 }]); assert.equal(b.custom.length, 1); assert.equal(b.custom[0].gear, 'machine'); assert.equal(b.custom[0].pattern, 'side delts');
  assert.deepEqual(b.sessions[1].items[1].sets, [{ w: 0, r: 60, left: 1 }]);
  assert.equal(build(f, 'kg', pick, b.sessions).twice, 2);
});
test('Strong: rest timers out, unit has to be asked, vague names get a real one', () => { const f = readText(STRONG)!; assert.equal(f.app, 'Strong'); assert.equal(f.unit, null); assert.equal(f.rows.length, 2); const pick = Object.fromEntries(matches(f.rows).map((q) => [q.name, q.ex])), b = build(f, 'lb', pick, []); assert.equal(b.sessions[0].name, 'Legs'); assert.equal(b.sessions[0].items[0].ex, 'back-squat'); assert.equal(b.sessions[0].items[0].sets[0].w, 225); });
test('a sheet someone made themselves', () => {
  const f = readText('My gym log\n\nDate;Exercise;Sets;Reps;Weight (lbs)\n13/11/2025;Bench;3;8;185\n;Incline DB press;2;10;60\n20/11/2025;OHP;;3x8;95\n')!;
  assert.equal(f.rows.length, 8); assert.equal(f.unit, 'lb'); assert.equal(f.twoWays, false); assert.equal(new Date(f.rows[0].t).getMonth(), 10); assert.equal(f.rows[5].r, 8);
  assert.equal(matchOf('Incline DB press').ex, 'incline-db'); assert.equal(matchOf('OHP').ex, 'bb-ohp'); assert.equal(readText('hello there'), null);
  assert.equal(readText('```csv\ndate,workout,exercise,weight,reps\n2025-11-01,Push,Bench press,185,8\n```')!.rows.length, 1); assert.equal(readText('date,exercise,weight,reps\n03/04/2025,Squat,200,5')!.twoWays, true);
});
test('dates in every shape', () => { const d = (s: string, x = false) => { const t = dateOf(s, x); return t === null ? null : new Date(t).toLocaleDateString('en-CA'); }; assert.equal(d('2025-12-03'), '2025-12-03'); assert.equal(d('03/12/2025', true), '2025-12-03'); assert.equal(d('12/3/25'), '2025-12-03'); assert.equal(d('3 Dec 2025, 18:04'), '2025-12-03'); assert.equal(d('Dec 3, 2025'), '2025-12-03'); assert.equal(d('45994'), '2025-12-03'); assert.equal(d('Wed, December 3 2025'), '2025-12-03'); assert.equal(d('banana'), null); assert.equal(d('31/02/2025', true), null); assert.equal(new Date(dateOf('3 Dec 2025, 6:04 pm', false)!).getHours(), 18); });
test('kilos turn into weights that exist', () => { assert.equal(toLb(60), 132.5); assert.equal(toLb(100), 220); assert.equal(toLb(20), 44.1); assert.equal(toLb(0), 0); });
test('machines never pass for dumbbells', () => { for (const n of ['Incline Bench Press (Smith Machine)', 'Standing Calf Raise (Dumbbell)', 'Preacher Curl (Barbell)']) assert.equal(matchOf(n).ex, null, n); for (const [n, id] of [['Lateral Raise (Machine)', 'machine-lateral'], ['Overhead Triceps Extension (Cable)', 'cable-overhead'], ['Rear Delt Reverse Fly (Machine)', 'rear-machine'], ['Dips', 'dips'], ['Bench Dip', 'dip'], ['Diamond Push Ups', 'close-pushup'], ['Wrist Curl', 'wrist-curl'], ['Reverse Barbell Curl', 'reverse-curl'], ["Captain's Chair Leg Raise", 'chair-raise'], ['Iso-Lateral Shoulder Press', 'plate-shoulder'], ['Low to High Cable Fly', 'low-fly'], ['High to Low Cable Fly', 'crossover']]) assert.deepEqual(matchOf(n), { ex: id, sure: true }, n); for (const [n, id] of [['Bench Press - Dumbbell', 'db-bench'], ['Seated Cable Row - V Grip (Cable)', 'cable-row'], ['Triceps Rope Pushdown', 'pushdown'], ['Bent Over Row (Barbell)', 'bb-row'], ['Deadlift (Barbell)', 'deadlift'], ['Lat pull down', 'pulldown'], ['Leg curls', 'seated-curl'], ['pull ups', 'pull-up'], ['Romanian Deadlift (Dumbbell)', 'db-rdl']]) assert.equal(matchOf(n).ex, id, n); assert.ok(BY_ID[matchOf('Squat').ex!]); assert.equal(matchOf('Zercher carry').ex, null); assert.equal(madeUp('Zercher squat', 'x', []).pattern, 'squat'); });
test('an Excel file', () => {
  const xml = (rows: string) => strToU8(`<worksheet><sheetData>${rows}</sheetData></worksheet>`), f = zipSync({ 'xl/sharedStrings.xml': strToU8('<sst><si><t>Date</t></si><si><t>Exercise</t></si><si><r><t>Wei</t></r><r><t>ght</t></r></si><si><t>Reps</t></si><si><t>Bench &amp; press</t></si></sst>'), 'xl/worksheets/sheet1.xml': xml('<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c><c r="D1" t="s"><v>3</v></c></row><row r="2"><c r="A2" s="1"><v>45994</v></c><c r="B2" t="s"><v>4</v></c><c r="D2"><v>8</v></c></row>') });
  const t = sheetOf(f); assert.deepEqual(t, [['Date', 'Exercise', 'Weight', 'Reps'], ['45994', 'Bench & press', '', '8']]); assert.equal(readTable(t)!.rows.length, 1);
});
test('the split hiding in a history', () => {
  let csv = 'date,workout,exercise,weight,reps\n'; const add = (d: Date, w: string, e: string[]) => e.forEach((x) => { for (let i = 0; i < 3; i++) csv += `${d.toLocaleDateString('en-CA')},${w},${x},100,8\n`; });
  for (let w = 0; w < 5; w++) { add(new Date(2025, 10, 3 + w * 7), 'Push', ['Bench press', 'Overhead press']); add(new Date(2025, 10, 5 + w * 7), 'Pull', ['Lat pulldown', 'Barbell row']); add(new Date(2025, 10, 7 + w * 7), 'Legs', ['Squat', 'Leg extension']); }
  const f = readText(csv)!, b = build(f, 'lb', Object.fromEntries(matches(f.rows).map((q) => [q.name, q.ex])), []), h = habitOf(b.sessions)!; assert.equal(b.sessions.length, 15);
  assert.deepEqual(h.days.map((d) => (d === null ? null : h.workouts[d].name)), ['Push', null, 'Pull', null, 'Legs', null, null]); assert.deepEqual(h.workouts[0].slots, [{ ex: 'bb-bench', sets: 3 }, { ex: 'bb-ohp', sets: 3 }]); assert.equal(new Set(h.workouts.map((w) => w.color)).size, 3);
});
test('a split without dates', () => { const f = readText('day,exercise,sets\nMonday Push,Bench press,4\nMonday Push,Zercher carry,3\nWednesday,Lat pulldown,3\nLegs,Squat,5')!; assert.equal(f.rows.length, 0); const pick = Object.fromEntries(matches(f.plan).map((q) => [q.name, q.ex])), c = customFor(f.plan, pick), h = planToHabit(f.plan, pick, c); assert.equal(h.workouts[0].name, 'Push'); assert.equal(h.workouts[1].name, 'Pull'); assert.equal(h.workouts[2].name, 'Legs'); assert.equal(h.days[0], 0); assert.equal(h.days[2], 1); assert.equal(h.workouts[0].slots.length, 2); assert.equal(h.workouts[0].slots[0].sets, 4); });
test('quotes and line breaks inside a cell', () => assert.deepEqual(rowsOf('a,b\r\n"x, ""y""\nz",2\n'), [['a', 'b'], ['x, "y"\nz', '2']]));
const LOG = `Date,Duration,Workout Name,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,RPE,Notes
13/10/2025 15:08,00 hours 00 minutes 24 seconds,,Push Ups,0,0,30,0,0,,
14/11/2025 18:08,02 hours 22 minutes 27 seconds,,Incline Dumbbell Bench Press,0,52.9109,10,0,0,,
14/11/2025 18:08,02 hours 22 minutes 27 seconds,,Incline Dumbbell Bench Press,1,52.9109,8,0,0,,
14/11/2025 18:08,02 hours 22 minutes 27 seconds,,Tricep Pushdown,0,110.231,15,0,0,,
14/11/2025 18:08,02 hours 22 minutes 27 seconds,,Tricep Pushdown,1,119.05,12,0,0,,"15 sec break, then more"
14/11/2025 18:08,02 hours 22 minutes 27 seconds,,Cable Lateral Raise,0,19.8416,12,0,0,,
14/11/2025 18:08,02 hours 22 minutes 27 seconds,,Hammer Curl,0,35.274,12,0,0,,
14/11/2025 18:08,02 hours 22 minutes 27 seconds,,Treadmill,0,0,0,2.9451,1210,,
16/11/2025 22:05,46 hours 33 minutes 51 seconds,,Bench Press,2,132.277,4,0,0,,
16/11/2025 22:05,46 hours 33 minutes 51 seconds,,Bench Press,0,88.1849,15,0,0,,`;
test('an export with long pounds, a forgotten timer and a treadmill', () => {
  const f = readText(LOG)!; assert.equal(f.rows.length, 9); assert.equal(f.unit, null); assert.equal(f.guess, 'lb'); assert.equal(f.twoWays, false); assert.equal(f.skipped, 0);
  assert.deepEqual(f.cardio!.map((q) => [q.kind, q.min]), [['run', 20]]);
  const b = build(f, 'lb', Object.fromEntries(matches(f.rows).map((q) => [q.name, q.ex])), []); assert.equal(b.sessions.length, 3); assert.equal(b.custom.length, 0);
  assert.equal(b.sessions[1].end - b.sessions[1].start, 8547000); assert.ok(b.sessions[2].end - b.sessions[2].start < 3600000); assert.deepEqual(b.sessions[1].items[0].sets.map((q) => q.w), [52.5, 52.5]);
});
test('pounds or kilos, from the numbers', () => { assert.equal(guessUnit([52.9109, 88.1849, 110.231, 19.8416, 35.274]), 'lb'); assert.equal(guessUnit([61.235, 83.915, 102.058, 20.412]), 'kg'); assert.equal(guessUnit([60, 80, 22.5, 100, 17.5]), null); });
test('how long it took', () => { assert.equal(longOf('55m'), 3300000); assert.equal(longOf('1h 5m'), 3900000); assert.equal(longOf('1:05:00'), 3900000); assert.equal(longOf(''), 0); });
test('a big Excel file with empty coloured lines under it is quick', () => {
  const L = ['<worksheet><sheetData>']; for (let r = 1; r <= 8000; r++) { L.push(`<row r="${r}" spans="1:26">`); for (let c = 0; c < 26; c++) { const at = String.fromCharCode(65 + c) + r; L.push(r <= 5000 && c < 4 ? `<c r="${at}" t="inlineStr"><is><t>${r === 1 ? ['date', 'exercise', 'weight', 'reps'][c] : ['2025-11-02', 'Bench Press', '135', '8'][c]}</t></is></c>` : `<c r="${at}" s="2"/>`); } L.push('</row>'); } L.push('</sheetData></worksheet>');
  const z = zipSync({ 'xl/worksheets/sheet1.xml': strToU8(L.join('')) }), t0 = performance.now(), t = sheetOf(z); assert.equal(t.length, 5000); assert.deepEqual(t[4999], ['2025-11-02', 'Bench Press', '135', '8']); assert.ok(performance.now() - t0 < 3000);
});
test('the best lift is shown in both units, so a wrong answer stands out', () => { const f = readText(LOG)!; assert.deepEqual(bestOf(f, 'lb'), { name: 'Bench Press', lb: 132, kg: 60 }); assert.deepEqual(bestOf(f, 'kg'), { name: 'Bench Press', lb: 292, kg: 132 }); });
