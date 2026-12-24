import AsyncStorage from '@react-native-async-storage/async-storage';
import { say } from './lib/alerts';
import { authKey } from './lock';
import { call, serverOn } from './net';
import { atNight, readWaiting, wording } from './waiting';

const TOLD = 'topset-told';
/** Forgets which fights were announced, for signing out and starting over. */
export const forgetTold = () => AsyncStorage.removeItem(TOLD).catch(() => {});
/** Runs in the background every few hours, with the app closed. It only asks; it never marks a fight as seen or changes your data. */
export async function checkFights(now = new Date()): Promise<void> {
  if (!serverOn || atNight(now.getHours())) return;
  const raw = await AsyncStorage.getItem('topset.v1'); if (!raw) return;
  const o = (JSON.parse(raw) as { online?: { key?: unknown; alerts?: unknown } | null }).online;
  if (!o || typeof o.key !== 'string' || o.alerts === false) return;
  const all = readWaiting(await call('waiting', { p_key: authKey(o.key) })) ?? [], old: unknown = JSON.parse((await AsyncStorage.getItem(TOLD)) ?? '[]'), told = new Set(Array.isArray(old) ? old : []);
  const fresh = all.filter((q) => !told.has(q.id)), text = wording(fresh); if (!text) return;
  if (await say(text)) await AsyncStorage.setItem(TOLD, JSON.stringify(all.map((q) => q.id)));
}
