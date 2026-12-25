import { writeFileSync } from 'node:fs';
import { pack, wrap } from '../../src/backup';
import type { Session } from '../../src/engine';
import { exampleHistory } from '../../src/seed';
import { DEFAULTS } from '../../src/store';
// Next to the example history, an older import that was in pounds and got read as kilos, the way 1.17 saved it. The app has to notice.
const base = { ...DEFAULTS, ...exampleHistory() }, D = 86400000, t0 = base.sessions[0].start - 200 * D, old = (kg: number) => Math.round(kg * 2.20462 * 2) / 2;
const LIFTS: [string, number, number][][] = [[['bb-bench', 132.5, 4], ['cable-row', 110, 12]], [['back-squat', 176.5, 8], ['pulldown', 130, 10]]];
const wrong = Array.from({ length: 24 }, (_, k): Session => ({ id: `wrong${k}`, day: 'in:old', from: 'your file', place: 'gym', start: t0 + k * 3 * D, end: t0 + k * 3 * D + 3600000, items: LIFTS[k % 2].map(([ex, w, r]) => ({ ex, target: 1, sets: [{ w: old(w), r, left: 1 }] })) }));
const { units: _u, unitAsked: _a, ...older } = JSON.parse(pack({ ...base, sessions: [...wrong, ...base.sessions] })) as Record<string, unknown>;
writeFileSync(process.argv[2], wrap(JSON.stringify(older)));
