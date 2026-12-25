import { useSyncExternalStore } from 'react';
import { ask, forget, quiet, returned, type Pass } from './lib/google';
import { dropKept, out, readKept, writeKept, type Kept } from './drive';
import { GONE, LOCAL, NetError, serverOn } from './net';
import { comeBack, deleteAccount, find, join, type Waiting } from './online';
import { get, set } from './store';

// Logging in with Google. The Topset server never hears about it: the recovery code is kept in a hidden folder of the person's own Google Drive
// that only Topset can open, and is read back from there on a new phone.
const client = (process.env.EXPO_PUBLIC_TOPSET_GOOGLE ?? '').trim();
/** False until the app is built with a Google client. The button is left out then. */
export const googleOn = serverOn && (LOCAL ? client === 'test' : /^[\w-]+\.apps\.googleusercontent\.com$/.test(client));

// ---------- What happens after Google says yes
export type Next =
  | { at: 'linked' } /** This phone's account is now in Google too. */
  | { at: 'found'; w: Waiting } /** An account to bring back. */
  | { at: 'name' } /** Nothing there yet: a new account needs a name. */
  | { at: 'clash'; mine: string; theirs: string }; /** This phone and this Google account belong to two different accounts. */
let pass: Pass | null = null, kept: Kept | null = null; out.add(() => { forget(); pass = null; });
const mark = () => set((s) => (s.online ? { online: { ...s.online, google: true, noted: true } } : {}));
/** Looks up a login. Null when that account was deleted, so a dead login never blocks a new one. */
const alive = async (code: string) => { if (!code) return null; try { return await find(code); } catch (e) { if (e instanceof NetError && e.message === GONE) return null; throw e; } };
/** Null when the person backed out. */
export async function go(): Promise<Next | null> {
  pass = await ask(client).catch((e: unknown) => { console.warn('google', String(e)); throw new NetError('refused', 'Google login did not open on this phone. Try again, or use a recovery code.'); });
  return pass ? sort() : null;
}
export async function sort(): Promise<Next> {
  if (!pass) throw new NetError('refused', 'Google logged you out. Try again.');
  const mine = get().example ? null : get().online; kept = await readKept(pass.token);
  if (mine && kept?.key === mine.key) { mark(); return { at: 'linked' }; }
  const w = kept ? await alive(kept.key) : null;
  if (!mine) return w ? { at: 'found', w } : { at: 'name' };
  if (w) return { at: 'clash', mine: mine.name, theirs: w.online.name };
  await link(); return { at: 'linked' };
}
/** Puts this phone's account in Google, over whatever login was there. */
export async function link(): Promise<void> {
  const o = get().online; if (!o || !pass) throw new NetError('refused', 'Google logged you out. Try again.');
  await writeKept(pass.token, o.key, o.name, kept?.id ?? null); mark();
}
/** Makes a new account and keeps its login in Google. */
export async function start(name: string): Promise<void> { if (!get().online) await join(name, { weights: false, split: false }); await link(); }
/** Signs in on this phone. */
export function bring(w: Waiting, text: string | null): number { const n = comeBack(w, text); if (text) set({ setUp: true }); mark(); return n; }
export const mailOf = () => pass?.mail ?? null;
/** Deletes the account, and the login in Google when that can be done without asking. */
export async function deleteAll(): Promise<void> {
  const linked = googleOn && !!get().online?.google, key = get().online?.key; await deleteAccount(); if (!linked) return;
  try { const p = pass ?? (await quiet()); if (!p) return; const k = await readKept(p.token); if (k && k.key === key) await dropKept(p.token, k.id); } catch (e) { console.warn('google', String(e)); }
}

// ---------- The page on top of everything, open or not
const first = googleOn ? returned() : null; let open = !!first; const ears = new Set<() => void>();
/** How far someone got. Kept here because bringing an account back swaps the whole app underneath the page, which starts the page again. */
let step: Next | null = null; export const stepNow = () => step; export const setStep = (q: Next | null) => { step = q; };
/** Whether the browser has just come back from Google, and with what. */
let came = first ? { ok: !!first.pass } : null; export const cameBack = () => came;
export const showGoogle = (to: boolean) => { open = to; if (!to) { pass = null; kept = null; step = null; came = null; forget(); } ears.forEach((f) => f()); };
export const useGoogle = () => useSyncExternalStore((f) => { ears.add(f); return () => { ears.delete(f); }; }, () => open, () => open);
