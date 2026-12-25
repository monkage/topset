import { LOCAL } from '../net';
import type { Pass } from './google';

// A browser goes to Google and comes back to this same page, with the answer after the # in the address.
const KEY = 'topset.google', FOLDER = 'https://www.googleapis.com/auth/drive.appdata', FRESH = 15 * 60000;
let back: { pass: Pass | null } | null = null, held: Pass | null = null;
/** Reads Google's answer. It only counts when it carries the same word this page sent along a few minutes ago. */
export function readAnswer(hash: string, saved: string | null, now: number): { pass: Pass | null } | null {
  const q = new URLSearchParams(hash.replace(/^#/, '')), state = q.get('state'); if (!state || !(q.has('access_token') || q.has('error'))) return null;
  let sent: { s?: unknown; at?: unknown } = {}; try { sent = JSON.parse(saved ?? '{}') ?? {}; } catch { /* nothing usable */ }
  const token = q.get('access_token'), ok = typeof sent.s === 'string' && sent.s.length >= 20 && sent.s === state && typeof sent.at === 'number' && now - sent.at < FRESH && now >= sent.at;
  return { pass: ok && token ? { token, mail: null } : null };
}
try {
  if (/[#&]state=/.test(location.hash)) {
    back = readAnswer(location.hash, localStorage.getItem(KEY), Date.now()); held = back?.pass ?? null;
    // The pass must not stay in the address or the history.
    if (back) { localStorage.removeItem(KEY); history.replaceState(null, '', location.pathname + location.search); }
  }
} catch { /* private mode */ }
/** The answer Google sent back when this page opened, once. */
export const returned = () => { const b = back; back = null; return b; };
export const ask = async (client: string): Promise<Pass | null> => {
  if (held) return held;
  const s = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, '0')).join('');
  localStorage.setItem(KEY, JSON.stringify({ s, at: Date.now() }));
  const q = new URLSearchParams({ client_id: client, redirect_uri: new URL('./', location.origin + location.pathname).href, response_type: 'token', scope: FOLDER, state: s, prompt: 'select_account' });
  location.assign(`${LOCAL ? `${LOCAL}/google/auth` : 'https://accounts.google.com/o/oauth2/v2/auth'}?${q}`);
  return new Promise(() => {}); // this page is on its way out
};
export const quiet = async (): Promise<Pass | null> => held;
export const forget = () => { held = null; };
