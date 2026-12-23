import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

let asked = false;
/** Rings when rest is over, even with the screen off. */
export async function scheduleRest(seconds: number, next: string) {
  try {
    if (!asked) {
      asked = true;
      if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('rest', { name: 'Rest timer', importance: Notifications.AndroidImportance.HIGH, vibrationPattern: [0, 250, 150, 250] });
      await Notifications.requestPermissionsAsync();
    }
    await Notifications.cancelScheduledNotificationAsync('rest');
    if (seconds > 1) await Notifications.scheduleNotificationAsync({
      identifier: 'rest',
      content: { title: 'Rest is over', body: next },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds, channelId: 'rest' },
    });
  } catch { /* The on-screen timer still works without notifications. */ }
}
export async function cancelRest() { try { await Notifications.cancelScheduledNotificationAsync('rest'); } catch { /* nothing scheduled */ } }
