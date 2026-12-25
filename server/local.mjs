// The server on your own computer, for trying things: npm i --no-save @electric-sql/pglite && node server/local.mjs
// With TOPSET_ROOT=1 it also runs any SQL sent to /root. Only for tests.
// Then build with EXPO_PUBLIC_TOPSET_URL=http://127.0.0.1:5544 and EXPO_PUBLIC_TOPSET_KEY=test
import { PGlite } from '@electric-sql/pglite'; import fs from 'node:fs'; import http from 'node:http';
const db = new PGlite(); await db.exec('create role anon nologin; create role authenticated nologin; grant usage on schema public to anon, authenticated;'); await db.exec(fs.readFileSync('server/setup.sql', 'utf8')); await db.exec('set role anon');
// A stand-in for Google's login page and hidden Drive folder, so the login can be tried without a Google account.
const files = new Map(), google = (q, r, b, h) => {
  const u = new URL(q.url, 'http://x'), id = /\/files\/([^/?]+)/.exec(u.pathname)?.[1], say = (c, x) => { r.writeHead(c, h); r.end(x === undefined ? '' : JSON.stringify(x)); };
  if (u.pathname === '/google/auth') { const p = u.searchParams; r.writeHead(302, { Location: `${p.get('redirect_uri')}#state=${p.get('state')}&${process.env.TOPSET_NO ? 'error=access_denied' : 'access_token=test&token_type=Bearer&expires_in=3599'}` }); r.end(); return; }
  if (q.headers.authorization !== 'Bearer test') return say(401, { error: 'token' });
  if (q.method === 'GET' && !id) return say(200, { files: [...files].map(([k, f]) => ({ id: k, name: f.name })) });
  if (q.method === 'GET') return files.has(id) ? say(200, files.get(id).data) : say(404, {});
  if (q.method === 'POST') { const [meta, data] = b.split(/--topset-cut(?:--)?(?:\r\n)?/).filter(Boolean).map((x) => JSON.parse(x.slice(x.indexOf('\r\n\r\n')))); if (meta.parents?.[0] !== 'appDataFolder') return say(400, {}); const k = `f${files.size + 1}`; files.set(k, { name: meta.name, data }); return say(200, { id: k }); }
  if (q.method === 'PATCH' && files.has(id)) { files.get(id).data = JSON.parse(b); return say(200, { id }); }
  if (q.method === 'DELETE') { files.delete(id); r.writeHead(204, h); r.end(); return; }
  say(404, {});
};
http.createServer((q, r) => { let b = ''; q.on('data', (d) => (b += d)); q.on('end', async () => { const h = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, content-type, apikey', 'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS', 'Content-Type': 'application/json' }; if (process.env.TOPSET_ROOT && q.url === '/root') { await db.exec('reset role'); await db.exec(b); await db.exec('set role anon'); r.end('ok'); return; } if (q.url.startsWith('/google/') && q.method !== 'OPTIONS') { google(q, r, b, { ...h, 'Cache-Control': 'no-store' }); return; } if (q.method === 'OPTIONS') { r.writeHead(200, h); r.end(); return; }
  const f = /^\/rest\/v1\/rpc\/(\w+)$/.exec(q.url)?.[1], a = JSON.parse(b || '{}'), k = Object.keys(a); try { const x = await db.query(`select public.${f}(${k.map((n, i) => `${n} => $${i + 1}`).join(',')}) as r`, k.map((n) => (a[n] && typeof a[n] === 'object' ? JSON.stringify(a[n]) : a[n]))); r.writeHead(200, h); r.end(JSON.stringify(x.rows[0].r)); } catch (e) { console.log(f, e.message); r.writeHead(400, h); r.end(JSON.stringify({ message: e.message })); } }); }).listen(5544, '127.0.0.1', () => console.log('up'));
