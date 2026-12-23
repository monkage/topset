import type { Reminder } from '../health';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
export const canRemind = true;
/** Replaces every weekly reminder with this list. Returns false when notifications are not allowed. */
export async function setReminders(list: Reminder[], hour: number, minute: number): Promise<boolean> {
  try {
    const old = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(old.filter((q) => q.identifier.startsWith('day-')).map((q) => Notifications.cancelScheduledNotificationAsync(q.identifier)));
    if (!list.length) return true;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('days', { name: 'Workout days', importance: Notifications.AndroidImportance.DEFAULT });
    if (!(await Notifications.requestPermissionsAsync()).granted) return false;
    // Weekdays here run from Sunday as 1.
    await Promise.all(list.map((q) => Notifications.scheduleNotificationAsync({ identifier: `day-${q.day}`, content: { title: q.title, body: q.body }, trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: ((q.day + 1) % 7) + 1, hour, minute, channelId: 'days' } })));
    return true;
  } catch { return false; }
}
