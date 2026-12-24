import { hushed, sound } from './lib/keep';
import { get } from './store';

export type Noise = 'tap' | 'pop' | 'whoosh' | 'bell' | 'crit' | 'win' | 'level' | 'tick' | 'slam' | 'charge';
/** Plays a short sound, unless sounds are off or the phone is on silent. */
export const noise = (n: Noise) => { try { if (get().sounds) sound(n); } catch { /* A sound is never worth an error. */ } };
/** For the pages that make their own sound. */
export const quiet = () => { try { return !get().sounds || hushed(); } catch { return true; } };
