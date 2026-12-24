import * as Background from 'expo-background-task';
import * as Notifications from 'expo-notifications';
import * as Tasks from 'expo-task-manager';

export interface Told { title: string; body: string }
export type Leave = 'yes' | 'no' | 'ask';
const JOB = 'topset-fights', ID = 'fight', MAIL = 'mail';
/** Whether this device can look for fights while the app is closed. */
export const canAlert = true;
/** Has to run as soon as the app's code loads, because Android starts that code without opening the app. */
export const listen = (check: () => Promise<void>) => Tasks.defineTask(JOB, async () => { try { await check(); return Background.BackgroundTaskResult.Success; } catch (e) { console.warn('fight check', String(e)); return Background.BackgroundTaskResult.Failed; } });
/** Starts or stops looking. Android picks the exact moment, and waits longer when the battery is low. */
export async function watchFights(on: boolean): Promise<void> {
  try { const has = await Tasks.isTaskRegisteredAsync(JOB); if (on && !has) await Background.registerTaskAsync(JOB, { minimumInterval: 180 }); else if (!on && has) await Background.unregisterTaskAsync(JOB); } catch { /* The app still shows fights when it is opened. */ }
}
export async function leave(): Promise<Leave> { try { const q = await Notifications.getPermissionsAsync(); return q.granted ? 'yes' : q.canAskAgain ? 'ask' : 'no'; } catch { return 'no'; } }
export async function askLeave(): Promise<boolean> { try { await channel(); return (await Notifications.requestPermissionsAsync()).granted; } catch { return false; } }
const channel = () => Notifications.setNotificationChannelAsync('fights', { name: 'Fights', importance: Notifications.AndroidImportance.DEFAULT });
export async function say(q: Told): Promise<boolean> {
  if ((await leave()) !== 'yes') return false;
  await channel(); await Notifications.scheduleNotificationAsync({ identifier: ID, content: { ...q, data: { to: 'Friends' } }, trigger: { channelId: 'fights' } }); return true;
}
/** For whoever gets the feedback. */
export async function sayMail(n: number): Promise<boolean> {
  if ((await leave()) !== 'yes') return false;
  await Notifications.setNotificationChannelAsync(MAIL, { name: 'Feedback', importance: Notifications.AndroidImportance.DEFAULT }); await Notifications.scheduleNotificationAsync({ identifier: MAIL, content: { title: n === 1 ? 'Someone sent feedback' : `${n} new messages of feedback`, body: 'Tap to read it.' }, trigger: { channelId: MAIL } }); return true;
}
export const hushMail = () => Notifications.dismissNotificationAsync(MAIL).catch(() => {});
export const hush = () => Notifications.dismissNotificationAsync(ID).catch(() => {});
/** Calls back when one of these alerts was tapped, also when that tap opened the app. */
export function onTap(go: (to: 'Friends' | 'Inbox') => void): () => void {
  const is = (r: Notifications.NotificationResponse | null | undefined) => { const id = r?.notification.request.identifier; return id === ID ? 'Friends' : id === MAIL ? 'Inbox' : null; };
  try { const to = is(Notifications.getLastNotificationResponse()); if (to) { Notifications.clearLastNotificationResponse(); go(to); } } catch { /* nothing was tapped */ }
  const s = Notifications.addNotificationResponseReceivedListener((r) => { const to = is(r); if (to) { Notifications.clearLastNotificationResponse(); go(to); } }); return () => s.remove();
}
