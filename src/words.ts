// What the mascots say. Short, warm, and never a telling-off.
import type { AtlasMood, BellMood, BumperMood } from './crew/art';
import { bestMax, oneRepMax, startOfWeek, weekStreak, type Aim, type Session } from './engine';

export type Say = { h: string; p: string } & ({ who: 'bumper'; mood: BumperMood } | { who: 'atlas'; mood: AtlasMood } | { who: 'bell'; mood: BellMood });
/** The same workout always gets the same line. */
export const pickOf = <T,>(list: T[], id: string): T => list[[...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % list.length];
const DAY = 86400000;

const HARD: Say[] = [
  { who: 'bumper', mood: 'rough', h: 'It’s okay. Keep your head up.', p: 'Some days everything feels heavier. You still finished, and that is the part that counts.' },
  { who: 'bumper', mood: 'stress', h: 'That was a fight', p: 'And you stayed in it. Eat something good and get some sleep tonight.' },
  { who: 'bumper', mood: 'grit', h: 'Next one is yours', p: 'One tough workout takes nothing away from what you have built.' },
  { who: 'bumper', mood: 'rough', h: 'Tough one', p: 'Bad sleep, a long day, not enough food. It happens to everyone who lifts. Come back fresh.' },
  { who: 'bumper', mood: 'drink', h: 'Breathe. Drink some water.', p: 'You showed up on a hard day. Those are the ones to be proud of.' },
];
const GOOD: Say[] = [
  { who: 'bumper', mood: 'strong', h: 'That’s how it’s done', p: 'Solid work. Rest up and let it sink in.' }, { who: 'bumper', mood: 'happy', h: 'Good work', p: 'Another one in the books.' },
  { who: 'bumper', mood: 'cool', h: 'Looking strong', p: 'Keep stacking days like this one.' }, { who: 'bumper', mood: 'strong', h: 'Strong session', p: 'This is what progress looks like up close.' },
];
const EASY: Say[] = [
  { who: 'bumper', mood: 'calm', h: 'Smooth', p: 'If the sets felt light, say so when you log them and the weights will catch up.' }, { who: 'bumper', mood: 'cool', h: 'Barely broke a sweat', p: 'Enjoy it. Heavier days are coming.' }, { who: 'bumper', mood: 'calm', h: 'Made it look easy', p: 'Easy days are part of the plan too.' },
];
const DONE: Say[] = [
  { who: 'bumper', mood: 'happy', h: 'Nice one', p: 'That is another workout done.' }, { who: 'bumper', mood: 'hello', h: 'Well done', p: 'You said you would, and you did.' }, { who: 'bumper', mood: 'strong', h: 'Work done', p: 'Now go eat something.' }, { who: 'bumper', mood: 'drink', h: 'And rest', p: 'You earned a sit down.' },
];
/** Best sets beaten in this workout. */
export const beaten = (s: Session, all: Session[]): number => { const before = all.filter((q) => q.start < s.start); return s.items.filter((i) => { const old = bestMax(i.ex, before); return old > 0 && Math.max(0, ...i.sets.filter((q) => q.w > 0).map(oneRepMax)) > old * 1.002; }).length; };

export function afterWorkout(s: Session, all: Session[], goal: number, aims: Aim[] = []): Say {
  if (s.feel === 3) return pickOf(HARD, s.id);
  const wins = beaten(s, all), here = all.filter((q) => q.start <= s.start).sort((a, b) => a.start - b.start), last = here[here.length - 2], n = here.length;
  if (s.feel === 1 && !wins) return pickOf(EASY, s.id);
  if (n === 1) return { who: 'bumper', mood: 'party', h: 'Your first one!', p: 'The hardest workout is the first. It only gets better from here.' };
  if (last && s.start - last.start > 13 * DAY) return { who: 'bumper', mood: 'hello', h: 'Good to have you back', p: 'Starting again is the hard part, and you just did it.' };
  if (n % 50 === 0) return { who: 'bumper', mood: 'party', h: `${n} workouts!`, p: 'Not many people get this far.' };
  if (wins >= 3) return { who: 'atlas', mood: 'flex', h: `${wins} new bests`, p: 'In one workout. That is a big day.' };
  const week = here.filter((q) => q.start >= startOfWeek(s.start)).length, run = weekStreak(here, goal, s.start, aims);
  if (week === goal && run >= 2) return { who: 'bumper', mood: 'cool', h: `${run} weeks on fire`, p: `That makes ${goal} this week, and ${run} full weeks in a row.` };
  if (week === goal) return { who: 'bumper', mood: 'party', h: 'Week complete', p: `${goal} of ${goal}. Anything more this week is a bonus.` };
  if (wins) return { who: 'atlas', mood: 'cheer', h: wins === 1 ? 'A new best' : 'Two new bests', p: 'You are stronger than last time. That is the whole game.' };
  return s.feel === 2 ? pickOf(GOOD, s.id) : pickOf(DONE, s.id);
}
const MISSED = ['No stress. Take a longer rest and go again.', 'That one was heavy. Head up, the next set counts too.', 'It happens. Shake it off and get your breath back.'];
/** After a set that fell short of the range. */
export const missed = (seed: string) => pickOf(MISSED, seed);
