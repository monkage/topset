import { startActivityAsync } from 'expo-intent-launcher';
import { requireNativeModule } from 'expo';

export interface Picked { uri: string; name: string; /** Which app holds the file. */ app: string; /** False when that app only allows it once. */ lasting: boolean }
export interface PhoneStatus { /** Has a screen lock. */ locked: boolean; /** When Google last backed the app up. */ cloud: number; tooBig: boolean; /** Android has just put a backup back. */ restored: boolean }
const N = requireNativeModule<{
  pickNew(name: string): Promise<Picked | null>; pickOld(): Promise<Picked | null>; write(uri: string, text: string): Promise<void>; read(uri: string): Promise<string>;
  allowed(uri: string): boolean; release(uri: string): void; status(): PhoneStatus; seenRestore(): void; asksPrivacy(): boolean; sound(name: string): void; hushed(): boolean;
}>('TopsetKeep');

/** Whether this device can keep a file up to date by itself. */
export const canKeep = true;
export const pickNew = (name: string) => N.pickNew(name);
export const pickOld = () => N.pickOld();
export const writeTo = (uri: string, text: string) => N.write(uri, text);
export const readFrom = (uri: string) => N.read(uri);
export const allowed = (uri: string) => N.allowed(uri);
export const release = (uri: string) => N.release(uri);
export const phoneStatus = () => N.status();
export const seenRestore = () => N.seenRestore();
export const asksPrivacy = () => N.asksPrivacy();
export const openPhoneSettings = (page: 'all' | 'lock') => startActivityAsync(page === 'lock' ? 'android.settings.SECURITY_SETTINGS' : 'android.settings.SETTINGS').catch(() => {});
export const sound = (name: string) => N.sound(name);
export const hushed = () => N.hushed();
