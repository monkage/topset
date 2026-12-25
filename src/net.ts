// The Topset server is a Supabase project. Its address and its public key are filled in when the app is built.
// The public key only lets the app call the functions in server/setup.sql. It opens nothing else.
const at = (process.env.EXPO_PUBLIC_TOPSET_URL ?? '').trim().replace(/\/+$/, ''), key = (process.env.EXPO_PUBLIC_TOPSET_KEY ?? '').trim();
/** False when this build has no server. Everything online is left out then, and the rest works as always. */
export const serverOn = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(at) && key.startsWith('sb_publishable_') || (/^http:\/\/127\.0\.0\.1:\d+$/.test(at) && !!key);
/** True for a server on the same machine, used only for testing. */
export const LOCAL = /^http:\/\/127\.0\.0\.1:\d+$/.test(at) ? at : '';
/** What the server says about an account that was deleted. */
export const GONE = 'Topset does not know this account any more.';
export class NetError extends Error { constructor(public why: 'offline' | 'refused', text: string) { super(text); } }
const SAY: [RegExp, string][] = [
  [/name taken/, 'Someone already has that name.'], [/bad name/, 'Use 3 to 15 letters, numbers or underscores.'], [/too many tries/, 'That is enough tries for today. Come back tomorrow.'], [/no such code/, 'There is nothing with that code. Check it and try again.'],
  [/already fought/, 'You already fought them today. Come back tomorrow.'], [/not fighting/, 'They are not taking fights right now.'], [/group is full/, 'That group is full.'], [/too many groups/, 'You are in as many groups as you can be.'], [/not in group/, 'You are not in a group with them any more.'], [/not signed in/, GONE], [/too big/, 'That is too big to send.'], [/too short/, 'Write a little more first.'], [/not yours/, 'This is only for the person who runs Topset.'],
];
/** Calls one function on the server. */
export async function call(fn: string, args: Record<string, unknown> = {}): Promise<unknown> {
  if (!serverOn) throw new NetError('offline', 'This version of Topset has no server.');
  const stop = new AbortController(), k = setTimeout(() => stop.abort(), 20000); let r: Response, d: unknown;
  try { r = await fetch(`${at}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify(args), signal: stop.signal }); d = await r.json().catch(() => null); }
  catch { throw new NetError('offline', 'Could not reach Topset. Check that you are online and try again.'); } finally { clearTimeout(k); }
  const m = r.ok ? (d as { error?: unknown } | null)?.error : (d as { message?: unknown } | null)?.message ?? 'x';
  if (m !== undefined && m !== null) { const text = String(m); throw new NetError(r.status >= 500 ? 'offline' : 'refused', SAY.find(([q]) => q.test(text))?.[1] ?? 'That did not work. Try again in a bit.'); }
  return d;
}
