import { Platform } from 'react-native';
/** True in the browser preview with example workouts. The real web app is built with EXPO_PUBLIC_WEB=live. */
export const PREVIEW = Platform.OS === 'web' && process.env.EXPO_PUBLIC_WEB !== 'live';
