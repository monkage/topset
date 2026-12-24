// Draws the rank badges and saves them as picture layers, so the phone only has to move them. Run: npx tsx tools/badges.ts && python3 tools/badges.py
import { mkdirSync, writeFileSync } from 'node:fs';
import { badge } from '../src/rank/art';
mkdirSync('/tmp/badges', { recursive: true });
const jobs: { name: string; size: number; svg: string }[] = [];
const box = (inner: string, size: number, k = 150) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${-k} ${-k} ${2 * k} ${2 * k}">${inner}</svg>`;
const has = { rays: [] as number[], orbit: [] as number[] };
for (let i = 0; i < 40; i++) {
  const b = badge(Math.floor(i / 5), (i % 5) + 1);
  jobs.push({ name: `body${i}`, size: 560, svg: box(b.body, 560) }, { name: `flat${i}`, size: 220, svg: box(b.wings + b.body, 220, 134) });
  if (b.wings) jobs.push({ name: `wings${i}`, size: 560, svg: box(b.wings, 560) });
  if (b.rays) { has.rays.push(i); jobs.push({ name: `rays${i}`, size: 300, svg: box(b.rays, 300) }); }
  if (b.orbit) { has.orbit.push(i); jobs.push({ name: `orbit${i}`, size: 560, svg: box(b.orbit, 560) }); }
}
writeFileSync('/tmp/badges/jobs.json', JSON.stringify(jobs));
const row = (k: string, l: number[]) => `  ${k}: { ${l.map((i) => `${i}: require('../../assets/rank/${k}${i}.webp')`).join(', ')} },`, all = Array.from({ length: 40 }, (_, i) => i);
writeFileSync('src/rank/pictures.ts', `// Made by tools/badges.ts. Do not edit by hand.\n/* eslint-disable @typescript-eslint/no-require-imports */\nexport const PIC: Record<'flat' | 'body' | 'wings' | 'rays' | 'orbit', Record<number, number>> = {\n${row('flat', all)}\n${row('body', all)}\n${row('wings', all.filter((i) => jobs.some((j) => j.name === `wings${i}`)))}\n${row('rays', has.rays)}\n${row('orbit', has.orbit)}\n};\n`);
