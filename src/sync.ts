import { mergeHealth, outgoing } from './health';
import { linkHealth, readHealth, sendHealth } from './lib/health';
import { get, set } from './store';

let busy = false;
/** Reads new data in and sends new workouts out. Quiet: anything that fails is tried again next time. */
export async function syncHealth(force = false): Promise<boolean> {
  const { health } = get(); if (!health.on || busy || (!force && Date.now() - health.last < 10 * 60000)) return false;
  busy = true;
  try {
    const at = Date.now(), h = await readHealth(health.got); if (!h) return false;
    set((s) => ({ ...mergeHealth(s, h), ...(h.cm ? { healthCm: h.cm, ...(s.me && s.healthCm !== h.cm ? { me: { ...s.me, cm: h.cm } } : {}) } : {}) }));
    await sendHealth(health.got, outgoing(get(), health.sent));
    set((s) => ({ health: { ...s.health, last: at, sent: at } }));
    return true;
  } catch { return false; } finally { busy = false; }
}
export async function connectHealth(): Promise<'ok' | 'missing' | 'denied'> {
  const got = await linkHealth(); if (got === 'missing') return 'missing'; if (!got.length) return 'denied';
  // Only what happens from now on is sent out, so old history is not dumped into other apps.
  set((s) => ({ health: { on: true, got, last: 0, sent: s.health.sent || Date.now() } }));
  await syncHealth(true); return 'ok';
}
