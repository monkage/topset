// A half year of workouts as an Excel file, laid out like an export someone had trouble with: words in a shared list, dates as numbers, pounds with long tails, empty coloured lines underneath.
import { strToU8, zipSync } from 'fflate';
import { writeFileSync } from 'node:fs';
const EX: [string, number, number, number][] = [['Push Ups', 0, 35, 0], ['Incline Dumbbell Bench Press', 52.9109, 10, 0], ['Bench Press', 88.1849, 10, 0], ['Tricep Pushdown', 110.231, 12, 0], ['Seated Cable Row', 119.05, 12, 0], ['Cable Lateral Raise', 19.8416, 12, 0], ['Face Pull', 99.208, 20, 0], ['Hammer Curl', 35.274, 10, 0], ['Machine High Row', 149.914, 15, 0], ['Treadmill', 0, 0, 1210]];
const words = new Map<string, number>(), str = (s: string) => { if (!words.has(s)) words.set(s, words.size); return words.get(s)!; }, rows: string[] = []; let n = 0;
const line = (cells: (string | number | null)[]) => { n++; rows.push(`<row r="${n}" spans="1:26">${Array.from({ length: 26 }, (_, i) => { const at = String.fromCharCode(65 + i) + n, v = cells[i]; return v === null || v === undefined ? `<c r="${at}" s="2"/>` : typeof v === 'number' ? `<c r="${at}"><v>${v}</v></c>` : `<c r="${at}" t="s"><v>${str(v)}</v></c>`; }).join('')}</row>`); };
line(['Date', 'Duration', 'Workout Name', 'Exercise Name', 'Set Order', 'Weight', 'Reps', 'Distance', 'Seconds', 'RPE', 'Notes']);
const today = Math.floor(Date.now() / 86400000) + 25569;
for (let d = 160; d > 0; d--) if (d % 8) for (const [name, w, r, sec] of EX) for (let s = 0; s < (sec ? 1 : 3); s++) line([today - d + 0.755, d % 5 ? '02 hours 22 minutes 27 seconds' : '46 hours 33 minutes 51 seconds', null, name, s, w, r, sec ? 2.9451 : 0, sec, null, name === 'Face Pull' ? 'Dropping to knee & back' : null]);
for (let i = 0; i < 1000; i++) line([]);
writeFileSync(process.argv[2], zipSync({ 'xl/sharedStrings.xml': strToU8(`<sst>${[...words.keys()].map((w) => `<si><t>${w.replace(/&/g, '&amp;')}</t></si>`).join('')}</sst>`), 'xl/worksheets/sheet1.xml': strToU8(`<worksheet><sheetData>${rows.join('')}</sheetData></worksheet>`) }));
console.log(n, 'lines');
