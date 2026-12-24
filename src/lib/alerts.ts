import * as Background from 'expo-background-task';
import * as Notifications from 'expo-notifications';
import * as Tasks from 'expo-task-manager';

export interface Told { title: string; body: string }
export type Leave = 'yes' | 'no' | 'ask';
const JOB = 'topset-fights', ID = 'fight';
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
export const hush = () => Notifications.dismissNotificationAsync(ID).catch(() => {});
/** Calls back when a fight alert was tapped, also when that tap opened the app. */
export function onTap(go: () => void): () => void {
  const is = (r: Notifications.NotificationResponse | null | undefined) => r?.notification.request.identifier === ID;
  try { if (is(Notifications.getLastNotificationResponse())) { Notifications.clearLastNotificationResponse(); go(); } } catch { /* nothing was tapped */ }
  const s = Notifications.addNotificationResponseReceivedListener((r) => { if (is(r)) { Notifications.clearLastNotificationResponse(); go(); } }); return () => s.remove();
}
