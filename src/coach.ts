// Looks at how you really train and says what is worth changing. Every rule names the research behind it, listed in data/sources.ts.
import { BY_ID, MUSCLE_LABEL, TRACKED, type Muscle } from './data/exercises';
import type { Src } from './data/sources';
import { bestMax, historyOf, isStalled, repsText, setsPerMuscle, weekStreak, type Aim, type Session, type Settings } from './engine';
import { hm, type Cardio } from './health';
import type { Answers } from './plan';

const DAY = 86400000;
export interface Tip { id: string; /** 'care' is about staying safe, 'fix' is worth changing, 'good' is already working. */ kind: 'care' | 'fix' | 'good'; title: string; body: string; src: Src[]; /** What one tap can do about it. */ act?: 'easy' | 'settings' | 'edit' | 'cardio' }
export interface CoachIn { sessions: Session[]; settings: Settings; about: Answers | null; me: { age: number } | null; cardio: Cardio[]; sleep: Record<string, number>; weekGoal: number; aims: Aim[] }
const MAJOR: Muscle[] = ['chest', 'upper-back', 'deltoids', 'quadriceps', 'hamstring', 'gluteal'];
const low = (m: Muscle) => MUSCLE_LABEL[m].toLowerCase();
const and = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const setsOf = (l: Session[]) => setsPerMuscle(l.flatMap((s) => s.items.map((i) => ({ ex: i.ex, n: i.sets.length }))));
const count = (l: Session[]) => l.reduce((n, s) => n + s.items.reduce((m, i) => m + i.sets.length, 0), 0);

/** How many workouts are needed before any of this means something. */
export const ENOUGH = 6;
export function coach(s: CoachIn, now = Date.now()): Tip[] {
  const all = s.sessions.filter((q) => q.start <= now && q.items.some((i) => i.sets.length)).sort((a, b) => a.start - b.start), out: [number, Tip][] = [], add = (rank: number, t: Tip) => out.push([rank, t]);
  const age = s.me?.age ?? s.about?.age ?? null, aim = s.about?.aim ?? null, last = all[all.length - 1];
  if (age !== null && age < 18) add(97, { id: 'teens', kind: 'care', title: 'Get the movement right first', body: 'Lifting is good for teenagers when the technique is solid and someone who knows it is watching. Add weight once every rep looks the same.', src: ['teens'] });
  if (!last) return out.map(([, t]) => t);

  const away = Math.floor((now - last.start) / DAY);
  if (away > 14) {
    // Nothing else is worth saying until training has started again.
    add(100, { id: 'back', kind: 'care', title: `${away} days since your last workout`, body: 'What you lost comes back faster than it took to build. Do less than you remember for the first two weeks, because that is when it is easiest to overdo it.', src: ['pause', 'back'], act: 'easy' });
    return out.sort((a, b) => b[0] - a[0]).map(([, t]) => t);
  }
  const from = Math.max(now - 28 * DAY, all[0].start), here = all.filter((q) => q.start >= from), span = (now - from) / DAY;
  if (here.length < ENOUGH || span < 13) return out.map(([, t]) => t);
  const weeks = Math.max(2, span / 7), week = all.filter((q) => q.start >= now - 7 * DAY), before = here.filter((q) => q.start < now - 7 * DAY);

  // A sudden jump in work.
  const mine = count(week), usual = before.length ? count(before) / Math.max(1, (now - 7 * DAY - from) / (7 * DAY)) : 0;
  const jumped = usual > 0 && span >= 20 && mine >= usual * 1.5 && mine - usual >= 12;
  if (jumped) add(95, { id: 'jump', kind: 'care', title: 'That was a big jump', body: `You did ${mine} sets in the last seven days, and your usual is about ${Math.round(usual)}. Work you are not used to brings the most soreness, so stay here for a week or two before adding more.`, src: ['back', 'sore'] });

  // How much and how often, for each big muscle.
  const sets = setsOf(here), per = (m: Muscle) => (sets[m] ?? 0) / weeks, days = (m: Muscle) => here.filter((q) => (setsOf([q])[m] ?? 0) >= 2).length / weeks;
  const few = MAJOR.filter((m) => per(m) < 4).sort((a, b) => per(a) - per(b)).slice(0, 3);
  if (few.length) add(90, { id: 'few', kind: 'fix', title: `More for your ${and(few.map(low))}`, body: `${few.map((m, i) => `${i ? low(m) : cap(low(m))} ${Math.round(per(m))}`).join(', ')} ${few.length === 1 && Math.round(per(few[0])) === 1 ? 'set' : 'sets'} a week right now. Four is a sensible minimum, and about ten is a good aim if you want ${few.length > 1 ? 'them' : 'it'} to grow.`, src: ['time', 'acsm'], act: 'edit' });
  const once = MAJOR.filter((m) => !few.includes(m) && days(m) < 1.45).slice(0, 3);
  if (once.length && here.length / weeks >= 1.8) add(70, { id: 'once', kind: 'fix', title: `Split up your ${and(once.map(low))} work`, body: `You train ${once.length > 1 ? 'them' : 'it'} about once a week. Twice is the usual advice, and it lets you do the same sets when you are fresher.`, src: ['acsm'], act: 'edit' });
  const lots = TRACKED.filter((m) => per(m) > 20).sort((a, b) => per(b) - per(a))[0];
  if (lots) add(25, { id: 'lots', kind: 'fix', title: `You could do less for your ${low(lots)}`, body: `About ${Math.round(per(lots))} sets a week. Extra sets still help, but each one adds less than the one before. If you are sore or short on time, cut here first.`, src: ['volume'], act: 'edit' });

  // How hard the sets are.
  const done = here.flatMap((q) => q.items.filter((i) => BY_ID[i.ex]?.kind === 'weight').flatMap((i) => i.sets)), easy = done.filter((q) => q.left === 3).length / (done.length || 1), empty = done.filter((q) => q.left === 0).length / (done.length || 1);
  if (done.length >= 30 && easy >= 0.6 && aim !== 'strong' && !jumped && !(age !== null && age < 18)) add(60, { id: 'easy', kind: 'fix', title: 'Finish your sets a bit harder', body: `In ${Math.round(easy * 100)}% of your sets you had three or more reps left. Muscle grows more when you stop with one or two left, as long as your form holds.`, src: ['effort'] });
  if (done.length >= 30 && empty >= 0.6) add(40, { id: 'empty', kind: 'fix', title: 'Leave a rep in the tank', body: `You go to your limit in ${Math.round(empty * 100)}% of your sets. That is not needed to get results. Stopping one or two reps short is about as good and easier to recover from.`, src: ['failure', 'acsm'] });
  if (s.settings.rest < 60) add(50, { id: 'rest', kind: 'fix', title: 'Rest longer than a minute', body: `Your timer is set to ${s.settings.rest} seconds. Resting more than 60 seems to build slightly more muscle, probably because you can do more in the next set.`, src: ['rest'], act: 'settings' });
  if (aim === 'strong' && s.about?.level !== 'new' && s.settings.big.lo >= 9 && !(age !== null && age < 18)) add(55, { id: 'heavy', kind: 'fix', title: 'Go heavier for strength', body: `Your main lifts are set to ${repsText(s.settings.big)} reps. Strength goes up most with weights near 80% of your best, which is about 8 reps for most people.`, src: ['acsm', 'reps'], act: 'settings' });

  // One lift that stopped moving, and the most likely reason.
  const big = [...new Set(here.flatMap((q) => q.items.map((i) => i.ex)))].filter((id) => BY_ID[id]?.size === 'big' && BY_ID[id].kind === 'weight');
  const stuck = big.filter((id) => isStalled(historyOf(id, all))).sort((a, b) => historyOf(b, all).length - historyOf(a, all).length)[0];
  if (stuck) {
    const x = BY_ID[stuck], spots = here.flatMap((q) => { const k = q.items.filter((i) => i.sets.length).findIndex((i) => i.ex === stuck); return k < 0 ? [] : [k]; }), late = spots.reduce((a, b) => a + b, 0) / (spots.length || 1) >= 2.5, m = x.main[0];
    add(80, late ? { id: 'stuck', kind: 'fix', title: `Do your ${x.name.toLowerCase()} first`, body: 'It has not moved in three sessions, and you usually do it late. The lifts at the start of a workout gain the most strength.', src: ['order'], act: 'edit' }
      : m && per(m) < 6 ? { id: 'stuck', kind: 'fix', title: `Your ${x.name.toLowerCase()} is stuck`, body: `Your ${low(m)} ${/s$/.test(low(m)) ? 'get' : 'gets'} about ${Math.round(per(m))} sets a week. Add a set or two and see if it starts moving.`, src: ['volume'], act: 'edit' }
      : { id: 'stuck', kind: 'fix', title: `Your ${x.name.toLowerCase()} is stuck`, body: 'Keep the weight and add one rep at a time. Adding reps works about as well as adding weight, and it is easier to do.', src: ['overload'] });
  }

  // Outside the weight room.
  const nights = Object.entries(s.sleep).filter(([d, v]) => v >= 120 && now - Date.parse(`${d}T12:00:00`) < 14 * DAY).map(([, v]) => v), avg = nights.reduce((a, b) => a + b, 0) / (nights.length || 1);
  if (nights.length >= 5 && avg < 405 && !(age !== null && age < 18)) add(45, { id: 'sleep', kind: 'fix', title: 'You are short on sleep', body: `You average about ${hm(Math.round(avg / 5) * 5)} a night. Seven to nine hours is the advice for adults, and short nights make the next workout harder.`, src: ['sleep'] });
  const moved = s.cardio.filter((q) => q.t >= from && q.t <= now), min = moved.reduce((a, q) => a + q.min * (['run', 'row', 'stairs'].includes(q.kind) ? 2 : 1), 0) / weeks;
  if (moved.length && min < 135 && !(age !== null && age < 18)) add(35, { id: 'cardio', kind: 'fix', title: 'Room for more cardio', body: `You log the equivalent of about ${Math.round(min / 5) * 5} brisk minutes a week. At least 150 is the advice for adults. It will not cost you muscle or strength.`, src: ['who', 'cardio'], act: 'cardio' });

  // What is already working.
  const up = big.filter((id) => { const old = bestMax(id, all.filter((q) => q.start < from)); return old > 0 && bestMax(id, here) > old * 1.01; });
  if (up.length) add(20, { id: 'up', kind: 'good', title: up.length === 1 ? `Your ${BY_ID[up[0]].name.toLowerCase()} is going up` : `${up.length} main lifts are going up`, body: up.length === 1 ? 'You beat your old best this month. Whatever you are doing there, keep doing it.' : `${cap(and(up.slice(0, 3).map((id) => BY_ID[id].name.toLowerCase())))} all beat their old best this month. Keep going.`, src: [] });
  const run = weekStreak(all, s.weekGoal, now, s.aims);
  if (run >= 4) add(19, { id: 'steady', kind: 'good', title: `${run} weeks in a row`, body: 'Showing up matters more than having the perfect plan, and you keep showing up.', src: ['acsm'] });
  if (!few.length && !once.length) add(18, { id: 'even', kind: 'good', title: 'Nothing is being left out', body: 'Every big muscle gets enough sets, and gets them about twice a week.', src: ['acsm', 'time'] });
  return out.sort((a, b) => b[0] - a[0]).map(([, t]) => t);
}

/** The same for everyone. Short, and only what the research is fairly clear about. */
export const BASICS: { h: string; p: string; src: Src[] }[] = [
  { h: 'How much', p: 'At least four hard sets a week for each muscle. About ten is a good aim for size. More can help, but each extra set adds less.', src: ['time', 'acsm', 'volume'] },
  { h: 'How often', p: 'Every big muscle about twice a week.', src: ['acsm'] },
  { h: 'How heavy', p: 'For strength, weights near 80% of your best, or about 8 reps. For size, light and heavy both work as long as the sets are hard.', src: ['acsm', 'reps', 'time'] },
  { h: 'How hard', p: 'Stop with one or two good reps left. You do not need to fail a lift to grow.', src: ['effort', 'failure', 'acsm'] },
  { h: 'How long to rest', p: 'More than a minute. Take longer on the big lifts if you need it.', src: ['rest'] },
  { h: 'Getting stronger', p: 'Add a rep or add a little weight. Both work.', src: ['overload'] },
  { h: 'What to do first', p: 'Whatever you most want to get stronger at. For size the order does not matter.', src: ['order'] },
  { h: 'What to train with', p: 'Machines, free weights, bands and your own body all work. Pick what you will keep doing.', src: ['acsm'] },
  { h: 'Short on time', p: 'One leg press or squat, one pull and one push. Pair lifts so one rests while the other works, and warm up with lighter sets of the lift itself.', src: ['time'] },
  { h: 'Easy weeks', p: 'Take one when you feel worn down or several lifts stop. You do not need them on a schedule. In one study, a planned week off did not build more muscle and slowed strength a little.', src: ['deload', 'easy'] },
  { h: 'After a break', p: 'After two weeks or more, do less than you remember and build up over a couple of weeks. It comes back quickly.', src: ['back', 'pause'] },
  { h: 'Cardio', p: 'Adults do well with at least 150 brisk minutes a week. It does not cost you muscle or strength. On days with both, lift first.', src: ['who', 'cardio', 'both'] },
  { h: 'Sore or hurt', p: 'Soreness that starts a day or more later and fades within about five days is normal. See a doctor if it lasts over a week, feels sharp and constant, or comes with bad swelling. Dark pee after hard training needs medical help right away.', src: ['sore', 'back'] },
];
