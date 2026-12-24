// Turns the answers from the first-time questions into settings. Nothing here leaves the phone.
import { BY_ID, type Slot } from './data/exercises';
import { minutesFor, type Place, type Range } from './engine';
import { bmi, target, type Me, type Target } from './food';

export type Aim = 'strong' | 'muscle' | 'lean' | 'fit';
export type Level = 'new' | 'some' | 'years';
/** Everything is optional: a skipped question leaves the app's normal setting. */
export interface Answers { aim: Aim | null; level: Level | null; /** Workouts a week right now. */ now: 0 | 2 | 4 | 6 | null; days: number; minutes: 30 | 45 | 60 | 0 | null; place: Place; sex: Me['sex'] | null; age: number | null; cm: number | null; lb: number | null; steps: number | null }
export const BLANK: Answers = { aim: null, level: null, now: null, days: 3, minutes: null, place: 'gym', sex: null, age: null, cm: null, lb: null, steps: null };

/** A number of days that is likely to last, from how often you train now. */
export const easyDays = (a: Pick<Answers, 'now' | 'level'>): number => (a.now === null ? 3 : a.now === 0 ? (a.level === 'years' ? 3 : 2) : a.now === 2 ? 3 : a.now === 4 ? 4 : 5);

/** True when the days asked for are far more than now, and more than would be suggested. */
export const bigStep = (a: Pick<Answers, 'now' | 'level' | 'days'>): boolean => a.now !== null && a.days - a.now > 2 && a.days > easyDays(a);

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
/** How much to scale the built-in first weights, which suit a man of about 170 lb who is new. Kept low on purpose: the next set goes up if it was easy. */
export function firstWeights(a: Answers): number {
  let k = a.level === 'years' ? 1.8 : a.level === 'some' ? 1.35 : 1;
  k *= a.sex === 'f' ? 0.62 : a.sex === 'm' ? 1 : 0.8;
  if (a.lb) k *= clamp((a.lb / (a.sex === 'f' ? 145 : 170)) ** 0.6, 0.8, 1.2);
  if (a.age && (a.age < 16 || a.age >= 60)) k *= 0.8;
  if (a.now === 0 && a.level && a.level !== 'new') k *= 0.75;
  return Math.round(clamp(k, 0.4, 2) * 100) / 100;
}

/** Takes the smaller lifts off the end until it fits. Never fewer than three exercises. */
export function fitTime(slots: Slot[], minutes: number, rest: number): Slot[] {
  let out = slots.filter((q) => BY_ID[q.ex]);
  while (minutes && out.length > 3 && minutesFor(out, rest) > minutes) {
    let i = -1; out.forEach((q, k) => { if (BY_ID[q.ex].size === 'small') i = k; });
    if (i < 0) i = out.length - 1;
    out = out.filter((_, k) => k !== i).map((q, k, l) => (k === l.length - 1 && q.pair ? { ...q, pair: false } : q));
  }
  return out;
}

export interface Plan {
  big: Range; small: Range; rest: number; weeklySets: number; scale: number; preset: string;
  /** Null when the body questions were skipped. */
  me: Me | null; food: Target | null;
  why: { icon: 'up' | 'clock' | 'today' | 'grid' | 'food' | 'steps' | 'heart'; h: string; p: string }[];
}
const WEEK: Record<number, [string, string]> = { 2: ['Full body', 'Your whole body both days, with two workouts that take turns.'], 3: ['Full body', 'Your whole body each time, with two workouts that take turns.'], 4: ['Upper, lower', 'Upper body twice and legs twice.'], 5: ['Five day mix', 'Push, pull and legs, then upper and lower.'], 6: ['Push, pull, legs twice', 'Push, pull and legs, two rounds.'] };

export function planFor(a: Answers, now = Date.now()): Plan {
  const young = !!a.age && a.age < 18, fresh = a.level === 'new' || a.level === null;
  // Heavy sets of five wait until the movements are familiar.
  const [big, small, rest, repsWhy]: [Range, Range, number, string] = a.aim === 'strong' ? (fresh || young ? [{ lo: 6, hi: 10 }, { lo: 8, hi: 12 }, 120, 'A bit heavier with longer rests, while you get the movements down.'] : [{ lo: 5, hi: 8 }, { lo: 8, hi: 12 }, 180, 'Heavier sets with long rests, which is how strength goes up.'])
    : a.aim === 'muscle' ? [{ lo: 8, hi: 12 }, { lo: 10, hi: 15 }, 90, 'Enough reps to build muscle, and close to your limit.'] : a.aim === 'lean' ? [{ lo: 8, hi: 12 }, { lo: 10, hi: 15 }, 90, 'Lifting keeps your muscle while your weight comes down.']
    : a.aim === 'fit' ? [{ lo: 8, hi: 12 }, { lo: 10, hi: 15 }, 90, 'Comfortable weights that still move you forward.'] : [{ lo: 8, hi: 10 }, { lo: 8, hi: 10 }, 90, 'A good all-round range.'];
  if (young && big.lo < 8) { big.lo = 8; big.hi = 12; }
  const scale = firstWeights(a), [preset, days] = WEEK[a.days] ?? WEEK[3];
  const full = a.sex && a.age && a.cm && a.lb, low = !!full && bmi(a.cm!, a.lb!) < 18.5;
  const me: Me | null = full ? { sex: a.sex!, age: a.age!, cm: a.cm!, goal: young ? 'keep' : a.aim === 'lean' ? (low ? 'keep' : 'lose') : a.aim === 'muscle' ? 'gain' : 'keep' } : null;
  const food = me ? target({ me, lb: a.lb!, steps: {}, usual: a.steps, liftMinutes: a.days * (a.minutes || 60), eaten: {}, weights: [], now }) : null;
  const why: Plan['why'] = [
    { icon: 'today', h: `${a.days} days a week`, p: days },
    { icon: 'up', h: `${big.lo} to ${big.hi} reps, ${rest < 120 ? `${rest} seconds` : `${rest / 60} minutes`} rest`, p: repsWhy },
  ];
  if (a.level || a.sex || a.lb) why.push({ icon: 'grid', h: 'First weights picked for you', p: a.now === 0 && a.level !== 'new' && a.level ? 'On the light side, since you are coming back. They climb quickly if it feels easy.' : 'A careful first guess. After one set the app adjusts to what you can really do.' });
  if (a.minutes) why.push({ icon: 'clock', h: `About ${a.minutes} minutes`, p: a.minutes <= 30 ? 'Only the lifts that do the most.' : a.minutes <= 45 ? 'The big lifts first, then as much as fits.' : 'Room for the big lifts and the smaller ones.' });
  if (food) why.push({ icon: 'food', h: `${food.kcal.toLocaleString('en-CA')} calories a day`, p: `${food.goal === 'lose' ? 'To lose slowly and keep your strength.' : food.goal === 'gain' ? 'A little extra to build with.' : 'To hold your weight.'} About ${food.protein[0]} to ${food.protein[1]} g of protein. ${low && a.aim === 'lean' ? 'Your weight is already on the low side for your height, so this holds it steady.' : 'It is an estimate and gets better as you log.'}` });
  else if (young) why.push({ icon: 'food', h: 'No calorie target', p: 'Those are for adults. You can still log food, water and steps.' });
  if (bigStep(a)) why.push({ icon: 'heart', h: 'That is a big step up', p: `It is fine to start with ${easyDays(a)} days and add more once it feels normal. You can change it any time.` });
  return { big, small, rest, weeklySets: a.level === 'years' ? 12 : fresh && a.level ? 8 : 10, scale, preset, me, food, why };
}
