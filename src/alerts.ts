import AsyncStorage from '@react-native-async-storage/async-storage';
import { say, sayMail } from './lib/alerts';
import { authKey } from './lock';
import { call, serverOn } from './net';
import { readSelf } from './card';
import { atNight, readWaiting, wording } from './waiting';

const TOLD = 'topset-told', READ = 'topset-told-mail';
/** Forgets which fights were announced, for signing out and starting over. */
export const forgetTold = () => AsyncStorage.multiRemove([TOLD, READ]).catch(() => {});
/** Whoever gets the feedback hears about each batch once. */
async function checkMail(key: string): Promise<void> {
  const m = readSelf(await call('me', { p_key: authKey(key) }))?.mail; if (!m?.n) return;
  if (m.last > Number((await AsyncStorage.getItem(READ)) ?? 0) && (await sayMail(m.n))) await AsyncStorage.setItem(READ, String(m.last));
}
/** Runs in the background every few hours, with the app closed. It only asks; it never marks a fight as seen or changes your data. */
export async function checkFights(now = new Date()): Promise<void> {
  if (!serverOn || atNight(now.getHours())) return;
  const raw = await AsyncStorage.getItem('topset.v1'); if (!raw) return;
  const o = (JSON.parse(raw) as { online?: { key?: unknown; alerts?: unknown; mail?: unknown } | null }).online;
  if (!o || typeof o.key !== 'string' || o.alerts === false) return;
  if (o.mail) await checkMail(o.key).catch((e) => console.warn('feedback check', String(e)));
  const all = readWaiting(await call('waiting', { p_key: authKey(o.key) })) ?? [], old: unknown = JSON.parse((await AsyncStorage.getItem(TOLD)) ?? '[]'), told = new Set(Array.isArray(old) ? old : []);
  const fresh = all.filter((q) => !told.has(q.id)), text = wording(fresh); if (!text) return;
  if (await say(text)) await AsyncStorage.setItem(TOLD, JSON.stringify(all.map((q) => q.id)));
}
