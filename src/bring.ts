import { PER, units } from './units';
import { strFromU8, unzipSync } from 'fflate';
import { BY_ID, EXERCISES, type Color, type Exercise, type Gear, type Muscle, type Pattern, type Slot } from './data/exercises';
import type { Item, Left, Session, SetLog, Split } from './engine';
import type { Cardio, CardioKind } from './health';

// Reads workouts that were logged somewhere else: Hevy, Strong, any spreadsheet, or what an AI chat made out of notes.

// ---------- Tables
/** Reads CSV with commas, semicolons or tabs, with quotes. */
export function rowsOf(text: string): string[][] {
  const t = text.replace(/^\uFEFF/, ''), top = t.slice(0, 2000).split(/\r?\n/).slice(0, 12).map((l) => l.replace(/"[^"]*"/g, ''));
  // The mark that splits the widest of the first lines, so a title above the table does not matter.
  const cut = [',', ';', '\t', '|'].map((c) => ({ c, n: Math.max(...top.map((l) => l.split(c).length)) })).sort((a, b) => b.n - a.n)[0].c, out: string[][] = []; let row: string[] = [], cell = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"' && !cell.trim()) { q = true; cell = ''; }
    else if (c === cut) { row.push(cell.trim()); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cell.trim()); cell = ''; if (row.some(Boolean)) out.push(row); row = []; }
    else cell += c;
  }
  row.push(cell.trim()); if (row.some(Boolean)) out.push(row);
  return out.slice(0, 100000);
}
const plain = (s: string) => s.replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&');
/** Every <tag>…</tag> in order. A plain search, because one pattern run over a whole sheet took minutes on a phone. */
function* parts(s: string, tag: string): Generator<string> {
  const open = `<${tag}`, close = `</${tag}>`;
  for (let p = s.indexOf(open); p >= 0; p = s.indexOf(open, p)) {
    const n = s[p + open.length], gt = s.indexOf('>', p); if (gt < 0) return;
    if (n !== '>' && n !== ' ' && n !== '/' && n !== '\n' && n !== '\r' && n !== '\t') { p = gt; continue; }
    if (s[gt - 1] === '/') { yield ''; p = gt; continue; }
    const end = s.indexOf(close, gt); if (end < 0) return; yield s.slice(gt + 1, end); p = end + close.length;
  }
}
/** The first sheet of an Excel or Google Sheets file that has anything in it. */
export function sheetOf(file: Uint8Array): string[][] {
  let size = 0; const z = unzipSync(file, { filter: (f) => { if (!/^xl\/(sharedStrings\.xml|worksheets\/sheet\d+\.xml)$/.test(f.name)) return false; size += f.originalSize; if (size > 60e6) throw new Error('That file is too big.'); return true; } });
  const words = z['xl/sharedStrings.xml'] ? [...parts(strFromU8(z['xl/sharedStrings.xml']), 'si')].map((m) => plain([...parts(m.replace(/<rPh[\s\S]*?<\/rPh>/g, ''), 't')].join(''))) : [];
  const sheets = Object.keys(z).filter((k) => k.includes('worksheets')).sort((a, b) => parseInt(a.replace(/\D/g, ''), 10) - parseInt(b.replace(/\D/g, ''), 10)); let best: string[][] = [];
  for (const k of sheets) {
    const rows: string[][] = [];
    for (const r of parts(strFromU8(z[k]), 'row')) {
      // Excel keeps thousands of coloured but empty lines under a table.
      if (!r.includes('<v') && !r.includes('<is')) continue;
      const row: string[] = [];
      for (let p = r.indexOf('<c'); p >= 0; p = r.indexOf('<c', p)) {
        const gt = r.indexOf('>', p); if (gt < 0) break; const head = r.slice(p, gt), shut = head.endsWith('/'), end = shut ? gt : r.indexOf('</c>', gt); if (end < 0) break; p = end + 1;
        const a = head.indexOf(' r="'); let i = 0; if (a < 0) i = row.length; else { for (let q = a + 4; ; q++) { const n = head.charCodeAt(q) - 64; if (!(n >= 1 && n <= 26)) break; i = i * 26 + n; } i--; } if (i > 60) break;
        if (shut || i < 0) continue; const b = head.indexOf(' t="'), t = b < 0 ? '' : head.slice(b + 4, head.indexOf('"', b + 4)), v0 = r.indexOf('<v', gt), v1 = v0 < 0 || v0 > end ? -1 : r.indexOf('>', v0), v = v1 < 0 || v1 > end ? '' : r.slice(v1 + 1, r.indexOf('<', v1));
        while (row.length < i) row.push(''); row[i] = (t === 's' ? words[Number(v)] ?? '' : t === 'inlineStr' ? plain(r.slice(gt + 1, end)) : t ? plain(v) : v).trim();
      }
      if (row.some(Boolean)) rows.push(row); if (rows.length >= 100000) break;
    }
    if (rows.length > best.length) best = rows;
  }
  return best;
}

// ---------- Columns
type Col = 'date' | 'end' | 'long' | 'title' | 'ex' | 'w' | 'reps' | 'sets' | 'secs' | 'rpe' | 'kind' | 'left';
const NAMES: Record<Col, RegExp> = {
  date: /^(date|day|when|start[_ ]?time|start|datum|workout date|timestamp)$/, end: /^(end[_ ]?time|end)$/, long: /^(duration|workout[_ ]?duration)$/, title: /^(title|workout|workout[_ ]?name|routine|session|split|program)$/,
  ex: /^(exercise|exercise[_ ]?(title|name)|lift|movement|name)$/, w: /^(weight|load|wt|lbs?|kgs?|kilos|pounds|weight[_ ]?\(?(lbs?|kgs?)\)?)$/i, reps: /^(reps?|repetitions|reps or seconds)$/, sets: /^(sets|number of sets|no\.? of sets)$/,
  secs: /^(seconds|duration[_ ]?seconds|time)$/, rpe: /^rpe$/, kind: /^(set[_ ]?type|set order)$/, left: /^(reps left|rir)$/,
};
const nice = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** Is 03/04 the 3rd of April? Only answered when some date in the file proves it. */
export const dayFirst = (all: string[]): boolean | null => { let d = false, m = false; for (const s of all) { const q = /^(\d{1,2})[/.-](\d{1,2})[/.-]\d{2,4}/.exec(s); if (!q) continue; if (+q[1] > 12) d = true; if (+q[2] > 12) m = true; } return d && !m ? true : m && !d ? false : null; };
export function dateOf(text: string, dmy: boolean): number | null {
  const s = text.trim(); let y = 0, m = 0, d = 0, q = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(s);
  if (/^\d{5}(\.\d+)?$/.test(s)) { const n = +s; if (n < 30000 || n > 70000) return null; const u = new Date(Math.round((n - 25569) * 86400000)); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate(), u.getUTCHours() || 12, u.getUTCMinutes()).getTime(); }
  if (q) { y = +q[1]; m = +q[2]; d = +q[3]; }
  else if ((q = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/.exec(s))) { y = +q[3]; m = +q[dmy ? 2 : 1]; d = +q[dmy ? 1 : 2]; }
  else {
    const w = /([a-z]{3})[a-z]*/gi; let n: RegExpExecArray | null; while ((n = w.exec(s))) { const i = MON.indexOf(n[1].toLowerCase()); if (i >= 0) { m = i + 1; break; } }
    const nums = (s.replace(/\d{1,2}:\d{2}.*/, '').match(/\d+/g) ?? []).map(Number); if (!m) return null; d = nums.find((k) => k >= 1 && k <= 31) ?? 0; y = nums.find((k) => k > 99) ?? 0;
  }
  if (y && y < 100) y += 2000; const now = new Date(); if (!y) { y = now.getFullYear(); if (new Date(y, m - 1, d).getTime() > now.getTime() + 86400000) y--; }
  if (m < 1 || m > 12 || d < 1 || d > 31 || y < 1990 || y > 2100) return null;
  const c = /(\d{1,2}):(\d{2})(?::\d{2})?\s*([ap]m)?/i.exec(s); let h = c ? +c[1] : 12; const min = c ? +c[2] : 0; if (c?.[3]) h = (h % 12) + (/p/i.test(c[3]) ? 12 : 0);
  const t = new Date(y, m - 1, d, h, min); return t.getMonth() === m - 1 ? t.getTime() : null;
}
const numOf = (s: string | undefined) => { const q = /-?\d+(?:[.,]\d+)?/.exec((s ?? '').replace(/(\d),(\d{3})(?!\d)/g, '$1$2')); return q ? parseFloat(q[0].replace(',', '.')) : 0; };

/** "1h 5m", "02 hours 22 minutes 27 seconds" or "1:05:00", in milliseconds. */
export const longOf = (s: string) => { const c = /^(\d+):(\d{2}):(\d{2})$/.exec(s.trim()), n = (q: RegExp) => Number(q.exec(s)?.[1] ?? 0); return (c ? +c[1] * 3600 + +c[2] * 60 + +c[3] : n(/(\d+)\s*h/i) * 3600 + n(/(\d+)\s*m/i) * 60 + n(/(\d+)\s*s/i)) * 1000; };
/** Cardio that some apps file as an exercise. */
const RUNS: [RegExp, CardioKind][] = [[/treadmill|\brun|jog|sprint/i, 'run'], [/^walk(ing)?$|hik(e|ing)/i, 'walk'], [/bike|biking|cycling|\bspin/i, 'bike'], [/rowing|rower|\berg\b/i, 'row'], [/stair/i, 'stairs'], [/elliptical|cross ?trainer/i, 'cross'], [/swim|jump rope|skipping/i, 'sport']];
/** What the numbers themselves say. 52.9109 is 24 kilos turned into pounds, so the column is in pounds. */
export function guessUnit(ws: number[]): 'lb' | 'kg' | null {
  const odd = [...new Set(ws.filter((w) => w > 0 && Math.abs(w * 4 - Math.round(w * 4)) > 0.03))]; if (odd.length < 4) return null;
  const near = (x: number, step: number) => Math.abs(x / step - Math.round(x / step)) * step < 0.03, share = (f: (w: number) => boolean) => odd.filter(f).length / odd.length;
  return share((w) => near(w / PER, 0.5)) >= 0.8 ? 'lb' : share((w) => near(w * PER, 2.5)) >= 0.8 ? 'kg' : null;
}

export interface Row { t: number; end?: number; title: string; ex: string; w: number; unit: 'lb' | 'kg' | null; r: number; left: Left; time: boolean }
export interface Found { app: 'Hevy' | 'Strong' | 'a file'; rows: Row[]; /** Null when the file does not say. */ unit: 'lb' | 'kg' | null; /** Only a guess, so it still gets asked. */ guess?: 'lb' | 'kg' | null; cardio?: Cardio[]; /** Lines that made no sense. */ skipped: number; /** The dates could be read two ways. */ twoWays: boolean; /** A plan without dates: which exercises on which day. */ plan: { day: string; ex: string; sets: number }[] }
/** Finds the columns, whatever they are called and whatever order they are in. */
export function readTable(table: string[][], dmy?: boolean): Found | null {
  let at = -1; const col: Partial<Record<Col, number>> = {};
  for (let i = 0; i < Math.min(15, table.length); i++) {
    const got: Partial<Record<Col, number>> = {};
    table[i].forEach((c, k) => { for (const n of Object.keys(NAMES) as Col[]) if (got[n] === undefined && NAMES[n].test(nice(c))) { got[n] = k; break; } });
    if (got.ex !== undefined && (got.reps !== undefined || got.sets !== undefined || got.secs !== undefined)) { at = i; Object.assign(col, got); break; }
  }
  if (at < 0) return null;
  const head = table[at].map(nice), body = table.slice(at + 1), cell = (r: string[], c: Col) => (col[c] === undefined ? '' : r[col[c]!] ?? '');
  // "Day" can be a date or a name like Monday or Push.
  const isDate = (s: string) => dateOf(s, false) !== null || dateOf(s, true) !== null, dated = col.date !== undefined && body.some((r) => isDate(cell(r, 'date')));
  const app = head.includes('exercise_title') ? 'Hevy' : head.includes('set order') && head.includes('exercise name') ? 'Strong' : 'a file';
  const wh = col.w === undefined ? '' : head[col.w], unit = /kg|kilo/.test(wh) ? 'kg' as const : /lb|pound/.test(wh) ? 'lb' as const : null;
  if (!dated) {
    const plan: Found['plan'] = []; let day = '', ex = '';
    body.forEach((r) => { day = cell(r, 'title') || cell(r, 'date') || day; ex = cell(r, 'ex'); if (!ex) return; const n = col.sets !== undefined ? numOf(cell(r, 'sets')) : 0, old = plan.find((q) => q.day === day && q.ex === ex); if (old && !n) old.sets++; else if (!old) plan.push({ day: day || 'Workout', ex, sets: Math.max(1, Math.min(10, Math.round(n || (col.sets === undefined && col.reps !== undefined ? 1 : 3)))) }); });
    return plan.length ? { app, rows: [], unit, skipped: 0, twoWays: false, plan } : null;
  }
  const known = dayFirst(body.map((r) => cell(r, 'date'))), order = known ?? dmy ?? false, rows: Row[] = [], cardio: Cardio[] = []; let skipped = 0, date = '', title = '', ex = '';
  for (const r of body) {
    // A merged or empty cell means the same as the line above.
    if (cell(r, 'date')) { if (cell(r, 'date') !== date) title = ''; date = cell(r, 'date'); } if (cell(r, 'title')) title = cell(r, 'title'); if (cell(r, 'ex')) ex = cell(r, 'ex');
    const kind = nice(cell(r, 'kind')); if (/rest timer|note/.test(kind)) continue;
    const t = dateOf(date, order), wt = cell(r, 'w'), both = /(\d+)\s*[x×]\s*(\d+)/i.exec(cell(r, 'reps')), reps = both ? +both[2] : numOf(cell(r, 'reps')), secs = numOf(cell(r, 'secs')), n = Math.max(1, Math.min(20, both ? +both[1] : col.sets !== undefined ? numOf(cell(r, 'sets')) || 1 : 1));
    const run = t !== null && ex && !(reps > 0) && secs >= 60 && secs < 43200 && !(numOf(wt) > 0) ? RUNS.find(([q]) => q.test(ex)) : undefined;
    if (run) { cardio.push({ id: `in${t!.toString(36)}${run[1]}${cardio.length}`, t: t!, kind: run[1], min: Math.max(1, Math.round(secs / 60)) }); continue; }
    if (t === null || !ex || !(reps > 0 || secs > 0) || reps > 1000 || numOf(wt) > 2500 || t > Date.now() + 86400000) { if (r.some(Boolean)) skipped++; continue; }
    if (/^(warm|w$|d$|drop)/.test(kind) || /warm.?up/i.test(ex)) { if (!/^d/.test(kind)) continue; }
    const rpe = numOf(cell(r, 'rpe')), rir = cell(r, 'left'), left: Left = rir ? (numOf(rir) >= 3 ? 3 : numOf(rir) >= 1 ? 1 : 0) : rpe ? (rpe >= 9.5 ? 0 : rpe >= 7.5 ? 1 : 3) : 1;
    const own = /kg/i.test(wt) ? 'kg' as const : /lb|#/i.test(wt) ? 'lb' as const : unit, end = col.end !== undefined ? dateOf(cell(r, 'end'), order) ?? undefined : t !== null && longOf(cell(r, 'long')) > 0 ? t + longOf(cell(r, 'long')) : undefined;
    for (let k = 0; k < n; k++) rows.push({ t, end, title, ex, w: Math.max(0, numOf(wt)), unit: own, r: reps > 0 ? Math.round(reps) : Math.round(secs), left, time: !(reps > 0) });
  }
  return rows.length ? { app, rows, unit: rows.every((q) => q.unit) ? rows[0].unit : null, guess: guessUnit(rows.map((q) => q.w)), cardio, skipped, twoWays: known === null && rows.some((_, i) => i < 1) && body.some((r) => /^(\d{1,2})[/.-](\d{1,2})[/.-]\d{2,4}/.test(cell(r, 'date'))), plan: [] } : null;
}
/** Anything pasted or opened. AI chats like to put their answer in a code block. */
export const readText = (text: string, dmy?: boolean) => readTable(rowsOf(/```[a-z]*\n([\s\S]*?)```/i.exec(text)?.[1] ?? text), dmy);

// ---------- Which exercise is it
const SAME: Record<string, string> = {};
const also = (id: string, ...names: string[]) => names.forEach((n) => { SAME[key(n)] = id; });
/** The same words in any order, without brackets or plurals. */
const SMALL: Record<string, string> = { ups: 'up' };
const DROP = new Set(['the', 'with', 'a', 'on', 'using', 'and', 'exercise']), FIX: Record<string, string> = { db: 'dumbbell', bb: 'barbell', dumbell: 'dumbbell', dumbbells: 'dumbbell', ohp: 'overhead press', rdl: 'romanian deadlift', pulldowns: 'pulldown', pullup: 'pull up', pullups: 'pull up', chinup: 'chin up', chinups: 'chin up', pushup: 'push up', pushups: 'push up', situp: 'sit up', lat: 'lat', tricep: 'triceps', bicep: 'biceps', smith: 'smith', delts: 'delt', flyes: 'fly', flys: 'fly', flies: 'fly', extensions: 'extension', raises: 'raise', curls: 'curl', rows: 'row', presses: 'press', squats: 'squat', lunges: 'lunge', deadlifts: 'deadlift', dips: 'dip', crunches: 'crunch', shrugs: 'shrug', thrusts: 'thrust', pulls: 'pull', skullcrushers: 'skullcrusher', skull: 'skullcrusher', crushers: '', crusher: '', kickbacks: 'kickback' };
export function wordsOf(name: string): string[] { return [...new Set(name.toLowerCase().replace(/lat pull ?down/g, 'lat pulldown').replace(/pull ?down/g, 'pulldown').replace(/push ?down|press ?down/g, 'pushdown').replace(/\bt[- ]bar\b/g, 'tbar').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').flatMap((w) => (FIX[w] ?? SMALL[w] ?? w).split(' ')).filter((w) => w && !DROP.has(w)))].sort(); }
const key = (name: string) => wordsOf(name).join(' ');
also('bb-bench', 'Bench Press (Barbell)', 'Bench Press', 'Flat Bench', 'Bench', 'Flat Bench Press', 'Barbell Bench'); also('db-bench', 'Bench Press (Dumbbell)', 'Flat Dumbbell Press', 'Dumbbell Press', 'Dumbbell Chest Press', 'Flat Dumbbell Bench Press'); also('smith-bench', 'Bench Press (Smith Machine)', 'Smith Bench Press', 'Smith Bench');
also('machine-press', 'Chest Press (Machine)', 'Chest Press', 'Seated Chest Press', 'Machine Press'); also('incline-db', 'Incline Bench Press (Dumbbell)', 'Incline Dumbbell Bench Press', 'Incline Press (Dumbbell)', 'Incline Dumbbell'); also('incline-bb', 'Incline Bench Press (Barbell)', 'Incline Bench Press', 'Incline Bench', 'Incline Press'); also('incline-machine', 'Incline Chest Press (Machine)', 'Incline Machine Press', 'Incline Bench Press (Smith Machine)', 'Incline Smith Press', 'Smith Machine Incline Press');
also('pec-deck', 'Butterfly (Pec Deck)', 'Chest Fly (Machine)', 'Chest Fly', 'Pec Fly', 'Machine Fly', 'Pec Deck Fly', 'Butterfly', 'Seated Chest Fly'); also('crossover', 'Cable Fly Crossovers', 'Cable Fly', 'Cable Crossover', 'Chest Fly (Cable)', 'Low Cable Fly Crossovers', 'High to Low Cable Fly', 'High Cable Fly', 'Cable Chest Fly', 'Seated Chest Flys (Cable)');
also('pulldown', 'Lat Pulldown (Cable)', 'Lat Pulldown (Machine)', 'Lat Pulldown', 'Pulldown', 'Wide Grip Lat Pulldown', 'Lat Pulldown Wide Grip (Cable)', 'Pull Down'); also('underhand-pulldown', 'Reverse Grip Lat Pulldown (Cable)', 'Lat Pulldown Underhand (Cable)', 'Underhand Lat Pulldown'); also('close-pulldown', 'Lat Pulldown Close Grip (Cable)', 'Close Grip Lat Pulldown', 'V Bar Lat Pulldown', 'Neutral Grip Lat Pulldown');
also('pull-up', 'Pull Up', 'Pull Up (Bodyweight)', 'Wide Pull Up', 'Pull Up (Weighted)', 'Weighted Pull Up'); also('chin-up', 'Chin Up', 'Chin Up (Weighted)', 'Weighted Chin Up'); also('cable-row', 'Seated Cable Row V Grip (Cable)', 'Seated Row (Cable)', 'Seated Row', 'Cable Row', 'Seated Cable Row Bar Grip', 'Seated Cable Row', 'Low Row', 'Seated Cable Row - V Grip (Cable)', 'Seated Cable Row - Bar Grip'); also('machine-row', 'Seated Row (Machine)', 'Iso Lateral Row (Machine)', 'Machine Row', 'Row Machine', 'Chest Supported Row', 'Chest Supported Row (Machine)', 'High Row', 'Iso-Lateral High Row (Machine)');
also('db-row', 'Dumbbell Row', 'Bent Over One Arm Row (Dumbbell)', 'Single Arm Dumbbell Row', 'One Arm Dumbbell Row', 'Bent Over Row (Dumbbell)', 'Bent Over Row - Dumbbell'); also('bb-row', 'Bent Over Row (Barbell)', 'Barbell Row', 'Bent Over Row', 'Bent Over Barbell Row', 'Pendlay Row (Barbell)', 'Pendlay Row'); also('tbar-row', 'T Bar Row', 'T-Bar Row (Machine)');
also('bb-ohp', 'Overhead Press (Barbell)', 'Overhead Press', 'Military Press', 'Shoulder Press (Barbell)', 'Standing Military Press (Barbell)', 'Seated Overhead Press (Barbell)', 'Barbell Shoulder Press', 'Strict Military Press (Barbell)', 'Seated Shoulder Press (Barbell)'); also('db-shoulder', 'Shoulder Press (Dumbbell)', 'Overhead Press (Dumbbell)', 'Seated Dumbbell Shoulder Press', 'Seated Shoulder Press (Dumbbell)', 'Seated Overhead Press (Dumbbell)', 'Dumbbell Overhead Press', 'Shoulder Press'); also('machine-shoulder', 'Shoulder Press (Machine)', 'Seated Shoulder Press (Machine)', 'Shoulder Press (Smith Machine)', 'Overhead Press (Smith Machine)', 'Shoulder Press (Machine Plates)', 'Shoulder Press (Plate Loaded)'); also('arnold', 'Arnold Press (Dumbbell)', 'Arnold Press');
also('lateral', 'Lateral Raise (Dumbbell)', 'Lateral Raise', 'Side Lateral Raise', 'Dumbbell Lateral Raise', 'Lateral Raise (Machine)', 'Side Raise', 'Lat Raise', 'Lat Raises'); also('cable-lateral', 'Lateral Raise (Cable)', 'Single Arm Lateral Raise (Cable)', 'Cable Lateral Raise'); also('rear-delt', 'Rear Delt Fly', 'Rear Delt Reverse Fly (Dumbbell)', 'Rear Delt Raise', 'Reverse Fly (Dumbbell)', 'Reverse Fly', 'Rear Delt Reverse Fly (Machine)', 'Reverse Fly (Machine)', 'Reverse Pec Deck', 'Rear Delt Fly (Machine)', 'Chest Supported Reverse Fly (Dumbbell)'); also('face-pull', 'Face Pull', 'Face Pull (Cable)', 'Face Pulls'); also('shrug', 'Shrug (Dumbbell)', 'Shrug (Barbell)', 'Shrug', 'Dumbbell Shrug', 'Barbell Shrug');
also('curl', 'Bicep Curl (Dumbbell)', 'Dumbbell Curl', 'Bicep Curl', 'Biceps Curl', 'Seated Incline Curl (Dumbbell)', 'Incline Curl (Dumbbell)', 'Incline Dumbbell Curl', 'Seated Dumbbell Curl', 'Curl', 'Alternating Dumbbell Curl', 'Concentration Curl'); also('hammer', 'Hammer Curl (Dumbbell)', 'Hammer Curl', 'Cross Body Hammer Curl'); also('rope-curl', 'Hammer Curl (Cable)', 'Rope Curl', 'Cable Hammer Curl', 'Rope Cable Curl'); also('cable-curl', 'Bicep Curl (Cable)', 'Cable Curl', 'Behind the Back Curl (Cable)', 'Cable Bicep Curl', 'Bicep Curl (Machine)'); also('bb-curl', 'Bicep Curl (Barbell)', 'Barbell Curl', 'EZ Bar Biceps Curl', 'EZ Bar Curl', 'EZ Curl', 'Bicep Curl (EZ Bar)', 'EZ Bar Bicep Curl'); also('preacher', 'Preacher Curl (Machine)', 'Preacher Curl', 'Preacher Curl (Barbell)', 'Preacher Curl (Dumbbell)', 'Preacher Curl (EZ Bar)');
also('pushdown', 'Triceps Rope Pushdown', 'Tricep Pushdown Rope', 'Triceps Pushdown (Cable - Rope)', 'Rope Pushdown', 'Triceps Pushdown', 'Tricep Pushdown', 'Triceps Pushdown (Cable)', 'Cable Triceps Pushdown'); also('bar-pushdown', 'Triceps Pushdown (Cable - Straight Bar)', 'Bar Pushdown', 'Triceps Pushdown Bar', 'Straight Bar Pushdown'); also('overhead-tri', 'Triceps Extension (Dumbbell)', 'Overhead Triceps Extension', 'Triceps Extension', 'Overhead Triceps Extension (Cable)', 'Triceps Extension (Cable)', 'Single Arm Triceps Extension (Dumbbell)', 'Overhead Extension', 'Cable Overhead Triceps Extension'); also('skullcrusher', 'Skullcrusher (Barbell)', 'Skullcrusher', 'Skull Crusher', 'Skullcrusher (Dumbbell)', 'Lying Triceps Extension'); also('dip', 'Bench Dip', 'Chair Dip');
also('back-squat', 'Squat (Barbell)', 'Squat', 'Back Squat', 'Barbell Squat', 'Full Squat', 'High Bar Squat', 'Low Bar Squat'); also('smith-squat', 'Squat (Smith Machine)', 'Smith Squat'); also('db-squat', 'Squat (Dumbbell)'); also('goblet-squat', 'Goblet Squat', 'Sumo Squat (Dumbbell)', 'Goblet Squat (Dumbbell)', 'Goblet Squat (Kettlebell)'); also('hack-squat', 'Hack Squat (Machine)', 'Hack Squat', 'Pendulum Squat (Machine)'); also('leg-press', 'Leg Press (Machine)', 'Leg Press', 'Seated Leg Press', 'Seated Leg Press (Machine)', 'Leg Press Horizontal (Machine)'); also('lunge', 'Lunge (Dumbbell)', 'Lunge', 'Walking Lunge (Dumbbell)', 'Walking Lunge', 'Dumbbell Walking Lunge'); also('split-squat', 'Bulgarian Split Squat', 'Split Squat', 'Bulgarian Split Squat (Dumbbell)'); also('reverse-lunge', 'Reverse Lunge');
also('leg-ext', 'Leg Extension (Machine)', 'Leg Extension', 'Quad Extension'); also('seated-curl', 'Seated Leg Curl (Machine)', 'Seated Leg Curl', 'Leg Curl', 'Hamstring Curl', 'Seated Hamstring Curl'); also('lying-curl', 'Lying Leg Curl (Machine)', 'Lying Leg Curl', 'Lying Hamstring Curl'); also('bb-rdl', 'Romanian Deadlift (Barbell)', 'Romanian Deadlift', 'RDL', 'Straight Leg Deadlift', 'Stiff Leg Deadlift (Barbell)'); also('db-rdl', 'Romanian Deadlift (Dumbbell)', 'Dumbbell RDL', 'Straight Leg Deadlift (Dumbbell)'); also('deadlift', 'Deadlift (Barbell)', 'Deadlift', 'Conventional Deadlift', 'Sumo Deadlift (Barbell)', 'Sumo Deadlift', 'Deadlift (Trap Bar)', 'Trap Bar Deadlift'); also('back-ext', 'Back Extension', 'Back Extension (Hyperextension)', 'Hyperextension', 'Back Extension (Machine)');
also('bridge', 'Glute Bridge'); also('bb-thrust', 'Hip Thrust (Barbell)', 'Hip Thrust', 'Barbell Hip Thrust', 'Hip Thrust (Machine)', 'Hip Thrust (Smith Machine)'); also('hip-abduct', 'Hip Abduction (Machine)', 'Hip Abductor (Machine)', 'Hip Abduction', 'Abductor Machine'); also('hip-adduct', 'Hip Adduction (Machine)', 'Hip Adductor (Machine)', 'Hip Adduction', 'Adductor Machine'); also('calf-raise', 'Standing Calf Raise (Machine)', 'Calf Raise', 'Calf Raises', 'Standing Calf Raise', 'Standing Calf Raise (Smith)', 'Seated Calf Raise (Machine)', 'Seated Calf Raise', 'Seated Calf Raise (Plate Loaded)', 'Standing Calf Raise (Dumbbell)'); also('calf-press', 'Calf Press (Machine)', 'Calf Press', 'Calf Press on Leg Press', 'Calf Press on Seated Leg Press');
also('push-up', 'Push Up', 'Push Up (Bodyweight)'); also('incline-pushup', 'Incline Push Up'); also('decline-pushup', 'Decline Push Up'); also('plank', 'Plank'); also('side-plank', 'Side Plank'); also('crunch', 'Crunch', 'Sit Up'); also('cable-crunch', 'Cable Crunch', 'Crunch (Cable)', 'Kneeling Cable Crunch'); also('reverse-crunch', 'Reverse Crunch'); also('bicycle', 'Bicycle Crunch'); also('dead-bug', 'Dead Bug'); also('climber', 'Mountain Climber'); also('air-squat', 'Bodyweight Squat', 'Squat (Bodyweight)', 'Air Squat'); also('hip-thrust', 'Hip Thrust (Bodyweight)'); also('step-up', 'Step Up', 'Step Up (Dumbbell)', 'Dumbbell Step Up');

// The second list goes last, because it is more exact than what is above.
also('dips', 'Dips', 'Dip', 'Chest Dip', 'Triceps Dip', 'Tricep Dips', 'Parallel Bar Dips', 'Weighted Dips', 'Dips (Weighted)', 'Chest Dip (Weighted)', 'Triceps Dip (Weighted)', 'Bodyweight Dips'); also('dip', 'Bench Dip', 'Chair Dip'); also('close-pushup', 'Diamond Push Up', 'Close Grip Push Up', 'Close Push Up', 'Triceps Push Up'); also('pike-pushup', 'Pike Push Up');
also('close-bench', 'Bench Press - Close Grip (Barbell)', 'Close Grip Bench Press', 'Close Grip Bench'); also('decline-bb', 'Decline Bench Press (Barbell)', 'Decline Bench Press', 'Decline Barbell Press', 'Decline Bench'); also('decline-db', 'Decline Bench Press (Dumbbell)', 'Decline Dumbbell Press'); also('plate-press', 'Iso-Lateral Chest Press', 'Iso-Lateral Chest Press (Machine)', 'Iso Lateral Bench Press', 'Hammer Strength Chest Press', 'Chest Press (Plate Loaded)', 'Plate Loaded Chest Press');
also('db-fly', 'Chest Fly (Dumbbell)', 'Dumbbell Fly', 'Dumbbell Chest Fly', 'Flat Dumbbell Fly'); also('incline-fly', 'Incline Chest Fly (Dumbbell)', 'Incline Dumbbell Fly'); also('low-fly', 'Low to High Cable Fly', 'Low Cable Fly', 'Incline Cable Fly'); also('pullover', 'Pullover (Dumbbell)', 'Dumbbell Pullover', 'Pullover'); also('straight-pulldown', 'Straight Arm Lat Pulldown (Cable)', 'Straight Arm Pulldown', 'Straight Arm Pushdown', 'Cable Pullover', 'Rope Straight Arm Pulldown', 'Lat Prayer');
also('high-row', 'High Row', 'Machine High Row', 'High Row (Machine)', 'Iso-Lateral High Row', 'Iso-Lateral High Row (Machine)'); also('plate-row', 'Iso-Lateral Row', 'Iso-Lateral Row (Machine)', 'Iso-Lateral Low Row', 'Hammer Strength Row', 'Plate Loaded Row'); also('one-arm-row', 'One Arm Seated Cable Row', 'Single Arm Cable Row', 'One Arm Cable Row', 'Single Arm Seated Cable Row'); also('inverted-row', 'Inverted Row', 'Inverted Row (Bodyweight)', 'Body Row', 'Australian Pull Up');
also('plate-shoulder', 'Iso-Lateral Shoulder Press', 'Iso-Lateral Shoulder Press (Machine)', 'Hammer Strength Shoulder Press', 'Shoulder Press (Plate Loaded)', 'Shoulder Press (Machine Plates)'); also('machine-lateral', 'Lateral Raise (Machine)', 'Machine Lateral Raise'); also('front-raise', 'Front Raise (Dumbbell)', 'Front Raise', 'Dumbbell Front Raise'); also('upright-row', 'Upright Row (Barbell)', 'Upright Row', 'Barbell Upright Row'); also('cable-upright', 'Upright Row (Cable)', 'Cable Upright Row');
also('rear-machine', 'Rear Delt Reverse Fly (Machine)', 'Reverse Fly (Machine)', 'Reverse Pec Deck', 'Rear Delt Fly (Machine)', 'Machine Rear Delt Fly', 'Machine Reverse Fly'); also('cable-rear', 'Rear Delt Reverse Fly (Cable)', 'Reverse Fly (Cable)', 'Cable Rear Delt Fly', 'Cable Reverse Fly'); also('bb-shrug', 'Shrug (Barbell)', 'Barbell Shrug');
also('front-squat', 'Front Squat', 'Front Squat (Barbell)'); also('bb-lunge', 'Lunge (Barbell)', 'Barbell Lunge', 'Walking Lunge (Barbell)'); also('db-step-up', 'Step Up (Dumbbell)', 'Dumbbell Step Up'); also('trap-deadlift', 'Deadlift (Trap Bar)', 'Trap Bar Deadlift', 'Hex Bar Deadlift'); also('good-morning', 'Good Morning', 'Good Morning (Barbell)'); also('standing-curl', 'Standing Leg Curl', 'Standing Leg Curl (Machine)'); also('cable-kickback', 'Glute Kickback (Cable)', 'Cable Kickback', 'Standing Cable Glute Kickback', 'Cable Glute Kickback');
also('leg-press', 'Horizontal Leg Press', 'Leg Press Horizontal (Machine)'); also('seated-calf', 'Seated Calf Raise', 'Seated Calf Raise (Machine)', 'Seated Calf Raise (Plate Loaded)', 'Machine Seated Calf Raise');
also('ez-curl', 'EZ Bar Biceps Curl', 'EZ Bar Curl', 'EZ Curl', 'Bicep Curl (EZ Bar)', 'EZ Bar Bicep Curl'); also('machine-curl', 'Bicep Curl (Machine)', 'Machine Bicep Curl', 'Machine Curl'); also('db-preacher', 'Preacher Curl (Dumbbell)', 'Dumbbell Preacher Curl', 'One Arm Preacher Curl'); also('reverse-curl', 'Reverse Barbell Curl', 'Reverse Curl (Barbell)', 'Reverse Curl', 'EZ Bar Reverse Curl', 'Reverse Curl (EZ Bar)'); also('db-reverse-curl', 'Reverse Curl (Dumbbell)', 'Reverse Dumbbell Curl');
also('wrist-curl', 'Wrist Curl', 'Seated Palms Up Wrist Curl', 'Dumbbell Wrist Curl', 'Wrist Curl (Dumbbell)', 'Forearm Curl'); also('reverse-wrist-curl', 'Reverse Wrist Curl', 'Seated Wrist Extension', 'Wrist Extension', 'Dumbbell Reverse Wrist Curl', 'Reverse Wrist Curl (Dumbbell)');
also('cable-overhead', 'Overhead Triceps Extension (Cable)', 'Triceps Extension (Cable)', 'Cable Overhead Triceps Extension', 'Cable Overhead Extension', 'Rope Overhead Triceps Extension'); also('one-arm-pushdown', 'Single Arm Tricep Pushdown', 'One Arm Triceps Pushdown', 'Single Arm Triceps Pushdown (Cable)', 'One Arm Pushdown', 'Single Arm Cable Pushdown'); also('one-arm-overhead', 'Single Arm Triceps Extension (Dumbbell)', 'One Arm Overhead Triceps Extension', 'Single Arm Overhead Triceps Extension'); also('machine-tri', 'Triceps Extension (Machine)', 'Machine Triceps Extension', 'Triceps Extension Machine');
also('hanging-raise', 'Hanging Leg Raise', 'Hanging Knee Raise', 'Hanging Raise'); also('chair-raise', "Captain's Chair Leg Raise", 'Captain’s Chair Leg Raise', "Captain's Chair Knee Raise", 'Leg Raise Parallel Bars', 'Knee Raise Parallel Bars', 'Knee Raise', 'Vertical Knee Raise'); also('leg-raise', 'Lying Leg Raise', 'Leg Raise'); also('rollout', 'Ab Wheel', 'Ab Rollout', 'Ab Wheel Rollout', 'Ab Roller'); also('machine-crunch', 'Crunch (Machine)', 'Machine Crunch', 'Ab Crunch (Machine)', 'Ab Crunch Machine', 'Ab Machine'); also('side-bend', 'Side Bend (Dumbbell)', 'Side Bend', 'Dumbbell Side Bend');

export interface Match { name: string; n: number; /** The Topset exercise, or null for a new one. */ ex: string | null; sure: boolean }
const GEARS = ['dumbbell', 'barbell', 'smith', 'cable', 'machine', 'band', 'bodyweight', 'kettlebell', 'bar', 'ez', 'plate', 'loaded', 'plates'];
/** A machine and a dumbbell version are different lifts. Mixing them up would suggest dangerous weights. */
const FITS: Record<string, Gear[]> = { dumbbell: ['dumbbell'], kettlebell: ['dumbbell'], barbell: ['barbell'], ez: ['barbell'], smith: ['smith'], cable: ['cable'], machine: ['machine', 'plates', 'cable'], plate: ['plates', 'machine'], band: ['band'] };
const fits = (w: string[], id: string) => { const g = w.filter((c) => FITS[c]); return !g.length || g.some((c) => FITS[c].includes(BY_ID[id].gear)) && !(w.includes('smith') && BY_ID[id].gear !== 'smith'); };
export function matchOf(name: string): { ex: string | null; sure: boolean } {
  // The same words in another order, and another lift.
  if (/fly|flye|cross ?over/i.test(name) && /(high|low) to (high|low)/i.test(name)) return { ex: /low to high/i.test(name) ? 'low-fly' : 'crossover', sure: true };
  const k = key(name), said = wordsOf(name); if (SAME[k] && BY_ID[SAME[k]] && !fits(said, SAME[k])) return { ex: null, sure: true };
  if (SAME[k] && BY_ID[SAME[k]]) return { ex: SAME[k], sure: true };
  const exact = EXERCISES.find((x) => key(x.name) === k); if (exact) return { ex: exact.id, sure: true };
  const w = wordsOf(name); let best: { id: string; s: number } | null = null;
  const all: [string, string[]][] = [...EXERCISES.filter((x) => !x.homeOnly).map((x) => [x.id, wordsOf(x.name)] as [string, string[]]), ...Object.entries(SAME).map(([q, id]) => [id, q.split(' ')] as [string, string[]])];
  for (const [id, q] of all) {
    const hit = w.filter((c) => q.includes(c)), core = hit.filter((c) => !GEARS.includes(c)).length; if (!core) continue;
    const s = (core * 2 + hit.length - core) / (Math.max(w.filter((c) => !GEARS.includes(c)).length, q.filter((c) => !GEARS.includes(c)).length) * 2 + Math.max(w.length, q.length) - Math.max(core, 0)) - (w.some((c) => GEARS.includes(c) && !q.includes(c)) && q.some((c) => GEARS.includes(c) && !w.includes(c)) ? 0.25 : 0);
    if (BY_ID[id] && fits(w, id) && (!best || s > best.s)) best = { id, s };
  }
  return best && best.s >= 0.55 && BY_ID[best.id] ? { ex: best.id, sure: false } : { ex: null, sure: false };
}
export function matches(rows: Pick<Row, 'ex'>[]): Match[] { const n = new Map<string, number>(); rows.forEach((r) => n.set(r.ex, (n.get(r.ex) ?? 0) + 1)); return [...n].map(([name, c]) => ({ name, n: c, ...matchOf(name) })).sort((a, b) => Number(a.sure) - Number(b.sure) || b.n - a.n); }
const GUESS: [RegExp, Pattern, Muscle[], Muscle[]][] = [
  [/calf|calves/, 'calves', ['calves'], []], [/leg ext|quad/, 'quads', ['quadriceps'], []], [/leg curl|hamstring|nordic/, 'hams', ['hamstring'], []], [/glute|kickback|abduct|hip thrust/, 'glutes', ['gluteal'], ['hamstring']], [/squat|leg press|lunge|step/, 'squat', ['quadriceps', 'gluteal'], ['hamstring']], [/dead ?lift|good ?morning|swing|hinge|clean|snatch/, 'hinge', ['hamstring', 'gluteal', 'lower-back'], ['trapezius']],
  [/curl|bicep/, 'biceps', ['biceps'], ['forearm']], [/tricep|skull|push ?down|dip/, 'triceps', ['triceps'], ['chest']], [/rear delt|face pull|reverse fly|shrug/, 'rear delts', ['deltoids', 'trapezius'], []], [/lateral|side raise|upright|front raise/, 'side delts', ['deltoids'], []], [/fly|flye|crossover|pec/, 'fly', ['chest'], ['deltoids']],
  [/pull ?down|pull ?up|chin|pullover/, 'pulldown', ['upper-back'], ['biceps']], [/row/, 'row', ['upper-back'], ['biceps']], [/shoulder|overhead|military|arnold/, 'overhead', ['deltoids'], ['triceps']], [/incline/, 'incline', ['chest', 'deltoids'], ['triceps']], [/press|push|bench/, 'press', ['chest'], ['triceps', 'deltoids']], [/abs?\b|crunch|sit ?up|plank|core|leg raise|knee raise|twist|rollout/, 'core', ['abs'], ['obliques']],
];
/** An exercise Topset does not have, made from its name so nothing is lost. */
export function madeUp(name: string, id: string, rows: Row[]): Exercise {
  const n = name.toLowerCase(), g = GUESS.find(([q]) => q.test(n)), weighed = rows.some((r) => r.w > 0), gear: Gear = /dumbbell|\bdb\b/.test(n) ? 'dumbbell' : /barbell|\bbb\b|bar\b/.test(n) ? 'barbell' : /smith/.test(n) ? 'smith' : /cable|rope/.test(n) ? 'cable' : /band/.test(n) ? 'band' : weighed ? 'machine' : 'bodyweight';
  const big = !!g && ['squat', 'hinge', 'press', 'incline', 'overhead', 'row', 'pulldown'].includes(g[1]);
  return { id, name: name.trim().slice(0, 40), gear, pattern: g?.[1] ?? 'core', main: g?.[2] ?? ['abs'], also: g?.[3] ?? [], size: big ? 'big' : 'small', kind: weighed ? 'weight' : rows.every((r) => r.time) && rows.length ? 'time' : 'reps', step: weighed ? 5 : 1, start: weighed ? 20 : 10, home: gear === 'dumbbell' || gear === 'bodyweight', cues: [] };
}

// ---------- Into Topset
export const toLb = (kg: number) => (units().lift === 'kg' ? Math.round(kg * PER * 1e4) / 1e4 : tidy(kg * PER));
/** Pounds that came from kilos have long tails. A quarter pound or better is left alone. */
const neat = (w: number) => { if (Math.abs(w * 4 - Math.round(w * 4)) < 0.001) return w; const k = Math.round((w / PER) * 2) / 2; return units().lift === 'kg' ? (Math.abs(w / PER - k) < 0.03 ? Math.round(k * PER * 1e4) / 1e4 : Math.round(w * 100) / 100) : tidy(w); };
const tidy = (lb: number) => { const near = Math.round(lb / 2.5) * 2.5; return Math.abs(lb - near) <= 0.7 ? near : Math.round(lb * 10) / 10; };
const HUE: Color[] = ['blue', 'red', 'green', 'yellow', 'pink', 'black'];
export const hue = (name: string): Color => (/push|chest/i.test(name) ? 'red' : /pull|back/i.test(name) ? 'green' : /leg|lower/i.test(name) ? 'yellow' : /upper|full/i.test(name) ? 'blue' : /arm|shoulder/i.test(name) ? 'pink' : HUE[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 6]);
/** Emoji and dates out, so the same workout has the same name every time. */
export const cleanTitle = (s: string) => s.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40);
const VAGUE = /^(|(early |late )?(morning|afternoon|midday|noon|evening|night|day|lunch(time)?)?\s*(workout|session|gym|training)?)$/i;
/** Something the lifter can check at a glance: their best set of a lift they know, in both units. */
export function bestOf(found: Found, unit: 'lb' | 'kg'): { name: string; lb: number; kg: number } | null {
  const big = [/bench/i, /squat/i, /dead ?lift/i, /press/i, /pull ?down|row/i], top = (rows: Row[]) => rows.reduce<Row | null>((a, q) => (q.w > 0 && (!a || q.w > a.w) ? q : a), null);
  let best: Row | null = null; for (const b of big) { best = top(found.rows.filter((q) => b.test(q.ex))); if (best) break; } best ??= top(found.rows); if (!best) return null;
  const u = best.unit ?? unit; return { name: best.ex, lb: Math.round(u === 'kg' ? best.w * PER : best.w), kg: Math.round(u === 'kg' ? best.w : best.w / PER) };
}
export interface Made { sessions: Session[]; custom: Exercise[]; /** Already in the app, so left out. */ twice: number }
/** Turns rows into workouts. `pick` says which exercise each name is. */
export function build(found: Found, unit: 'lb' | 'kg', pick: Record<string, string | null>, have: Session[], now = Date.now()): Made {
  const custom: Exercise[] = [], ids = new Map<string, string>(), stamp = now.toString(36);
  for (const name of new Set(found.rows.map((r) => r.ex))) { const id = pick[name]; if (id) ids.set(name, id); else { const x = madeUp(name, `my-${stamp}${custom.length}`, found.rows.filter((r) => r.ex === name)); custom.push(x); ids.set(name, x.id); } }
  const kinds = new Map(custom.map((x) => [x.id, x.kind])), groups = new Map<string, Row[]>();
  for (const r of found.rows) { const k = `${r.t}|${r.title}`, l = groups.get(k); if (l) l.push(r); else groups.set(k, [r]); }
  const sessions: Session[] = []; let twice = 0;
  for (const [k, rows] of [...groups].sort((a, b) => a[1][0].t - b[1][0].t)) {
    const items: Item[] = [];
    for (const r of rows) { const ex = ids.get(r.ex)!, w = (r.unit ?? unit) === 'kg' ? toLb(r.w) : neat(r.w), kind = kinds.get(ex) ?? BY_ID[ex]?.kind, q: SetLog = { w: kind === 'weight' ? w : r.w > 0 && kind === 'reps' ? w : 0, r: r.r, left: r.left }; if (kind === 'weight' && !(w > 0)) q.w = 0; const it = items.find((i) => i.ex === ex); if (it) it.sets.push(q); else items.push({ ex, target: 0, sets: [q] }); }
    items.forEach((i) => { i.target = i.sets.length; });
    const start = rows[0].t, n = items.reduce((a, i) => a + i.sets.length, 0), last = rows[0].end, end = last && last > start && last - start < 6 * 3600000 && last - start > n * 20000 ? last : start + Math.min(120, 10 + n * 3) * 60000, names = new Set(items.map((i) => i.ex));
    // The same day with mostly the same exercises is the same workout.
    const day = new Date(start).toDateString(); if (have.some((s) => new Date(s.start).toDateString() === day && s.items.filter((i) => names.has(i.ex)).length >= Math.min(names.size, s.items.length) * 0.5)) { twice++; continue; }
    const title = cleanTitle(rows[0].title), name = VAGUE.test(title) ? nameFor(items, custom) : title;
    sessions.push({ id: `in${start.toString(36)}${sessions.length}`, day: `in:${name.toLowerCase()}`.slice(0, 80), name, from: found.app === 'a file' ? 'your file' : found.app, unit: rows[0].unit ?? unit, color: hue(name), place: 'gym', start, end, items }); void k;
  }
  return { sessions, custom, twice };
}
const PART: Partial<Record<Pattern, 'Push' | 'Pull' | 'Legs'>> = { press: 'Push', incline: 'Push', overhead: 'Push', fly: 'Push', triceps: 'Push', 'side delts': 'Push', row: 'Pull', pulldown: 'Pull', biceps: 'Pull', 'rear delts': 'Pull', squat: 'Legs', hinge: 'Legs', quads: 'Legs', hams: 'Legs', glutes: 'Legs', calves: 'Legs' };
/** A name for a workout that never had one. */
export function nameFor(items: Pick<Item, 'ex' | 'sets'>[], custom: Exercise[] = []): string {
  const n = { Push: 0, Pull: 0, Legs: 0 }; items.forEach((i) => { const p = PART[(custom.find((x) => x.id === i.ex) ?? BY_ID[i.ex])?.pattern]; if (p) n[p] += i.sets.length; });
  const all = n.Push + n.Pull + n.Legs; if (!all) return 'Workout'; const [a, b] = (Object.entries(n) as [string, number][]).sort((x, y) => y[1] - x[1]);
  return a[1] / all >= 0.7 ? a[0] : n.Legs / all < 0.15 ? 'Upper' : b[1] / all > 0.2 ? 'Full body' : a[0];
}

// ---------- The split hiding in a history
export interface Habit { name: string; workouts: { name: string; color: Color; slots: Slot[] }[]; days: (number | null)[]; /** Which imported titles belong to which workout. */ titles: string[] }
/** Looks at the last weeks for workouts that keep coming back, and on which days. */
export function habitOf(sessions: Session[]): Habit | null {
  const all = [...sessions].sort((a, b) => a.start - b.start), last = all[all.length - 1]; if (!last) return null;
  const here = all.filter((s) => s.start > last.start - 70 * 86400000), by = new Map<string, Session[]>(); here.forEach((s) => { const k = (s.name ?? '').toLowerCase(); by.set(k, [...(by.get(k) ?? []), s]); });
  const often = [...by.values()].filter((l) => l.length >= 2).sort((a, b) => b.length - a.length).slice(0, 7); if (!often.length) return null;
  const weeks = Math.max(1, Math.min(10, (last.start - here[0].start) / (7 * 86400000))), days: (number | null)[] = Array(7).fill(null), votes: { d: number; i: number; n: number }[] = [];
  often.forEach((l, i) => { const n = Array(7).fill(0) as number[]; l.forEach((s) => n[(new Date(s.start).getDay() + 6) % 7]++); n.forEach((c, d) => { if (c) votes.push({ d, i, n: c }); }); });
  const want = often.map((l) => Math.max(1, Math.round(l.length / weeks))), used = often.map(() => 0);
  votes.sort((a, b) => b.n - a.n).forEach((v) => { if (days[v.d] === null && used[v.i] < want[v.i]) { days[v.d] = v.i; used[v.i]++; } });
  // Anything that lost its day goes on the first free one, so every workout is in the week.
  often.forEach((_, i) => { if (!used[i]) { const d = [0, 2, 4, 1, 3, 5, 6].find((q) => days[q] === null); if (d !== undefined) days[d] = i; } });
  const workouts = often.map((l) => { const s = l[l.length - 1]; return { name: s.name ?? 'Workout', color: s.color ?? 'blue' as Color, slots: s.items.slice(0, 14).map((i) => ({ ex: i.ex, sets: Math.max(1, Math.min(8, i.sets.length)) })) }; });
  // Two workouts next to each other should not share a colour.
  const seen = new Set<Color>(); workouts.forEach((w) => { if (seen.has(w.color)) w.color = HUE.find((c) => !seen.has(c)) ?? w.color; seen.add(w.color); });
  // In the order of the week, so Push, Pull, Legs reads as Push, Pull, Legs.
  const order = workouts.map((_, i) => i).sort((a, b) => (days.indexOf(a) < 0 ? 9 : days.indexOf(a)) - (days.indexOf(b) < 0 ? 9 : days.indexOf(b)));
  return { name: often.length === 1 ? workouts[0].name.slice(0, 24) : 'My old split', workouts: order.map((i) => workouts[i]), days: days.map((d) => (d === null ? null : order.indexOf(d))), titles: order.map((i) => (often[i][0].name ?? '').toLowerCase()) };
}
/** A split typed in a file: one line per exercise, with the day or workout it belongs to. */
export function planToHabit(plan: Found['plan'], pick: Record<string, string | null>, custom: Exercise[]): Habit {
  const days = [...new Set(plan.map((q) => q.day))].slice(0, 7), WEEK = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'], at = (d: string) => WEEK.indexOf(d.trim().toLowerCase().slice(0, 3)), idOf = (n: string) => pick[n] ?? custom.find((x) => x.name === n.trim().slice(0, 40))?.id;
  const workouts = days.map((d) => { const slots = plan.filter((q) => q.day === d).flatMap((q) => { const ex = idOf(q.ex); return ex ? [{ ex, sets: q.sets }] : []; }), rest = d.replace(/^(mon|tues?|wed(nes)?|thu(rs)?|fri|sat(ur)?|sun)(day)?\b[\s:,-]*/i, '').trim(), name = rest || (at(d) >= 0 ? nameFor(slots.map((q) => ({ ex: q.ex, sets: Array(q.sets).fill(null) as SetLog[] })), custom) : d); return { name: name.slice(0, 40), color: hue(name), slots }; });
  const out: (number | null)[] = Array(7).fill(null); days.forEach((d, i) => { if (at(d) >= 0 && out[at(d)] === null) out[at(d)] = i; });
  const loose = days.map((_, i) => i).filter((i) => !out.includes(i)), spots = [0, 1, 3, 4, 5, 2, 6]; loose.forEach((i) => { const d = (days.length <= 3 ? [0, 2, 4, 1, 3, 5, 6] : spots).find((q) => out[q] === null); if (d !== undefined) out[d] = i; });
  return { name: 'My split', workouts, days: out, titles: [] };
}
export const customFor = (plan: Found['plan'], pick: Record<string, string | null>, now = Date.now()): Exercise[] => [...new Set(plan.map((q) => q.ex))].filter((n) => !pick[n]).map((n, i) => ({ ...madeUp(n, `my-${now.toString(36)}p${i}`, []), kind: /plank|hold|sit$/i.test(n) ? 'time' as const : /push.?up|crunch|sit.?up|raise\b.*leg|leg raise|bodyweight/i.test(n) ? 'reps' as const : 'weight' as const, step: 5, start: 20 }));
export type { Split };

export const ASK_LOG = 'Turn my workout notes or screenshots below into a CSV with exactly these columns: date, workout, exercise, weight, reps. Use one row per set. Write dates as YYYY-MM-DD and weights as plain numbers. For workout, use the name I gave it, like Push or Leg day. If something is missing, leave it blank and do not guess. Reply with only the CSV. My notes:';
export const ASK_SPLIT = 'Turn my workout split below into a CSV with exactly these columns: day, exercise, sets. Use one row per exercise. For day, write the weekday and the name of the workout, like "Monday Push". Use normal exercise names. If I did not say how many sets, write 3. Reply with only the CSV. My split:';
