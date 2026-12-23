import { BY_ID, DEFAULT_PLAN } from './data/exercises';
import { repsAt, suggest, type Session } from './engine';
import { dayKey, FOODS, type Food, type Meal } from './food';
import { DEFAULTS, type AppState } from './store';

/** Example history for the browser preview only. The phone app starts empty. */
export function exampleHistory(now = Date.now()): Partial<AppState> {
  const noon = new Date(now); noon.setHours(10, 20, 0, 0);
  const sessions: Session[] = [];
  const strength: Record<string, number> = {};
  const offs: number[] = [];
  for (let d = 34; d > 0; d--) { const day = new Date(noon.getTime() - d * 86400000).getDay(); if ([1, 3, 6].includes(day)) offs.push(d); }
  offs.forEach((d, i) => {
    const day = i % 2 ? 'B' as const : 'A' as const;
    const start = noon.getTime() - d * 86400000;
    const items = DEFAULT_PLAN[day].map((slot, j) => {
      const x = BY_ID[slot.ex];
      const s = suggest(x, sessions, DEFAULTS.settings, 'gym', start);
      const max = (strength[x.id] = (strength[x.id] ?? (x.start || 1) * 1.52) * (1.02 + (j % 3) * 0.006));
      const sets = Array.from({ length: slot.sets }, (_, k) => {
        const r = x.kind === 'weight' ? Math.max(4, Math.min(Math.max(s.hi, s.aim), Math.floor(repsAt(max * (1 - k * 0.025), s.w) - 1.5))) : s.aim;
        return { w: s.w, r, left: 1 as const };
      });
      return { ex: x.id, target: slot.sets, sets };
    });
    sessions.push({ id: `ex${i}`, day, place: 'gym', start, end: start + (52 + (i % 4) * 3) * 60000, items });
  });
  const body = [33, 28, 24, 19, 14, 9, 4, 1].map((d, i) => ({ t: noon.getTime() - d * 86400000, lb: [189.4, 189, 188.6, 188.8, 187.6, 187.2, 187.4, 186.6][i] }));
  const steps: Record<string, number> = {}, food: Record<string, Food[]> = {};
  for (let d = 0; d < 9; d++) steps[dayKey(now - d * 86400000)] = d ? [8420, 6130, 9875, 7240, 5480, 10320, 7690, 8055][d - 1] : 3260;
  const pick = (n: string) => FOODS.find((f) => f.name.startsWith(n))!;
  const days: [string, Meal][][] = [[['Oats', 'breakfast'], ['2 large eggs', 'breakfast'], ['Banana', 'breakfast'], ['Chicken breast', 'lunch'], ['White rice', 'lunch'], ['Mixed veg', 'lunch']], [['Bread', 'breakfast'], ['Peanut butter', 'breakfast'], ['Chicken biryani', 'lunch'], ['Greek yogurt', 'snack'], ['Butter chicken', 'dinner'], ['Naan', 'dinner'], ['Milk', 'snack'], ['Chicken biryani', 'lunch']], [['2 large eggs', 'breakfast'], ['Roti', 'breakfast'], ['Chicken shawarma', 'lunch'], ['Dal', 'dinner'], ['White rice', 'dinner'], ['Chicken curry', 'dinner'], ['Apple', 'snack'], ['Whey', 'snack']]];
  for (let d = 0; d < 7; d++) food[dayKey(now - d * 86400000)] = (d ? days[1 + (d % 2)] : days[0]).slice(0, d === 4 ? 6 : 9).map(([n, meal], i) => ({ ...pick(n), id: `e${d}${i}`, meal }));
  return { sessions, body, steps, food, water: { [dayKey(now)]: 3 }, cardio: [{ id: 'cx1', t: noon.getTime() - 5 * 86400000, kind: 'run', min: 24, km: 3.8 }, { id: 'cx2', t: noon.getTime() - 86400000, kind: 'bike', min: 20 }], goals: [{ ex: 'db-bench', lb: 50, reps: 8, t: sessions[0].start, from: 40 }], example: true, setUp: true, gymName: 'Fit4Less' };
}
