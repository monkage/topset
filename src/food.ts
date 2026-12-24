/** Calorie, protein and activity estimates. Everything here is an estimate for healthy adults. */
export interface Me { sex: 'm' | 'f'; age: number; cm: number; goal: 'lose' | 'keep' | 'gain' }
export type Meal = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export interface Food { id: string; name: string; kcal: number; p: number; c?: number; f?: number; /** grams eaten */ g?: number; /** kcal, protein, carbs, fat per 100 g */ per?: [number, number, number, number]; meal?: Meal; code?: string }
export type Pick = Omit<Food, 'id' | 'meal'>;
export interface Reading { t: number; lb: number }
const DAY = 86400000;
export const KG = 0.45359237;

export const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const bmi = (cm: number, lb: number) => (lb * KG) / (cm / 100) ** 2;
/** Mifflin-St Jeor resting burn. */
export const resting = (me: Me, lb: number) => 10 * lb * KG + 6.25 * me.cm - 5 * me.age + (me.sex === 'm' ? 5 : -161);

/** Average of the last seven full days that have a step count. */
export function averageSteps(steps: Record<string, number>, now = Date.now()): number | null {
  const v: number[] = [];
  for (let i = 1; i <= 7; i++) { const n = steps[dayKey(now - i * DAY)]; if (n > 0) v.push(n); }
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null;
}
export const activity = (n: number) => (n < 5000 ? 'Low' : n < 7500 ? 'Light' : n < 10000 ? 'Good' : 'High');

/** Pounds per day, from a straight line through the weigh-ins. */
export function trend(w: Reading[]): number {
  const n = w.length, mx = w.reduce((a, q) => a + q.t, 0) / n, my = w.reduce((a, q) => a + q.lb, 0) / n;
  const top = w.reduce((a, q) => a + (q.t - mx) * (q.lb - my), 0), bot = w.reduce((a, q) => a + (q.t - mx) ** 2, 0);
  return bot ? (top / bot) * DAY : 0;
}

export interface Target {
  /** Rough middle for the rest of the calories. */
  carbs: number; fat: number;
  kcal: number; burn: number; rest: number; fromSteps: number; fromLifting: number;
  steps: number; stepsKnown: boolean; learned: boolean;
  protein: [number, number];
  /** Expected change in lb per week. */
  pace: number;
  goal: Me['goal'];
  /** True when these are your own numbers. */
  own?: boolean;
  /** Set when the goal asked for was changed for safety. */
  note?: string;
}
export interface Inputs { me: Me; lb: number; steps: Record<string, number>; liftMinutes: number; eaten: Record<string, number>; weights: Reading[]; now?: number; /** Steps on a normal day, as you guessed them. */ usual?: number | null }

/** Returns null for anyone under 18: calorie targets are for adults. */
export function target({ me, lb, steps, liftMinutes, eaten, weights, now = Date.now(), usual }: Inputs): Target | null {
  if (me.age < 18) return null;
  const kg = lb * KG, rest = resting(me, lb);
  const known = averageSteps(steps, now), walk = known ?? usual ?? 6000;
  // A quiet day already includes about 3,000 steps, so only the ones above that are added.
  const fromSteps = Math.max(0, walk - 3000) * kg * 0.00038;
  const fromLifting = (liftMinutes / 7 / 60) * kg * 3;
  let burn = rest * 1.2 + fromSteps + fromLifting, learned = false;

  // After two weeks of logging, what you ate and what the scale did say more than any formula.
  const recent = weights.filter((q) => now - q.t < 28 * DAY).sort((a, b) => a.t - b.t);
  const days: number[] = [];
  for (let i = 1; i <= 21; i++) { const k = eaten[dayKey(now - i * DAY)]; if (k > 800) days.push(k); }
  if (days.length >= 14 && recent.length >= 4 && recent[recent.length - 1].t - recent[0].t >= 10 * DAY) {
    const seen = days.reduce((a, b) => a + b, 0) / days.length - trend(recent) * 3500;
    burn = (burn + Math.max(burn * 0.8, Math.min(burn * 1.2, seen))) / 2; learned = true;
  }

  let goal = me.goal, note: string | undefined;
  if (goal === 'lose' && bmi(me.cm, lb) < 18.5) { goal = 'keep'; note = 'Your weight is already on the low side for your height, so this holds it steady instead.'; }
  let kcal = goal === 'lose' ? burn - Math.min(500, burn * 0.18) : goal === 'gain' ? burn + Math.min(300, burn * 0.1) : burn;
  const floor = Math.max(rest, me.sex === 'm' ? 1500 : 1200);
  if (kcal < floor) { kcal = Math.min(burn, floor); if (goal === 'lose') note = 'This is held at your resting burn. Going lower costs muscle and energy.'; }
  kcal = Math.round(kcal / 10) * 10;
  return {
    kcal, burn: Math.round(burn), rest: Math.round(rest), fromSteps: Math.round(fromSteps), fromLifting: Math.round(fromLifting), steps: walk, stepsKnown: known !== null, learned,
    protein: [Math.round((kg * 1.2) / 5) * 5, Math.round((kg * 1.6) / 5) * 5], fat: Math.round((kcal * 0.28) / 9 / 5) * 5, carbs: Math.round((kcal * 0.72 - kg * 1.4 * 4) / 4 / 5) * 5, pace: ((kcal - burn) * 7) / 3500, goal, note,
  };
}

/** The lowest daily number the app will hold, even when someone types their own. */
export const floorFor = (me: Me, lb: number, burn: number) => (bmi(me.cm, lb) < 18.5 ? Math.round(burn / 10) * 10 : me.sex === 'm' ? 1500 : 1200);
/** Your own numbers in place of the worked-out ones. */
export function withOwn(t: Target, own: { kcal: number; p: number; c: number; f: number }, floor: number): Target { const kcal = Math.max(floor, own.kcal); return { ...t, kcal, protein: [own.p || t.protein[0], own.p || t.protein[1]], carbs: own.c, fat: own.f, pace: ((kcal - t.burn) * 7) / 3500, own: true, note: kcal > own.kcal ? 'Your own number was too low for you, so this is the least the app will use.' : undefined }; }

const row = (name: string, g: number, kcal: number, p: number, c: number, f: number): Pick => ({ name, g, kcal, p, c, f, per: [kcal, p, c, f].map((v) => Math.round((v / g) * 1000) / 10) as [number, number, number, number] });
/** Everyday foods in everyday portions, with rounded, typical values. Labels win when you have one. */
export const FOODS: Pick[] = [
  row('2 large eggs', 100, 145, 12, 1, 10), row('Chicken breast, cooked', 150, 250, 46, 0, 5), row('Chicken thigh, cooked', 150, 315, 37, 0, 17), row('Lean ground beef, cooked', 100, 215, 26, 0, 12),
  row('Salmon, cooked', 125, 255, 28, 0, 15), row('Can of tuna, drained', 120, 120, 26, 0, 1), row('Lentils, cooked, 1 cup', 200, 230, 18, 40, 1), row('Chickpeas, cooked, 1 cup', 165, 270, 15, 45, 4),
  row('Tofu, firm', 150, 215, 24, 4, 13), row('Greek yogurt, plain, 3/4 cup', 175, 105, 18, 7, 1), row('Milk 2%, 1 cup', 250, 125, 8, 12, 5), row('Cheddar cheese', 30, 120, 7, 1, 10), row('Whey protein, 1 scoop', 30, 120, 24, 3, 2),
  row('White rice, cooked, 1 cup', 160, 205, 4, 45, 0), row('Pasta, cooked, 1 cup', 140, 220, 8, 43, 1), row('Oats, dry, 1/2 cup', 40, 150, 5, 27, 3), row('Roti, 1 medium', 45, 120, 3, 22, 2), row('Naan, 1 piece', 90, 260, 9, 45, 5), row('Bread, 2 slices', 70, 160, 6, 30, 2),
  row('Potato, baked, medium', 170, 160, 4, 37, 0), row('Peanut butter, 2 tbsp', 32, 190, 7, 7, 16), row('Almonds, small handful', 28, 165, 6, 6, 14), row('Banana', 118, 105, 1, 27, 0), row('Apple', 180, 95, 0, 25, 0), row('Orange', 140, 65, 1, 16, 0), row('Blueberries, 1 cup', 148, 85, 1, 21, 0),
  row('Mixed vegetables, 1 cup', 160, 80, 4, 16, 0), row('Green salad, no dressing', 100, 20, 1, 4, 0), row('Cooking oil, 1 tbsp', 14, 120, 0, 0, 14), row('Dal, 1 cup', 240, 210, 12, 32, 4), row('Chicken curry, 1 cup', 240, 300, 28, 10, 17), row('Chicken biryani, 1 cup', 200, 290, 16, 34, 10),
  row('Butter chicken, 1 cup', 240, 400, 28, 14, 26), row('Paneer', 100, 300, 19, 5, 23), row('Chicken shawarma wrap', 280, 560, 34, 52, 24), row('Falafel wrap', 280, 550, 16, 70, 23), row('Hummus, 1/4 cup', 60, 150, 5, 12, 9), row('Pizza, 1 large slice', 125, 330, 14, 38, 13), row('Cheeseburger, single', 150, 400, 21, 33, 20), row('French fries, medium', 115, 365, 4, 48, 17),
  row('Sushi roll, 8 pieces', 210, 300, 10, 55, 4), row('Coffee with milk and sugar', 260, 60, 2, 10, 2), row('Pop, 1 can', 355, 140, 0, 39, 0), row('Orange juice, 1 cup', 250, 110, 2, 26, 0),
];

/** Same food, different amount. */
export function portion(x: Pick, g: number): Pick {
  if (!x.per) return x;
  const [kcal, p, c, f] = x.per.map((v) => Math.round((v * g) / 100));
  return { ...x, g, kcal, p, c, f };
}
export const mealNow = (d = new Date()): Meal => { const h = d.getHours(); return h >= 4 && h < 11 ? 'breakfast' : h >= 11 && h < 16 ? 'lunch' : h >= 17 && h < 22 ? 'dinner' : 'snack'; };

export type Row = [string, number, number, number, number];
const words = (q: string) => q.toLowerCase().split(/[^a-z0-9%]+/).filter(Boolean);
/** Every word must match. Plain, short names that start with the search come first. */
export function search(q: string, mine: Pick[], big: Row[], max = 40): Pick[] {
  const w = words(q); if (!w.length) return [];
  const score = (name: string) => {
    const n = name.toLowerCase(), parts = words(n); let s = 0;
    for (const k of w) { const i = parts.findIndex((p) => p.startsWith(k)); if (i < 0) return -1; s += i * 3 + (parts[i] === k || parts[i] === `${k}s` ? 0 : 4); }
    return s + parts.length + (/substitute|powder|dried|dehydrated|frozen|salted|imitation|canned|dry\b/.test(n) ? 7 : 0) + (/\braw\b/.test(n) && !/fruit|banana|apple/.test(n) ? 2 : 0);
  };
  const near = mine.map((x) => ({ x, s: score(x.name) })).filter((r) => r.s >= 0).sort((a, b) => a.s - b.s).map((r) => r.x);
  const far = big.map((r) => ({ r, s: score(r[0]) })).filter((r) => r.s >= 0).sort((a, b) => a.s - b.s).slice(0, max).map(({ r }) => portion({ name: r[0], kcal: 0, p: 0, per: [r[1], r[2], r[3], r[4]] }, 100));
  return [...near, ...far].slice(0, max);
}

/** Combinations that close the protein gap without passing the calories left. */
export function ideas(kcalLeft: number, proteinLeft: number, seed = 0): { items: Pick[]; kcal: number; p: number }[] {
  if (kcalLeft < 120) return [];
  const by = (n: string) => FOODS.find((f) => f.name.startsWith(n))!;
  const sets = [['Greek yogurt', 'Banana'], ['Can of tuna', 'Bread'], ['Chicken breast', 'White rice', 'Mixed vegetables'], ['2 large eggs', 'Bread'], ['Lentils', 'Roti'], ['Whey protein', 'Milk'], ['Oats', 'Milk', 'Banana'], ['Dal', 'White rice'], ['Tofu', 'White rice', 'Mixed vegetables'], ['Greek yogurt', 'Blueberries'], ['Chickpeas', 'Green salad'], ['Chicken thigh', 'Potato'], ['Salmon', 'Potato', 'Mixed vegetables'], ['Apple', 'Peanut butter'], ['2 large eggs', 'Roti']];
  return sets.map((s, i) => { const items = s.map(by), kcal = items.reduce((a, q) => a + q.kcal, 0), p = items.reduce((a, q) => a + q.p, 0); return { items, kcal, p, i }; })
    .filter((q) => q.kcal <= kcalLeft * 1.05)
    .map((q) => ({ ...q, s: Math.min(q.p, Math.max(10, proteinLeft)) + (q.kcal / kcalLeft) * 8 + ((q.i * 7 + seed * 5) % 11) })).sort((a, b) => b.s - a.s).slice(0, 4).map(({ items, kcal, p }) => ({ items, kcal, p }));
}

/** Best guess at today's weight between weigh-ins, from what was eaten and burned, or from the recent trend. */
export function weightNow(w: Reading[], eaten: Record<string, number>, burn: number | null, now = Date.now()): { lb: number; from: number; days: number; guess: boolean } | null {
  if (!w.length) return null;
  const s = [...w].sort((a, b) => a.t - b.t), last = s[s.length - 1], days = Math.floor((now - last.t) / DAY);
  if (days < 1) return { lb: last.lb, from: last.t, days: 0, guess: false };
  const recent = s.filter((q) => last.t - q.t < 28 * DAY), slope = recent.length >= 3 && last.t - recent[0].t >= 7 * DAY ? Math.max(-0.3, Math.min(0.3, trend(recent))) : 0;
  let lb = last.lb;
  for (let d = Math.min(days, 28); d >= 1; d--) { const k = eaten[dayKey(now - d * DAY)]; lb += burn && k > 800 ? Math.max(-0.4, Math.min(0.4, (k - burn) / 3500)) : slope; }
  return { lb: Math.round(lb * 10) / 10, from: last.t, days, guess: true };
}

/** Turns an Open Food Facts record into a food, or null when it has no usable calories. */
export function fromLabel(code: string, d: { status?: number; product?: { product_name?: string; brands?: string; serving_quantity?: number | string; nutriments?: Record<string, number | string | undefined> } }): Pick | null {
  const q = d.product, n = q?.nutriments; if (!q || !n) return null;
  const num = (k: string) => { const v = Number(n[k]); return n[k] === undefined || n[k] === '' || !Number.isFinite(v) || v < 0 ? undefined : v; };
  const kj = num('energy_100g'), kcal = num('energy-kcal_100g') ?? (kj === undefined ? undefined : kj / 4.184);
  if (kcal === undefined || kcal > 950) return null;
  const g = Number(q.serving_quantity), brand = q.brands?.split(',')[0]?.trim(), name = q.product_name?.trim() || 'Scanned food';
  return portion({ name: (brand && !name.toLowerCase().includes(brand.toLowerCase()) ? `${name}, ${brand}` : name).slice(0, 60), kcal: 0, p: 0, code, per: [kcal, num('proteins_100g') ?? 0, num('carbohydrates_100g') ?? 0, num('fat_100g') ?? 0].map((v) => Math.round(v * 10) / 10) as [number, number, number, number] }, g > 0 && g < 1500 ? Math.round(g) : 100);
}
/** Reads a search of the product database. Anything without a name or calories is left out, and so are repeats. */
export function readHits(raw: unknown): Pick[] {
  const hits = (raw as { hits?: unknown } | null)?.hits, seen = new Set<string>(); if (!Array.isArray(hits)) return [];
  return hits.flatMap((h) => {
    if (!h || typeof h !== 'object') return []; const b = (h as { brands?: unknown }).brands, brands = Array.isArray(b) ? b.filter((x) => typeof x === 'string').map((x: string) => x.replace(/^[a-z]{2}:/, '')).join(', ') : typeof b === 'string' ? b : undefined;
    const x = fromLabel(String((h as { code?: unknown }).code ?? ''), { product: { ...h, brands } }); if (!x || seen.has(x.name.toLowerCase())) return []; seen.add(x.name.toLowerCase()); return [x];
  }).slice(0, 20);
}
