import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
const on = Platform.OS !== 'web';
export const tick = () => { if (on) Haptics.selectionAsync().catch(() => {}); };
export const thump = () => { if (on) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); };
export const cheer = () => { if (on) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); };
