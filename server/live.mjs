// Checks the real server from the outside: TOPSET_URL=... TOPSET_PUBLIC_KEY=... node server/live.mjs
// Makes one throwaway account, uses everything once, and deletes it again.
import assert from 'node:assert/strict'; import crypto from 'node:crypto';
const URL = (process.env.TOPSET_URL ?? '').trim().replace(/\/+$/, ''), KEY = (process.env.TOPSET_PUBLIC_KEY ?? '').trim();
console.log('address set:', !!URL, /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(URL) ? '(looks right)' : '(does NOT look like https://something.supabase.co)'); console.log('key set:', !!KEY, KEY.startsWith('sb_publishable_') ? '(publishable, right)' : '(NOT the publishable key)');
if (!URL || !KEY) process.exit(1);
const ask = async (path, o = {}) => { const r = await fetch(URL + path, { ...o, headers: { apikey: KEY, 'Content-Type': 'application/json', ...o.headers } }); let d = null; try { d = await r.json(); } catch {} return { s: r.status, d }; };
const call = async (f, a = {}) => { const { s, d } = await ask(`/rest/v1/rpc/${f}`, { method: 'POST', body: JSON.stringify(a) }); if (s >= 300) throw new Error(`${f} ${s} ${d?.message}`); return d; };
assert.equal(await call('ping'), 'ok'); console.log('answers');
for (const t of ['profiles', 'groups', 'members', 'fights', 'splits', 'backups', 'hits', 'feedback', 'keepers']) { const g = await ask(`/rest/v1/${t}?select=*`); assert.ok(g.s >= 400, `${t} can be read! ${g.s}`); const p = await ask(`/rest/v1/${t}`, { method: 'POST', body: '{}' }); assert.ok(p.s >= 400, `${t} can be written!`); }
for (const f of ['t_me', 't_code', 't_limit', 't_self', 't_most', 't_fair']) assert.ok((await ask(`/rest/v1/rpc/${f}`, { method: 'POST', body: '{}' })).s >= 400, f); console.log('tables and helpers are closed');
await assert.rejects(call('sign_up', { p_key: 'x'.repeat(43), p_name: 'topset_admin' }), /bad name/); await assert.rejects(call('me', { p_key: 'x'.repeat(43) }), /not signed in/);
const k = crypto.randomBytes(32).toString('base64url'), n = `check_${crypto.randomBytes(4).toString('hex')}`; let me = await call('sign_up', { p_key: k, p_name: n });
try {
  me = await call('put_card', { p_key: k, p_card: { stats: { workouts: 1, effort: 1, gain: 0, strength: 50 } }, p_points: 5, p_month: new Date().toISOString().slice(0, 7), p_step: 3, p_streak: 1, p_fights: true }); me = await call('new_group', { p_key: k, p_name: 'Check' });
  assert.equal((await call('board', { p_key: k, p_group: me.groups[0].id, p_month: new Date().toISOString().slice(0, 7) }))[0].points, 5); assert.equal((await call('profile_of', { p_key: k, p_id: me.id })).step, 3);
  const M = new Date().toISOString().slice(0, 7), fresh = await call('waiting', { p_key: k }).then(() => true, () => false);
  if (fresh) { me = await call('put_card', { p_key: k, p_card: { stats: { workouts: 1, effort: 600, gain: 0, strength: 50 } }, p_points: 99999, p_month: M, p_step: 3, p_streak: 1, p_fights: true }); const b0 = (await call('board', { p_key: k, p_group: me.groups[0].id, p_month: M }))[0].points; assert.ok(b0 < 1700, `points went to ${b0}`); console.log('points are held to', b0, 'today'); } else console.log('NOTE: the server still has an older setup.sql. Run it once more.');
  const say = await call('send_feedback', { p_kind: 'idea', p_text: ' ' }).then(() => 'took nothing?', (e) => e.message); if (/too short/.test(say)) { await assert.rejects(call('read_feedback', { p_key: k }), /not yours/); console.log('feedback can be sent, and strangers cannot read it'); } else console.log('NOTE: feedback is not set up yet. Run setup.sql once more.', say);
  const c = await call('share_split', { p_key: k, p_data: { v: 1 } }); assert.deepEqual((await call('read_split', { p_code: c })).data, { v: 1 }); assert.equal((await call('join_group', { p_key: k, p_code: 'ZZZZZZ' })).error, 'no such code');
  const b = '1.' + 'a'.repeat(400000); await call('put_backup', { p_key: k, p_data: b, p_n: 7 }); assert.equal((await call('get_backup', { p_key: k })).data, b); console.log('account, group, board, split code and backup work');
} finally { assert.equal(await call('delete_me', { p_key: k }), 'ok'); }
await assert.rejects(call('me', { p_key: k }), /not signed in/); console.log('ALL GOOD, and the test account is gone');
