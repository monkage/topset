import { xchacha20poly1305 } from '@noble/ciphers/chacha.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { strToU8 } from 'fflate';
import { b64, squeeze, unb64, unsqueeze } from './pack';

// One secret is made on the phone. Two keys come out of it: one shows the server who you are, the other locks your backup.
// The server only ever sees the first, so it cannot read a backup, and the first cannot be turned into the second.
const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // 31 letters that cannot be mixed up
const LEN = 28; // about 138 bits
export type Random = (n: number) => Uint8Array;
export function newSecret(random: Random): string { let out = ''; while (out.length < LEN) for (const b of random(40)) if (b < 248 && out.length < LEN) out += ABC[b % 31]; return out; }
/** In groups of four, for people. */
export const pretty = (s: string) => s.match(/.{1,4}/g)!.join('-');
export function tidy(text: string): string | null { const t = text.toUpperCase().replace(/[^A-Z0-9]/g, ''); return t.length === LEN && [...t].every((c) => ABC.includes(c)) ? t : null; }
const from = (secret: string, what: string) => hkdf(sha256, strToU8(secret), strToU8('topset.v1'), strToU8(what), 32);
export const authKey = (secret: string) => b64(from(secret, 'who'));
/** Squeezes and locks text. Every lock uses a new random number, so the same text never looks the same twice. */
export function lock(secret: string, text: string, random: Random): string { const n = random(24); if (n.length !== 24) throw new Error('no random'); return `1.${b64(n)}.${b64(xchacha20poly1305(from(secret, 'backup'), n, strToU8('topset.backup')).encrypt(squeeze(text)))}`; }
export function unlock(secret: string, data: string): string {
  const [v, n, c] = data.split('.'); if (v !== '1' || !n || !c) throw new Error('That backup could not be read.');
  let open: Uint8Array; try { open = xchacha20poly1305(from(secret, 'backup'), unb64(n), strToU8('topset.backup')).decrypt(unb64(c)); } catch { throw new Error('That backup was made with another recovery code.'); }
  return unsqueeze(open, 24 * 1024 * 1024);
}
