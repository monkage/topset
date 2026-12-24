import { bool, list, obj, str } from './backup';

/** A fight someone else started that has not been seen in the app yet. */
export interface Waiting { id: string; name: string; won: boolean }
export const readWaiting = list(obj<Waiting>({ id: str(40), name: str(15), won: bool }, {}), 20);
/** What the phone says. One line however many there are, so a busy group never fills the screen. */
export function wording(all: Waiting[]): { title: string; body: string } | null {
  if (!all.length) return null;
  const last = all[all.length - 1];
  if (all.length === 1) return last.won ? { title: `${last.name} picked a fight and lost`, body: 'Watch how you won.' } : { title: `${last.name} beat you in a fight`, body: 'Watch it, then get even.' };
  const won = all.filter((q) => q.won).length;
  return { title: `${all.length} fights while you were away`, body: won === all.length ? 'You won every one.' : won ? `You won ${won} and lost ${all.length - won}.` : 'You lost them all. Time to get even.' };
}
/** Nothing makes a sound at night. Whatever happened is told in the morning. */
export const atNight = (hour: number) => hour < 8 || hour >= 22;
