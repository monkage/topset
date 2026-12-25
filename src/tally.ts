import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { startOfWeek } from './engine';
import { needsInstall } from './install';
import { call, serverOn } from './net';
import { get } from './store';

// Counts how many people use Topset. Once a day the phone says "one more", with the kind of phone and the version. Never who it is.
// Everything it needs to know, such as whether it already said so today, stays on the phone.
const KEY = 'topset.tally', DAY = 86400000;
export interface Tally { off?: boolean; /** Whether this phone was new when it first ran a version that counts. */ fresh?: boolean; /** The day it first said so. */ first?: number; last?: number; back?: boolean }
export const dayOf = (t: number) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
/** What to send now, or null when there is nothing to say. */
export function next(q: Tally, now: number): { p_new: boolean; p_week: boolean; p_back: number | null } | null {
  const today = dayOf(now); if (q.off || q.last === today) return null;
  const n = q.first ? Math.round((today - q.first) / DAY) : 0;
  return { p_new: !q.first && !!q.fresh, p_week: !q.last || startOfWeek(q.last) !== startOfWeek(today), p_back: q.first && !q.back && n >= 7 && n <= 13 ? n : null };
}
export const readTally = async (): Promise<Tally> => { try { const v = JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}') as Tally; return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const save = (q: Tally) => AsyncStorage.setItem(KEY, JSON.stringify(q));
export const setCounted = async (on: boolean) => save({ ...(await readTally()), off: !on });
const phone = () => (Platform.OS === 'android' ? 'android' : typeof navigator !== 'undefined' && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) ? 'iphone' : 'other');
let busy = false;
export async function tally(app: string, now = Date.now()): Promise<void> {
  // Trying it in Safari does not count: that copy is left behind once it is on the Home Screen.
  const s = get(); if (!serverOn || busy || s.example || !s.agreed || needsInstall()) return; busy = true;
  try {
    // Somebody who agreed just now and has no workouts yet is new. Everyone else had Topset before the counting started.
    let q = await readTally(); if (q.fresh === undefined) { q = { ...q, fresh: now - s.agreed.at < DAY / 24 && !s.sessions.length }; await save(q); }
    const m = next(q, now); if (!m) return;
    await call('count_me', { ...m, p_phone: phone(), p_app: app });
    // A phone that is not new has no first day, so it is never part of "came back".
    const at = await readTally(); await save({ ...at, last: dayOf(now), ...(m.p_new ? { first: dayOf(now) } : {}), ...(m.p_back ? { back: true } : {}) });
  } catch { /* Offline, or a server without the counter. It tries again next time. */ } finally { busy = false; }
}
