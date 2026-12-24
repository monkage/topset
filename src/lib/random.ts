import { getRandomBytes } from 'expo-crypto';
/** Random numbers from the phone itself, good enough for keys. */
export const random = (n: number): Uint8Array => getRandomBytes(n);
