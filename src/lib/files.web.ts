import { useEffect, useState } from 'react';

// Videos and photos live in the browser's IndexedDB, next to the rest of the data.
const open = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('topset-files', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function run<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> { const db = await open(); return new Promise((ok, no) => { const r = f(db.transaction('f', mode).objectStore('f')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); }
const live = new Map<string, string>();
const pick = (accept: string) => new Promise<globalThis.File | null>((done) => {
  const i = document.createElement('input');
  // Safari can forget an input that is not on the page, and then the file never arrives.
  const end = (f: globalThis.File | null) => { i.remove(); done(f); };
  i.type = 'file'; i.accept = accept; i.style.display = 'none'; document.body.appendChild(i); i.onchange = () => end(i.files?.[0] ?? null); i.oncancel = () => end(null); i.click();
});
async function keep(accept: string, name: string) {
  const f = await pick(accept); if (!f) return null;
  const key = `db:${name}-${Date.now()}`;
  live.set(key, URL.createObjectURL(f));
  try { await run('readwrite', (s) => s.put(f, key)); } catch { /* Private browsing: it still works until the page closes. */ }
  return key;
}
export const pickClip = (id: string) => keep('video/*', id);
export const pickPhoto = () => keep('image/*', 'photo');
export function useFileUri(p: string): string | null {
  const [u, setU] = useState<string | null>(live.get(p) ?? null);
  useEffect(() => {
    if (live.has(p)) { setU(live.get(p)!); return; }
    let on = true;
    run<Blob | undefined>('readonly', (s) => s.get(p)).then((b) => { if (!b) return; live.set(p, URL.createObjectURL(b)); if (on) setU(live.get(p)!); }).catch(() => {});
    return () => { on = false; };
  }, [p]);
  return u;
}
export function dropFile(p: string) { const u = live.get(p); if (u) URL.revokeObjectURL(u); live.delete(p); run('readwrite', (s) => s.delete(p)).catch(() => {}); }
export const hasFile = (_p: string) => true;
export async function wipeFiles() { live.forEach((u) => URL.revokeObjectURL(u)); live.clear(); try { await run('readwrite', (s) => s.clear()); } catch { /* nothing there */ } }
/** iPhones get the share menu with a real file. Anywhere that refuses, the text is copied. */
export async function shareText(text: string, name: string, mime: string): Promise<'shared' | 'copied' | 'saved'> {
  const f = new globalThis.File([text], name, { type: mime });
  try { if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], title: name }); return 'shared'; } } catch (e) { if (e instanceof DOMException && e.name === 'AbortError') throw e; }
  await navigator.clipboard.writeText(text); return 'copied';
}
export async function openAny(onPick?: (name: string) => void): Promise<{ name: string; bytes: Uint8Array } | null> { const f = await pick('.csv,.xlsx,.tsv,.txt,text/csv,text/plain'); if (!f) return null; onPick?.(f.name); await new Promise((ok) => setTimeout(ok, 80)); if (f.size > 40 * 1024 * 1024) throw new Error('That file is too big.'); return { name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) }; }
export async function shareWords(text: string): Promise<'shared' | 'copied'> { try { if (navigator.share) { await navigator.share({ text }); return 'shared'; } } catch (e) { if (e instanceof DOMException && e.name === 'AbortError') return 'shared'; } await navigator.clipboard.writeText(text); return 'copied'; }
export async function openText(): Promise<string | null> { const f = await pick('.json,.txt'); return f ? f.text() : null; }
export async function photoOnce(): Promise<string | null> { const f = await pick('image/*'); if (!f) return null; if (f.size > 30 * 1024 * 1024) throw new Error('That photo is too big.'); return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(f); }); }
/** iPhones get the share menu, where the picture can also be saved. Browsers without one download it. */
export async function shareImage(jpg: string, name: string): Promise<boolean> {
  const f = new globalThis.File([Uint8Array.from(atob(jpg), (c) => c.charCodeAt(0))], name, { type: 'image/jpeg' });
  try { if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); return true; } } catch (e) { if (e instanceof DOMException && e.name === 'AbortError') return true; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); return true;
}
