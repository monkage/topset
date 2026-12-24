import { hum, wake } from '../form/synth';
import { openText } from './files.web';
import type { PhoneStatus, Picked } from './keep';

// Browsers cannot keep a file up to date by themselves, so here a copy is saved by hand.
export const canKeep = false;
export const pickNew = async (_name: string): Promise<Picked | null> => null;
let text = '';
export const pickOld = async (): Promise<Picked | null> => { const t = await openText(); if (t === null) return null; text = t; return { uri: '', name: 'Backup', app: '', lasting: false }; };
export const writeTo = async (_uri: string, _text: string) => {};
export const readFrom = async (_uri: string) => text;
export const allowed = (_uri: string) => false;
export const release = (_uri: string) => {};
export const phoneStatus = (): PhoneStatus => ({ locked: true, cloud: 0, tooBig: false, restored: false });
export const seenRestore = () => {};
export const asksPrivacy = () => false;
export const openPhoneSettings = async (_page: 'all' | 'lock') => {};
export const sound = (name: string) => hum(name);
export const hushed = () => false;
// Phones only allow sound after a touch. The first one wakes it up, and the rank-up page borrows the same sound engine.
if (typeof document !== 'undefined') document.addEventListener('pointerup', () => { (window as unknown as { TOPSET_AUDIO: unknown }).TOPSET_AUDIO = wake(); }, { once: true, passive: true });
