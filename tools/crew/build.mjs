// Turns moves.css into src/crew/moves.ts, so the app can play the same moves without a browser.
import fs from 'node:fs';
const css = fs.readFileSync('tools/crew/moves.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''), KEYS = {}, rules = [];
for (const m of css.matchAll(/@keyframes (\w+)\{((?:[^{}]*\{[^{}]*\})*)\}/g)) {
  const at = {};
  for (const f of m[2].matchAll(/([^{}]+)\{([^{}]*)\}/g)) for (const k of f[1].split(',')) {
    const p = k.trim() === 'from' ? 0 : k.trim() === 'to' ? 100 : parseFloat(k), s = (at[p] ??= {});
    for (const d of f[2].split(';')) { const [a, ...r] = d.split(':'), v = r.join(':').trim(); if (!v) continue; if (a.trim() === 'opacity') s.o = +v; else if (a.trim() === 'animation-timing-function') s.e = ease(v); else if (a.trim() === 'transform') { const t = [0, 0, 0, 1, 1]; for (const q of v.matchAll(/(\w+)\(([^)]*)\)/g)) { const n = q[2].split(',').map(parseFloat); if (q[1] === 'translate') { t[0] += n[0]; t[1] += n[1] ?? 0; } else if (q[1] === 'translateX') t[0] += n[0]; else if (q[1] === 'translateY') t[1] += n[0]; else if (q[1] === 'rotate') t[2] += n[0]; else if (q[1] === 'scale') { t[3] *= n[0]; t[4] *= n[1] ?? n[0]; } else if (q[1] === 'scaleX') t[3] *= n[0]; else if (q[1] === 'scaleY') t[4] *= n[0]; else throw new Error(q[1]); } s.t = t; } else throw new Error(a); }
  }
  // The first and last stops always say everything.
  for (const e of [0, 100]) { at[e] ??= {}; at[e].t ??= [0, 0, 0, 1, 1]; if (Object.values(at).some((q) => q.o !== undefined)) at[e].o ??= 1; }
  KEYS[m[1]] = Object.keys(at).map(Number).sort((a, b) => a - b).map((p) => [p, at[p].t ?? null, at[p].o ?? null, at[p].e ?? null]);
}
function ease(v) { const n = /cubic-bezier\(([^)]*)\)/.exec(v); return n ? n[1].split(',').map(Number) : v === 'linear' ? [0, 0, 1, 1] : v === 'ease-in-out' ? [0.42, 0, 0.58, 1] : v === 'ease-out' ? [0, 0, 0.58, 1] : v === 'ease-in' ? [0.42, 0, 1, 1] : [0.25, 0.1, 0.25, 1]; }
const parse = (v) => { const r = {}, e = /cubic-bezier\([^)]*\)|ease-in-out|ease-out|ease-in|linear/.exec(v); if (e) r.e = ease(e[0]); const w = v.replace(/cubic-bezier\([^)]*\)|ease-in-out|ease-out|ease-in|linear/, ' ').trim().split(/\s+/); let first = true; for (const q of w) { if (/^-?[\d.]+m?s$/.test(q)) { const ms = q.endsWith('ms') ? parseFloat(q) : parseFloat(q) * 1000; if (first) { r.d = Math.round(ms); first = false; } else r.w = Math.round(ms); } else if (q === 'alternate') r.a = 1; else if (q !== 'infinite' && q !== 'backwards') r.k = q; } return r; };
for (const m of css.replace(/@keyframes \w+\{(?:[^{}]*\{[^{}]*\})*\}/g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) for (const s of m[1].split(',')) {
  const q = /^(?:\.m-(\w+-\w+) )?\.k-(\w+)(?:\.(\w))?$/.exec(s.trim()); if (!q) throw new Error('selector ' + s);
  let v = {}; for (const d of m[2].split(';')) { const [a, ...r] = d.split(':'), x = r.join(':').trim(); if (a === 'animation') v = x === 'none' ? { k: '' } : { d: 0, w: 0, a: 0, e: [0.25, 0.1, 0.25, 1], ...parse(x) }; else if (a === 'animation-name') v.k = x; else if (a === 'animation-duration') v.d = Math.round(parseFloat(x) * 1000); else if (a === 'animation-delay') v.w = Math.round(parseFloat(x) * 1000); else if (a) throw new Error(a); }
  rules.push({ mood: q[1], part: q[2], v: q[3], set: v, rank: (q[1] ? 2 : 0) + (q[3] ? 1 : 0) });
}
const moods = [...css.matchAll(/\.m-(\w+-\w+)/g)].map((q) => q[1]), PLAY = {};
for (const mood of ['*', ...new Set(moods)]) { const parts = {}; for (const part of new Set(rules.map((r) => r.part))) for (const v of [undefined, 'b', 'c']) { let s = {}, own = v === undefined; for (const r of rules.filter((q) => q.part === part && (!q.mood || q.mood === mood) && (!q.v || q.v === v)).sort((a, b) => a.rank - b.rank)) { s = { ...s, ...r.set }; if (r.v === v) own = true; } if (mood !== '*' && !rules.some((r) => r.part === part && r.mood === mood)) continue; if (own && s.k) { if (!KEYS[s.k]) throw new Error('no moves called ' + s.k); parts[v ? `${part} ${v}` : part] = [s.k, s.d, s.w ?? 0, s.a ?? 0, s.e]; } } PLAY[mood] = parts; }
const used = new Set(Object.values(PLAY).flatMap((q) => Object.values(q).map((r) => r[0])));
const num = (v) => JSON.stringify(v, (k, q) => (typeof q === 'number' ? Math.round(q * 1000) / 1000 : q));
fs.writeFileSync('src/crew/moves.ts', `// Made by tools/crew/build.mjs from tools/crew/moves.css. Do not edit by hand.
export type Ease = [number, number, number, number];
/** One stop: percent, [x, y, turn, width, height], see-through, how it speeds up to the next stop. */
export type Stop = [number, number[] | null, number | null, Ease | null];
/** Which keys, how long, delay, back and forth, and the usual easing. */
export type Play = [string, number, number, number, Ease];
export const KEYS: Record<string, Stop[]> = {
${Object.entries(KEYS).filter(([k]) => used.has(k)).map(([k, v]) => `  ${k}: ${num(v)},`).join('\n')}
};
export const PLAY: Record<string, Record<string, Play>> = {
${Object.entries(PLAY).map(([k, v]) => `  '${k}': ${num(v)},`).join('\n')}
};
`); console.log(Object.keys(PLAY).length, 'moods,', used.size, 'moves');
