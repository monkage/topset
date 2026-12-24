// Tests the server on a throwaway database: npm i --no-save @electric-sql/pglite && node server/check.mjs
import { PGlite } from '@electric-sql/pglite'; import fs from 'node:fs'; import assert from 'node:assert/strict';
const sql = fs.readFileSync('server/setup.sql', 'utf8'), db = new PGlite();
await db.exec('create role anon nologin; create role authenticated nologin; grant usage on schema public to anon, authenticated; alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant execute on functions to anon, authenticated;');
await db.exec(sql); const last = await db.exec(sql); console.log(last.at(-1).rows);
await db.exec('set role anon');
const call = async (f, ...a) => { const q = await db.query(`select public.${f}(${a.map((_, i) => `$${i + 1}`).join(',')}) as r`, a.map((v) => (v && typeof v === 'object' ? JSON.stringify(v) : v))); return q.rows[0].r; };
const no = (p, m) => assert.rejects(p, (e) => { assert.match(e.message, m, e.message); return true; });
const root = async (q, ...a) => { await db.exec('reset role'); try { return (await db.query(q, a)).rows; } finally { await db.exec('set role anon'); } }, most = async (m, at) => (await root('select public.t_most($1, $2::timestamptz) as r', m, at))[0].r;
const key = (c) => c.repeat(43), A = key('a'), B = key('b'), C = key('c'), M = new Date().toISOString().slice(0, 7);
for (const t of ['profiles', 'groups', 'members', 'fights', 'splits', 'backups', 'hits']) { await no(db.query(`select * from public.${t}`), /permission denied/); await no(db.query(`delete from public.${t}`), /permission denied/); }
for (const f of ["t_me('" + A + "')", "t_most('2026-12', now())", "t_fair(gen_random_uuid(), '{}', now())", "t_code(6)", "t_limit('x',1)", "t_self(gen_random_uuid())", "t_shared(gen_random_uuid(),gen_random_uuid())"]) await no(db.query(`select public.${f}`), /permission denied/);
console.log('tables and helpers locked');
// The most points possible: 50 for each day so far and 15 for each week, for whoever is furthest ahead on the clock.
assert.equal(await most('2026-12', '2026-12-01T00:00:00Z'), 65); assert.equal(await most('2026-12', '2026-12-03T12:00:00Z'), 215); assert.equal(await most('2026-12', '2026-12-31T23:00:00Z'), 50 * 31 + 15 * 5);
assert.equal(await most('2027-01', '2026-12-31T11:00:00Z'), 65); assert.equal(await most('2027-01', '2026-12-31T09:00:00Z'), 0); assert.equal(await most('2026-12', '2027-01-01T11:00:00Z'), 1625); assert.equal(await most('2026-12', '2027-01-01T13:00:00Z'), 0); assert.equal(await most('2025-12', '2026-12-03T12:00:00Z'), 0); assert.equal(await most('2026-99', '2026-12-03T12:00:00Z'), 0); assert.equal(await most(null, '2026-12-03T12:00:00Z'), 0); console.log('points are held to what is possible by that day');
let a = await call('sign_up', A, 'monkage'), b = await call('sign_up', B, 'PlateGoblin'); await call('sign_up', C, 'Stranger');
for (const n of ['ab', 'a b c', 'MONKAGE', 'n1gger', 'x'.repeat(16), "a';drop", 'Topset_Admin', '']) await no(call('sign_up', key('z'), n), /bad name|name taken/);
await no(call('sign_up', A, 'Second'), /name taken/); await no(call('sign_up', 'short', 'Okname'), /not signed in/); await no(call('me', key('q')), /not signed in/); await no(call('me', null), /not signed in/);
a = await call('new_group', A, 'Gym bros'); const g = a.groups[0]; assert.match(g.code, /^[2-9A-Z]{6}$/); assert.equal(g.mine, true);
assert.equal((await call('join_group', B, 'ZZZZZZ')).error, 'no such code'); b = await call('join_group', B, ` ${g.code.toLowerCase().slice(0, 3)}-${g.code.slice(3)} `); assert.equal(b.groups[0].size, 2);
const card = (w, e, gn, s) => ({ stats: { workouts: w, effort: e, gain: gn, strength: s }, lifts: [] });
await call('put_card', A, card(12, 84, 9, 46), 287, M, 13, 6, true); await call('put_card', B, card(9, 82, 4, 68), 312, M, 22, 3, true);
let bd = await call('board', A, g.id, M); assert.deepEqual(bd.map((q) => q.name), ['PlateGoblin', 'monkage']); assert.equal((await call('board', A, g.id, '2027-01'))[0].points, 0);
await no(call('board', C, g.id, M), /not in group/); await no(call('profile_of', C, a.id), /not in group/); await no(call('fight', C, a.id), /not in group/); await no(call('fight', A, a.id), /not yourself/); await no(call('leave_group', B, g.id, a.id), /not yours/);
const p = await call('profile_of', A, b.id); assert.equal(p.card.stats.strength, 68); assert.ok(!JSON.stringify(p).includes('key'));
const f = await call('fight', A, b.id); assert.equal(f.won, true); assert.equal(f.rounds.length, 4); assert.equal(f.rounds[3].k, 'effort'); assert.equal(f.rounds.filter((r) => r.a > r.b).length, 3);
await no(call('fight', A, b.id), /already fought/); console.log(f.rounds);
const w8 = async () => (await call('waiting', B)).map((q) => [q.name, q.won]); assert.deepEqual(await w8(), [['monkage', false]]); assert.deepEqual(await w8(), [['monkage', false]]); assert.deepEqual(await call('waiting', A), []); await no(call('waiting', key('z')), /not signed in/);
let n = await call('put_card', B, card(9, 82, 4, 68), 312, M, 22, 3, false); assert.equal(n.news.length, 1); assert.equal(n.news[0].won, false); assert.equal(n.news[0].name, 'monkage'); assert.equal(n.losses, 1); assert.equal(n.news[0].rounds[3].a, 82);
n = await call('put_card', B, card(9, 82, 4, 68), 312, M, 22, 3, false); assert.equal(n.news.length, 0); assert.deepEqual(await w8(), []);
assert.equal((await call('past_fights', A))[0].won, true); assert.equal((await call('past_fights', B))[0].won, false);
await call('join_group', C, g.code); await no(call('fight', C, b.id), /not fighting/);
await call('put_card', C, card(9999, -5, 'x', 1e9), 999999, M, 99, 9, true); bd = await call('board', A, g.id, M); const c = bd.find((q) => q.name === 'Stranger'); assert.equal(c.points, (await most(M, new Date().toISOString()))); assert.equal(c.step, 39);
const fc = await call('fight', A, c.id); assert.ok(fc.rounds.every((r) => r.b <= 600 && r.b >= 0)); await no(call('put_card', A, { x: 'y'.repeat(50000) }, 1, M, 1, 1, true), /too big/); await no(call('put_card', A, [1], 1, M, 1, 1, true), /too big/);
const code = await call('share_split', A, { name: 'PPL', days: [1] }); assert.equal(await call('share_split', A, { name: 'PPL', days: [1] }), code); const rs = await call('read_split', code.toLowerCase()); assert.equal(rs.by, 'monkage'); assert.equal((await call('read_split', 'NOPE')).error, 'no such code');
const D = (c) => c.repeat(50); await call('put_backup', A, D('1'), 10); await call('put_backup', A, D('2'), 11); let k = await call('get_backup', A); assert.equal(k.data, D('2')); assert.equal(k.old_data, D('1')); await call('put_backup', A, D('3'), 12); k = await call('get_backup', A); assert.equal(k.old_data, D('1')); await call('put_backup', A, D('4'), 0); k = await call('get_backup', A); assert.equal(k.old_data, D('3')); assert.equal(await call('get_backup', B), null); await no(call('put_backup', A, 'x'.repeat(3000001), 1), /too big/);
{
  // Jumps: free in the first week, then held to a pace. Time is moved by changing the dates on the account.
  const J = key('j'), id = (await call('sign_up', J, 'Jumper')).id, see = async () => (await root('select step, streak, points, card, room from public.profiles where id = $1', id))[0], put = (w, e, gn, st, step = 5, streak = 2, pts = 40) => call('put_card', J, { ...card(w, e, gn, st), streak, n: 3 }, pts, M, step, streak, true), back = (d) => root(`update public.profiles set created = created - make_interval(days => $2), room = jsonb_set(room, '{day}', to_jsonb(((room ->> 'day')::date - $2::int)::text)) where id = $1`, id, d);
  await put(12, 90, 5, 60, 20, 14); let q = await see(); assert.deepEqual(q.card.stats, { workouts: 12, effort: 90, gain: 5, strength: 60 }); assert.equal(q.step, 20); assert.equal(q.card.n, 3); await put(13, 100, 5, 61, 21, 14); assert.equal((await see()).step, 21);
  await back(8); await put(28, 600, 60, 200, 39, 500); q = await see(); assert.equal(q.card.stats.workouts, 22); assert.equal(q.card.stats.strength, 106); assert.equal(q.step, 39);
  await root("update public.profiles set step = 10, streak = 3, room = null, card = jsonb_set(card, '{stats}', '{\"workouts\":5,\"effort\":40,\"gain\":2,\"strength\":50}') where id = $1", id);
  for (let i = 0; i < 6; i++) await put(28, 600, 60, 200, 39, 500); q = await see(); assert.deepEqual(q.card.stats, { workouts: 7, effort: 160, gain: 42, strength: 60 }); assert.equal(q.step, 20); assert.equal(q.streak, 4); assert.equal(q.card.streak, 4);
  // An honest day fits, a drop is always allowed, and coming back to an old number is too.
  await put(6, 60, 3, 51, 11, 3); assert.equal((await see()).card.stats.workouts, 6); await put(0, 0, 0, 0, 0, 0); assert.equal((await see()).step, 0); await back(3);  await put(7, 80, 3, 52, 11, 3); q = await see(); assert.equal(q.card.stats.workouts, 7); assert.equal(q.card.stats.strength, 52); assert.equal(q.streak, 3);
  // Someone who joined long ago and only now logs a first heavy workout is not held down. The day after, the pace counts.
  await root("update public.profiles set step = 0, streak = 0, room = null, card = '{}' where id = $1", id); await put(1, 12, 0, 88, 24, 1); q = await see(); assert.equal(q.card.stats.strength, 88); assert.equal(q.step, 24); await back(1); await put(2, 20, 0, 200, 39, 1); q = await see(); assert.equal(q.card.stats.strength, 98); assert.equal(q.step, 34);
  // Nothing sent, nothing gained. Hard sets need workouts.
  await call('put_card', J, { stats: 'x' }, null, M, null, null, null); q = await see(); assert.equal(q.points, 0); assert.equal(q.step, 0); assert.equal(q.streak, 0); await put(1, 600, 0, 10); assert.equal((await see()).card.stats.effort, 60);
  await call('put_card', J, card(1, 1, 1, 1), 500, '2025-01', 1, 1, true); assert.equal((await see()).points, 0); await call('delete_me', J); console.log('impossible jumps are held back, honest ones are not');
}
await call('delete_me', A); await no(call('me', A), /not signed in/); b = await call('me', B); assert.equal(b.groups[0].mine, true); assert.ok((await call("read_split", code)).error); await call("leave_group", C, g.id, null); await call("leave_group", B, g.id, null); assert.ok((await call("join_group", C, g.code)).error); let hit = 0; for (let i = 0; i < 45; i++) { try { await call("join_group", C, "AAAAAA"); } catch (e) { if (/too many/.test(e.message)) hit++; } } console.log("guessing codes stopped", hit > 0); console.log("ALL GOOD");
