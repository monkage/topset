import { BY_ID, type Color, type Gear, type Slot, type Workout } from './data/exercises';
import { relay, type Split } from './engine';

/** What a chain usually has. Clubs differ, so the app always shows it as switches to check. `floor` is a place to deadlift from the floor. */
export interface Gym { id: string; name: string; /** What Today calls it, up to 14 letters. */ short?: string; where?: string; rack?: boolean; smith?: boolean; floor?: boolean; /** Heaviest dumbbell, in pounds. */ max?: number; note?: string }
export const GYMS: Gym[] = [
  { id: 'fit4less', name: 'Fit4Less', where: 'Canada', rack: true, smith: true, floor: false, max: 75, note: 'Most clubs have one or two racks, and no deadlift platform.' },
  { id: 'goodlife', name: 'GoodLife', where: 'Canada', rack: true, smith: true, floor: true, max: 100, note: 'Almost every club has racks and deadlift platforms.' },
  { id: 'planet', name: 'Planet Fitness', where: 'Canada, US', rack: false, smith: true, floor: false, max: 75, note: 'No racks or loose barbells. The Smith machine does the squats.' },
  { id: 'lafitness', name: 'LA Fitness', where: 'Canada, US', rack: true, smith: true, floor: true, max: 120, note: 'Most clubs have a few racks and deadlift platforms.' },
  { id: 'anytime', name: 'Anytime Fitness', short: 'Anytime', where: 'Worldwide', rack: true, smith: true, floor: false, note: 'Most clubs have a rack. Deadlift platforms are harder to find.' },
  { id: 'crunch', name: 'Crunch', where: 'Canada, US', rack: true, smith: true, floor: false, max: 100, note: 'Racks and barbells. How many depends on the club.' },
  { id: 'puregym', name: 'PureGym', where: 'UK, US', rack: true, smith: true, floor: false, max: 110, note: 'Most gyms have racks and dumbbells up to 50 kg.' },
  { id: 'gymgroup', name: 'The Gym Group', where: 'UK', smith: true, floor: false, max: 110, note: 'Dumbbells go up to 50 kg. Check if yours has a rack.' },
  { id: 'school', name: 'School or university', short: 'School gym', rack: true, smith: true, floor: true, note: 'These differ a lot, so check the list below.' },
  { id: 'other', name: 'Another gym', note: 'Turn on what it has.' },
];

export const callIt = (g: Gym) => g.short ?? g.name;
export const gymCalled = (name: string) => GYMS.find((g) => g.id !== 'other' && callIt(g).toLowerCase() === name.trim().toLowerCase());
/** The big lifts, best choice first for what the gym has. */
type Lift = 'squat' | 'bench' | 'dead' | 'hinge' | 'press' | 'row';
const BAR: Record<Lift, string[]> = { squat: ['back-squat', 'smith-squat', 'db-squat', 'leg-press'], bench: ['bb-bench', 'db-bench', 'smith-bench', 'machine-press'], dead: ['deadlift'], hinge: ['bb-rdl', 'db-rdl', 'back-ext'], press: ['bb-ohp', 'db-shoulder', 'machine-shoulder'], row: ['bb-row', 'db-row', 'tbar-row', 'machine-row'] };
const EASY: Record<Lift, string[]> = { squat: ['db-squat', 'smith-squat', 'leg-press'], bench: ['db-bench', 'machine-press', 'smith-bench'], dead: [], hinge: ['db-rdl', 'back-ext', 'bb-rdl'], press: ['db-shoulder', 'machine-shoulder', 'bb-ohp'], row: ['db-row', 'machine-row', 'bb-row'] };
type Day = { name: string; color: Color; list: [Lift | (string & {}), number][] };
const FULL: Day[] = [
  { name: 'Full body A', color: 'blue', list: [['squat', 3], ['bench', 3], ['cable-row', 3], ['seated-curl', 3], ['lateral', 3], ['curl', 3], ['cable-crunch', 3]] },
  { name: 'Full body B', color: 'yellow', list: [['dead', 3], ['press', 3], ['pulldown', 3], ['leg-ext', 3], ['incline-db', 3], ['pushdown', 3], ['calf-press', 3]] },
  { name: 'Full body C', color: 'red', list: [['leg-press', 3], ['pec-deck', 3], ['row', 3], ['bridge', 3], ['rear-delt', 3], ['overhead-tri', 3], ['reverse-crunch', 3]] },
];
const PUSH: Day = { name: 'Push', color: 'red', list: [['bench', 4], ['press', 3], ['incline-db', 3], ['lateral', 3], ['pushdown', 3], ['overhead-tri', 2]] };
const PULL: Day = { name: 'Pull', color: 'green', list: [['pulldown', 3], ['row', 3], ['cable-row', 3], ['rear-delt', 3], ['curl', 3], ['hammer', 3]] };
/** With one pull day a week, the deadlift opens it. */
const PULL_DEAD: Day = { name: 'Pull', color: 'green', list: [['dead', 3], ['pulldown', 3], ['cable-row', 3], ['rear-delt', 3], ['curl', 3], ['reverse-crunch', 3]] };
const LEGS: Day = { name: 'Legs', color: 'yellow', list: [['squat', 4], ['hinge', 3], ['leg-ext', 3], ['seated-curl', 3], ['calf-press', 4], ['cable-crunch', 4]] };
/** Legs once a week, so calves get a bit more in that one day. */
const LEGS_ONE: Day = { ...LEGS, list: LEGS.list.map(([k, n]) => [k, k === 'calf-press' ? 5 : n]) };
/** The second leg day leads with the deadlift, so heavy squats and deadlifts are days apart. */
const LEGS_2: Day = { name: 'Legs 2', color: 'pink', list: [['dead', 3], ['leg-press', 3], ['leg-ext', 3], ['lying-curl', 3], ['calf-raise', 3], ['reverse-crunch', 3]] };
const UPPER: Day = { name: 'Upper', color: 'blue', list: [['bench', 3], ['cable-row', 3], ['press', 3], ['pulldown', 3], ['curl', 3], ['pushdown', 3]] };
const UPPER_2: Day = { name: 'Upper 2', color: 'green', list: [['pulldown', 3], ['incline-db', 3], ['row', 3], ['lateral', 3], ['hammer', 3], ['overhead-tri', 3]] };
const LOWER: Day = { name: 'Lower', color: 'pink', list: [['squat', 3], ['hinge', 3], ['leg-ext', 3], ['seated-curl', 3], ['calf-raise', 3], ['cable-crunch', 3]] };
const LOWER_2: Day = { name: 'Lower 2', color: 'yellow', list: [['dead', 3], ['leg-press', 3], ['lying-curl', 3], ['bridge', 2], ['calf-press', 3], ['reverse-crunch', 3]] };
const KINDS: Record<string, { days: number; week: Day[]; spread?: number[]; about: string }> = {
  'Full body': { days: 3, week: FULL, about: 'Everything, three days a week. Three different days.' }, 'Push, pull, legs': { days: 3, week: [PUSH, PULL_DEAD, LEGS_ONE], about: 'Pushing, pulling and legs each get their own day.' }, 'Upper, lower': { days: 4, week: [UPPER, LOWER, UPPER_2, LOWER_2], spread: [0, 1, 3, 4], about: 'Everything twice, over four days.' },
  'Five day mix': { days: 5, week: [PUSH, PULL, LEGS, UPPER, LOWER_2], spread: [0, 1, 2, 4, 5], about: 'Push, pull, legs, then upper and lower.' }, 'Push, pull, legs twice': { days: 6, week: [PUSH, PULL, LEGS, PUSH, PULL, LEGS_2], spread: [0, 1, 2, 3, 4, 5], about: 'Six days, everything twice.' },
};
export const KIND_NAMES = Object.keys(KINDS);
export const kindAbout = (k: string) => KINDS[k].about, kindDays = (k: string) => KINDS[k].days;
/** What suits the days someone already trains. */
export const kindFor = (days: number, names: string[]): string => (days >= 6 ? 'Push, pull, legs twice' : days === 5 ? 'Five day mix' : days === 4 ? 'Upper, lower' : names.some((n) => /^push/i.test(n)) ? 'Push, pull, legs' : 'Full body');

export interface Has { gear: Partial<Record<Gear, boolean>>; floor: boolean; /** Dumbbells and machines for the big lifts, even with a rack. */ easy: boolean }
/** One day for one gym: every big lift gets the best version the gym has, and nothing comes twice. */
export function dayFor(list: Day['list'], h: Has): Slot[] {
  const out: Slot[] = [], can = (id: string) => !!h.gear[BY_ID[id].gear] && !out.some((q) => q.ex === id) && !list.some(([k]) => k === id);
  for (const [k, sets] of list) {
    if (!(k in BAR)) { out.push({ ex: k, sets }); continue; }
    const l = k as Lift, options = l === 'dead' ? (h.floor && !h.easy && can('deadlift') ? ['deadlift'] : (h.easy ? EASY : BAR).hinge) : (h.easy ? EASY : BAR)[l], ex = options.find(can);
    if (ex) out.push({ ex, sets });
  }
  return out;
}
export interface GymSplit { name: string; days: Split; workouts: Workout[] }
/** A whole week for one gym. `taken` are workout names already in use, so the new ones never look like the old ones. */
export function gymSplit(kind: string, h: Has, days?: number, taken: string[] = [], seed = Date.now().toString(36)): GymSplit {
  const k = KINDS[kind] ?? KINDS['Full body'], n = Math.min(days ?? k.days, k.days), used = new Set(taken.map((q) => q.trim().toLowerCase())), made = new Map<Day, Workout>();
  const ids = k.week.slice(0, kind === 'Full body' ? n : undefined).map((d) => {
    let w = made.get(d);
    if (!w) {
      let name = d.name; for (let i = 2; used.has(name.toLowerCase()); i++) name = `${d.name.replace(/ \d+$/, '')} ${i}`;
      used.add(name.toLowerCase()); w = { id: `g${seed}${made.size}`, name, color: d.color, slots: dayFor(d.list, h) }; made.set(d, w);
    }
    return w.id;
  });
  let week: Split = Array<string | null>(7).fill(null);
  if (k.spread) k.spread.forEach((d, i) => { week[d] = ids[i]; }); else week = relay(ids, n);
  return { name: kind, days: week, workouts: [...made.values()] };
}
