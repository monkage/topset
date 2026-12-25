// Everything is stored in pounds, centimetres and kilometres, whatever is on screen. That way ranks, friends and backups never depend on a setting.
export interface Units { /** Weights you lift. */ lift: 'lb' | 'kg'; /** Your own weight. */ body: 'lb' | 'kg' | 'st'; /** Height and measurements. */ tall: 'ft' | 'cm'; far: 'km' | 'mi' }
export const PER = 2.20462262, MILE = 1.609344;
const US: Units = { lift: 'lb', body: 'lb', tall: 'ft', far: 'mi' }, METRIC: Units = { lift: 'kg', body: 'kg', tall: 'cm', far: 'km' };
/** What people in a country are used to. */
export function unitsFor(region: string | null | undefined): Units {
  const r = (region ?? '').toUpperCase();
  return r === 'US' || r === 'LR' || r === 'PR' || !r ? US : r === 'CA' ? { ...US, far: 'km' } : r === 'GB' ? { lift: 'kg', body: 'kg', tall: 'ft', far: 'mi' } : METRIC;
}
const ZONE: [RegExp, string][] = [[/^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Montreal|Moncton|Whitehorse|Yellowknife|Iqaluit|Glace_Bay|Goose_Bay|Thunder_Bay|Dawson|Inuvik)/, 'CA'], [/^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Detroit|Boise|Anchorage|Juneau|Indiana|Kentucky|North_Dakota|Menominee|Nome|Sitka)|Pacific\/Honolulu|US\/)/, 'US'], [/^Europe\/(London|Belfast|Jersey|Guernsey|Isle_of_Man)/, 'GB']];
/** The country, going by the clock first. Plenty of phones outside the US are still set to US English. */
export function regionNow(): string | null {
  try { const o = Intl.DateTimeFormat().resolvedOptions(), z = ZONE.find(([q]) => q.test(o.timeZone))?.[1]; if (z) return z; if (/^(Europe|Asia|Africa|Australia|America|Atlantic|Indian|Pacific)\//.test(o.timeZone ?? '')) return 'XX'; return /[-_]([A-Z]{2})\b/.exec(o.locale)?.[1] ?? null; } catch { return null; }
}
let U: Units = US;
export const setUnits = (u: Units) => { U = u; };
export const units = () => U;

/** Quarter steps stay exact. Anything else, usually turned from the other unit, gets one decimal. */
const tidy = (v: number) => { const q = Math.round(v * 4) / 4; return Math.abs(v - q) < 0.006 ? q : Math.round(v * 10) / 10; };
const exact = (v: number) => Math.round(v * 1e4) / 1e4;
/** Pounds to what is on screen, and back. */
export const lift = (lb: number) => tidy(U.lift === 'kg' ? lb / PER : lb);
export const raw = (lb: number) => (U.lift === 'kg' ? lb / PER : lb);
export const unlift = (v: number) => (U.lift === 'kg' ? exact(v * PER) : v);
export const LU = () => U.lift;
export const luWord = () => (U.lift === 'kg' ? 'kilos' : 'pounds');
export const liftText = (lb: number) => `${lift(lb)} ${U.lift}`;
/** Big totals, like everything lifted in a month. */
export const heap = (lb: number) => Math.round(U.lift === 'kg' ? lb / PER : lb);

/** The jump to the next weight a kilo gym has. Dumbbells there usually go up by 2. */
export const kiloStep = (gear: string, step: number) => (gear === 'dumbbell' ? (step >= 5 ? 2 : 1) : step >= 10 ? 5 : step >= 5 ? 2.5 : step >= 2.5 ? 1.25 : 0.5);
export const barNow = () => (U.lift === 'kg' ? 20 : 45);
export const platesNow = () => (U.lift === 'kg' ? [25, 20, 15, 10, 5, 2.5, 1.25] : [45, 35, 25, 10, 5, 2.5, 1.25]);

const one = (v: number) => Math.round(v * 10) / 10;
/** Your own weight. Stone is typed in pounds and read back as stone. */
export const body = (lb: number) => one(U.body === 'kg' ? lb / PER : lb);
export const unbody = (v: number) => (U.body === 'kg' ? exact(v * PER) : v);
export const BU = () => (U.body === 'kg' ? 'kg' : 'lb');
const stone = (lb: number) => { const p = one(lb); return `${Math.floor(p / 14)} st ${one(p % 14)}`; };
export const bodyText = (lb: number) => (U.body === 'st' ? stone(lb) : `${body(lb)} ${U.body}`);
export const inStone = () => U.body === 'st';
/** A change in weight, like 0.5 kg a week. */
export const bodyDiff = (lb: number) => `${one(Math.abs(U.body === 'kg' ? lb / PER : lb))} ${BU()}`;

export const tallText = (cm: number) => { if (U.tall === 'cm') return `${Math.round(cm)} cm`; const i = Math.round(cm / 2.54); return `${Math.floor(i / 12)} ft ${i % 12} in`; };
/** Measurements are kept in inches. */
export const tape = (inch: number) => (U.tall === 'cm' ? Math.round(inch * 2.54 * 2) / 2 : inch), untape = (v: number) => (U.tall === 'cm' ? exact(v / 2.54) : v), TU = () => (U.tall === 'cm' ? 'cm' : 'in');

export const far = (km: number) => (U.far === 'mi' ? Math.round((km / MILE) * 100) / 100 : km), unfar = (v: number) => (U.far === 'mi' ? exact(v * MILE) : v), FU = () => U.far;
