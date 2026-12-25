import { AppState as Phone } from 'react-native';
import { useSyncExternalStore } from 'react';
import { bool, list, num, obj, one, open as openBackup, pack, str, wrap } from './backup';
import { cardOf, monthKey, pointsOf, readBoard, readBout, readBouts, readCard, readFriend, readSelf, type Bout, type Card, type Friend, type Mate, type Self } from './card';
import { aimFor } from './engine';
import { forgetTold } from './alerts';
import { hush } from './lib/alerts';
import { device } from './lib/device';
import { random } from './lib/random';
import { authKey, lock, newSecret, tidy, unlock } from './lock';
import { call, NetError, serverOn } from './net';
import { readShare, type ShareSplit } from './pack';
import { rankOf } from './rank/rank';
import { get, restore, set, watch, type Online } from './store';

export { serverOn };
/** Working out the key takes a moment, so it is done once. */
let keyOf: { s: string; k: string } | null = null;
const auth = () => { const s = get().online?.key; if (!s) throw new NetError('refused', 'You are not signed in.'); if (keyOf?.s !== s) keyOf = { s, k: authKey(s) }; return keyOf.k; };
const patch = (p: Partial<Online>) => set((s) => (s.online ? { online: { ...s.online, ...p } } : {}));
const need = <X,>(x: X | undefined | null): X => { if (x === undefined || x === null) throw new NetError('offline', 'The answer made no sense. Update Topset and try again.'); return x; };
const take = (raw: unknown): Self => { const s = need(readSelf(raw)); patch({ id: s.id, name: s.name, wins: s.wins, losses: s.losses, groups: s.groups, mail: s.mail }); return s; };

// ---------- News: fights that others started
let news: Bout[] = []; const ears = new Set<() => void>(), ring = () => ears.forEach((f) => f());
export const useNews = () => useSyncExternalStore((f) => { ears.add(f); return () => { ears.delete(f); }; }, () => news, () => news);
export const seenNews = (id: string) => { news = news.filter((q) => q.id !== id); ring(); };

// ---------- Account
/** Weights and splits stay private until someone chooses to show them. */
export const PRIVATE: Online['show'] = { weights: false, split: false, fights: true };
export async function join(name: string, show: Pick<Online['show'], 'weights' | 'split'>): Promise<void> {
  const secret = newSecret(random), s = need(readSelf(await call('sign_up', { p_key: authKey(secret), p_name: name.trim() })));
  set({ online: { key: secret, id: s.id, name: s.name, groups: s.groups, wins: s.wins, losses: s.losses, show: { ...PRIVATE, ...show }, backup: true, saved: null } });
  await Promise.allSettled([send(true), backUp(true)]);
}
export interface Waiting { online: Online; now: { text: string; n: number; at: string } | null; old: { text: string; n: number; at: string } | null }
/** Looks up an account by its recovery code, without changing anything yet. */
export async function find(code: string): Promise<Waiting> {
  const secret = tidy(code); if (!secret) throw new NetError('refused', 'That is not a full recovery code. It has 28 letters and numbers.');
  const p_key = authKey(secret), s = need(readSelf(await call('me', { p_key }))), b = s.backup ? ((await call('get_backup', { p_key })) as Record<string, unknown> | null) : null;
  const one = (d: unknown, at: unknown) => { if (typeof d !== 'string') return null; try { const text = unlock(secret, d), n = (openBackup(text).sessions as unknown[]).length; return { text, n, at: String(at) }; } catch { return null; } };
  // What was shown before stays the way it was. If that cannot be looked up, it stays private.
  const show = await call('profile_of', { p_key, p_id: s.id }).then((r) => { const c = readCard((r as { card?: unknown }).card), f = readFriend(r); return { weights: !!c && [...c.lifts, ...c.recent.flatMap((q) => q.l)].some((l) => l.w !== undefined), split: !!c?.split, fights: f?.fights ?? true }; }).catch(() => PRIVATE);
  return { online: { key: secret, id: s.id, name: s.name, groups: s.groups, wins: s.wins, losses: s.losses, show, backup: true, saved: s.backup ? { at: Date.parse(s.backup.at) || Date.now(), n: s.backup.n } : null, noted: true }, now: one(b?.data, b?.at), old: one(b?.old_data, b?.old_at) };
}
/** Signs in on this phone, and puts a backup in the app when one was chosen. */
export function comeBack(w: Waiting, text: string | null): number { const n = text ? restore(text) : 0; set({ online: w.online }); void send(true); return n; }
export async function rename(name: string) { take(await call('rename_me', { p_key: auth(), p_name: name.trim() })); }
/** Deletes everything about you on the server. What is on the phone stays. */
export async function deleteAccount() { await call('delete_me', { p_key: auth() }); set({ online: null }); news = []; ring(); void forgetTold(); }
/** Forgets the account on this phone only. */
export const signOut = () => { set({ online: null }); news = []; ring(); void forgetTold(); };

// ---------- What friends see
let sent = '', sentAt = 0, going: Promise<void> | null = null;
export function myCard(now = Date.now()): Card { const s = get(); return cardOf(s, rankOf(s.sessions, { sex: s.me?.sex ?? s.about?.sex ?? null, body: s.body }), s.online?.show ?? PRIVATE, now); }
/** Sends your card if something changed, and picks up news. */
export function send(force = false): Promise<void> {
  if (!serverOn || !get().online || get().example) return Promise.resolve();
  return (going ??= (async () => {
    const s = get(), o = s.online!, now = Date.now(), k = rankOf(s.sessions, { sex: s.me?.sex ?? s.about?.sex ?? null, body: s.body }), card = cardOf(s, k, o.show, now), body = { p_card: card, p_points: pointsOf(s.sessions, (w) => aimFor(w, s.weekGoal, s.aims), now), p_month: monthKey(now), p_step: k.step ?? 0, p_streak: card.streak, p_fights: o.show.fights }, text = JSON.stringify(body);
    if (!force && text === sent && now - sentAt < 10 * 60000) return;
    const r = (await call('put_card', { p_key: auth(), ...body })) as { news?: unknown }; if (get().online?.key !== o.key) return; take(r); sent = text; sentAt = now;
    const got = readBouts(r.news) ?? []; if (got.length) { void hush(); news = [...news, ...got.filter((q) => !news.some((n) => n.id === q.id))].slice(-5); ring(); }
  })().finally(() => { going = null; }));
}
export const setAlerts = (alerts: boolean) => patch({ alerts });
export const setShow = (p: Partial<Online['show']>) => { set((s) => (s.online ? { online: { ...s.online, show: { ...s.online.show, ...p } } } : {})); void send(true).catch(() => {}); };

// ---------- Groups, friends, fights
export const newGroup = async (name: string) => { const old = new Set(get().online?.groups.map((g) => g.id)), s = take(await call('new_group', { p_key: auth(), p_name: name })); return s.groups.find((g) => !old.has(g.id))!; };
export const joinGroup = async (code: string) => { const old = new Set(get().online?.groups.map((g) => g.id)), s = take(await call('join_group', { p_key: auth(), p_code: code })); return s.groups.find((g) => !old.has(g.id)) ?? s.groups.find((g) => g.code === code.toUpperCase().replace(/[^A-Z0-9]/g, '')) ?? null; };
export const leaveGroup = async (id: string, who?: string) => { take(await call('leave_group', { p_key: auth(), p_group: id, ...(who ? { p_who: who } : {}) })); };
export const boardOf = async (id: string): Promise<Mate[]> => need(readBoard(await call('board', { p_key: auth(), p_group: id, p_month: monthKey() })));
export const friendOf = async (id: string): Promise<{ who: Friend; card: Card | null }> => { const r = await call('profile_of', { p_key: auth(), p_id: id }); return { who: need(readFriend(r)), card: readCard((r as { card?: unknown }).card) }; };
export const fightThem = async (id: string): Promise<Bout> => { await send(true); const b = need(readBout(await call('fight', { p_key: auth(), p_id: id }))); set((s) => (s.online ? { online: { ...s.online, wins: s.online.wins + Number(b.won), losses: s.online.losses + Number(!b.won) } } : {})); return b; };
export const pastFights = async (): Promise<Bout[]> => need(readBouts(await call('past_fights', { p_key: auth() })));

// ---------- Splits by code
export const shareCode = async (q: ShareSplit): Promise<string> => { const c = await call('share_split', { p_key: auth(), p_data: q }); return String(c); };
export const splitBy = async (code: string): Promise<{ split: ShareSplit; by: string | null }> => { const r = (await call('read_split', { p_code: code })) as { data?: unknown; by?: unknown }; return { split: need(readShare(r.data)), by: typeof r.by === 'string' ? r.by.slice(0, 15) : null }; };

// ---------- Feedback
export interface Letter { id: number; kind: 'broken' | 'idea' | 'good' | 'other'; text: string; name: string; app: string; phone: string; fresh: boolean; at: string }
const readLetters = list(obj<Letter>({ id: num(1, 1e15), kind: one('broken' as const, 'idea' as const, 'good' as const, 'other' as const), text: str(2000), name: str(40), app: str(40), phone: str(60), fresh: bool, at: str(40) }, {}), 300);
/** Works without an account, and never says who is signed in. */
export const sendFeedback = async (kind: Letter['kind'], text: string, name: string, app: string): Promise<void> => { await call('send_feedback', { p_kind: kind, p_text: text, p_name: name, p_app: app, p_phone: device() }); };
export const readFeedback = async (): Promise<Letter[]> => { const r = need(readLetters(await call('read_feedback', { p_key: auth() }))), m = get().online?.mail; if (m) patch({ mail: { ...m, n: 0 } }); return r; };
export const dropFeedback = async (id: number): Promise<void> => { await call('drop_feedback', { p_key: auth(), p_id: id }); };

// ---------- How many people use it
export interface Numbers { new: number; today: number; week: number; before: number; /** New at least a week ago, and how many of them opened it again the week after. */ tried: number; back: number; android: number; iphone: number; friends: number; days: { t: number; open: number; new: number }[]; apps: { v: string; n: number }[] }
const N = num(0, 1e9), readNumbers = obj<Numbers>({ new: N, today: N, week: N, before: N, tried: N, back: N, android: N, iphone: N, friends: N, days: list(obj<Numbers['days'][number]>({ t: num(0, 1e14), open: N, new: N }, {}), 40), apps: list(obj<Numbers['apps'][number]>({ v: str(12), n: N }, {}), 10) }, {});
export const numbers = async (): Promise<Numbers> => need(readNumbers(await call('read_counts', { p_key: auth() })));

// ---------- Backup
let packed = '', tried = 0, saving = false;
/** Locks everything on the phone and sends it. The server cannot open it. */
export async function backUp(force = false): Promise<boolean> {
  const s = get(), o = s.online; if (!serverOn || !o?.backup || saving || !s.ready || s.trouble || s.example) return false;
  const text = pack(s); if (!force && text === packed) return true; saving = true; tried = Date.now();
  // An empty app never writes over a backup that has workouts in it.
  if (!s.sessions.length && (o.saved?.n ?? 0) > 0) { saving = false; return false; }
  try { await new Promise((ok) => setTimeout(ok, 0)); await call('put_backup', { p_key: auth(), p_data: lock(o.key, wrap(text), random), p_n: s.sessions.length }); packed = text; if (get().online?.key === o.key) patch({ saved: { at: Date.now(), n: s.sessions.length } }); return true; }
  catch (e) { console.warn('online backup', String(e)); if (force) throw e; return false; } finally { saving = false; }
}
/** Keeps the card and the backup up to date by themselves. */
export function startOnline(): () => void {
  if (!serverOn) return () => {};
  let n = get().sessions.length, k: ReturnType<typeof setTimeout> | undefined; const quiet = () => { if (get().active) return; send().catch(() => {}); if (Date.now() - tried > 60000 || get().sessions.length !== get().online?.saved?.n) backUp().catch(() => {}); };
  const off = watch(() => { const m = get().sessions.length; if (m === n) return; n = m; clearTimeout(k); k = setTimeout(quiet, 5000); });
  const sub = Phone.addEventListener('change', (s) => { if (s === 'active') { clearTimeout(k); k = setTimeout(quiet, 2500); } else if (s === 'background' && !get().active && Date.now() - tried > 15 * 60000) backUp().catch(() => {}); });
  k = setTimeout(quiet, 4000);
  return () => { off(); sub.remove(); clearTimeout(k); };
}
