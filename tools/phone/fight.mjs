// Someone in the group starts a fight with the phone's account: node tools/phone/fight.mjs CODE -> prints their name
const call = async (f, a) => { const r = await fetch(`http://127.0.0.1:5544/rest/v1/rpc/${f}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(a) }); const d = await r.json(); if (!r.ok) throw new Error(f + ' ' + JSON.stringify(d)); return d; };
const k = 'r'.repeat(43), m = new Date().toISOString().slice(0, 7);
await call('sign_up', { p_key: k, p_name: 'RackHog' }); const me = await call('join_group', { p_key: k, p_code: process.argv[2] });
await call('put_card', { p_key: k, p_card: { v: 1, stats: { workouts: 1, effort: 1, gain: 0, strength: 1 } }, p_points: 5, p_month: m, p_step: 1, p_streak: 0, p_fights: true });
const who = (await call('board', { p_key: k, p_group: me.groups[0].id, p_month: m })).find((q) => q.name === 'gym_tester'); await call('fight', { p_key: k, p_id: who.id }); console.log('RackHog');
