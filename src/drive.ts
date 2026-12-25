import { tidy } from './lock';
import { LOCAL, NetError } from './net';

// Topset's own hidden folder in someone's Google Drive. It holds one small file with the login.
/** Told when Google no longer takes the pass. */
export const out = new Set<() => void>();
const API = LOCAL ? `${LOCAL}/google` : 'https://www.googleapis.com', NAME = 'topset-login.json';
export interface Kept { id: string; key: string; name: string }
async function drive(token: string, path: string, init: { method?: string; type?: string; body?: string } = {}): Promise<unknown> {
  const stop = new AbortController(), k = setTimeout(() => stop.abort(), 20000); let r: Response, text: string;
  try { r = await fetch(API + path, { method: init.method ?? 'GET', headers: { Authorization: `Bearer ${token}`, ...(init.type ? { 'Content-Type': init.type } : {}) }, body: init.body, signal: stop.signal }); text = await r.text(); }
  catch { throw new NetError('offline', 'Could not reach Google. Check that you are online and try again.'); } finally { clearTimeout(k); }
  if (r.ok) { try { return JSON.parse(text); } catch { return null; } }
  console.warn('google', r.status, text.slice(0, 300));
  if (r.status === 401) { out.forEach((f) => f()); throw new NetError('refused', 'Google logged you out. Try again.'); }
  if (/storageQuota/i.test(text)) throw new NetError('refused', 'Your Google storage is full. Free up a little and try again.');
  if (/insufficient/i.test(text)) throw new NetError('refused', 'Topset needs that one permission to keep your login. Try again and leave it ticked.');
  throw new NetError(r.status >= 500 ? 'offline' : 'refused', 'Google did not let that through. Try again in a bit.');
}
const at = (id: string) => `/drive/v3/files/${encodeURIComponent(id)}`;
/** The login kept in this Google account, or null when there is none. */
export async function readKept(token: string): Promise<Kept | null> {
  const r = (await drive(token, `/drive/v3/files?spaces=appDataFolder&orderBy=modifiedTime%20desc&pageSize=10&fields=files(id,name)&q=${encodeURIComponent(`name='${NAME}'`)}`)) as { files?: unknown } | null;
  const id = Array.isArray(r?.files) ? (r.files as { id?: unknown }[]).map((f) => f?.id).find((x): x is string => typeof x === 'string') : undefined; if (!id) return null;
  const d = (await drive(token, `${at(id)}?alt=media`)) as { key?: unknown; name?: unknown } | null;
  return { id, key: tidy(typeof d?.key === 'string' ? d.key : '') ?? '', name: typeof d?.name === 'string' ? d.name.slice(0, 15) : '' };
}
export async function writeKept(token: string, key: string, name: string, over: string | null): Promise<void> {
  const body = JSON.stringify({ about: 'This is how Topset knows you. Do not share it.', key, name });
  if (over) { await drive(token, `/upload${at(over)}?uploadType=media`, { method: 'PATCH', type: 'application/json', body }); return; }
  const cut = 'topset-cut', part = (s: string) => `--${cut}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${s}\r\n`;
  await drive(token, '/upload/drive/v3/files?uploadType=multipart&fields=id', { method: 'POST', type: `multipart/related; boundary=${cut}`, body: `${part(JSON.stringify({ name: NAME, parents: ['appDataFolder'] }))}${part(body)}--${cut}--` });
}
export const dropKept = (token: string, id: string) => drive(token, at(id), { method: 'DELETE' });
