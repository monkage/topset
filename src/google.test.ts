import assert from 'node:assert/strict';
import { test } from 'node:test';
process.env.EXPO_PUBLIC_TOPSET_URL = 'http://127.0.0.1:1'; process.env.EXPO_PUBLIC_TOPSET_KEY = 'test'; process.env.EXPO_PUBLIC_TOPSET_GOOGLE = 'test';

test('an answer from Google only counts with the word this page sent', async () => {
  const { readAnswer } = await import('./lib/google.web'), s = 'a'.repeat(48), now = 1e12, saved = JSON.stringify({ s, at: now - 60000 }), good = `#state=${s}&access_token=tok&expires_in=3599`;
  assert.equal(readAnswer(good, saved, now)?.pass?.token, 'tok');
  assert.deepEqual(readAnswer(`#state=${'b'.repeat(48)}&access_token=tok`, saved, now), { pass: null }, 'a link someone else made');
  assert.deepEqual(readAnswer(good, null, now), { pass: null }, 'nothing was asked'); assert.deepEqual(readAnswer(good, '{bad', now), { pass: null });
  assert.deepEqual(readAnswer(good, JSON.stringify({ s, at: now - 16 * 60000 }), now), { pass: null }, 'too old');
  assert.deepEqual(readAnswer('#state=&access_token=tok', JSON.stringify({ s: '', at: now }), now), null); assert.deepEqual(readAnswer('#state=x&access_token=tok', JSON.stringify({ s: 'x', at: now }), now), { pass: null }, 'a short word is never good enough');
  assert.deepEqual(readAnswer(`#state=${s}&error=access_denied`, saved, now), { pass: null }); assert.equal(readAnswer('#fight', saved, now), null);
});
test('the login file goes in the hidden folder, is read back, and replaces the old one', async () => {
  const G = await import('./drive'), { newSecret } = await import('./lock'), key = newSecret((n) => new Uint8Array(n).fill(7)), calls: { url: string; init: RequestInit }[] = [], real = globalThis.fetch;
  let reply = (_u: string): [number, string] => [200, '{}'];
  globalThis.fetch = (async (u: string, init: RequestInit) => { calls.push({ url: String(u), init }); const [c, t] = reply(String(u)); return new Response(t, { status: c }); }) as typeof fetch;
  try {
    await G.writeKept('tok', key, 'ihsan', null); let c = calls.pop()!; assert.match(c.url, /\/upload\/drive\/v3\/files\?uploadType=multipart/); assert.match(String(c.init.body), /"parents":\["appDataFolder"\]/); assert.ok(String(c.init.body).includes(key)); assert.equal((c.init.headers as Record<string, string>).Authorization, 'Bearer tok');
    await G.writeKept('tok', key, 'ihsan', 'id1'); c = calls.pop()!; assert.equal(c.init.method, 'PATCH'); assert.match(c.url, /files\/id1\?uploadType=media/);
    reply = (u) => (u.includes('alt=media') ? [200, JSON.stringify({ key, name: 'ihsan' })] : [200, '{"files":[{"id":"id1"}]}']); assert.deepEqual(await G.readKept('tok'), { id: 'id1', key, name: 'ihsan' });
    assert.ok(calls.every((q) => !q.url.includes('tok') && !q.url.includes(key)), 'never in an address');
    reply = (u) => (u.includes('alt=media') ? [200, 'rubbish'] : [200, '{"files":[{"id":"id1"}]}']); assert.deepEqual(await G.readKept('tok'), { id: 'id1', key: '', name: '' });
    reply = () => [200, '{"files":[]}']; assert.equal(await G.readKept('tok'), null);
    reply = () => [403, '{"error":{"errors":[{"reason":"storageQuotaExceeded"}]}}']; await assert.rejects(() => G.writeKept('tok', key, 'x', null), /storage is full/);
    reply = () => [403, '{"error":{"status":"PERMISSION_DENIED","message":"Request had insufficient authentication scopes."}}']; await assert.rejects(() => G.readKept('tok'), /one permission/);
  } finally { globalThis.fetch = real; }
});
