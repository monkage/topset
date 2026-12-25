// Reads the totals the way the keeper does, and checks them: node tools/phone/count.mjs <new> <today>
const at = 'http://127.0.0.1:5544', K = 'c'.repeat(43), rpc = async (f, a) => (await fetch(`${at}/rest/v1/rpc/${f}`, { method: 'POST', body: JSON.stringify(a) })).json();
await rpc('sign_up', { p_key: K, p_name: 'count_check' }); await fetch(`${at}/root`, { method: 'POST', body: "insert into public.keepers select id from public.profiles where name = 'count_check' on conflict do nothing" });
const r = await rpc('read_counts', { p_key: K }); console.log(JSON.stringify({ ...r, days: undefined })); process.exit(r.new === +process.argv[2] && r.today === +process.argv[3] && r.android === r.week ? 0 : 1);
