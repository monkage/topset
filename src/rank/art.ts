// Draws the 40 rank badges as vector art. Every tier has its own shape and metal, and every level bolts something on.
// Light always comes from the top left, so flat shapes read as cut metal.
export interface Metal { hi: string; mid: string; lo: string; deep: string }
export interface Look { metal: Metal; gem: Metal; glow: string }
export const LOOKS: Look[] = [
  { metal: { hi: '#C3C9D3', mid: '#838A97', lo: '#4C525E', deep: '#262A32' }, gem: { hi: '#A9B2C2', mid: '#5E6778', lo: '#363D4A', deep: '#1B1F27' }, glow: '#8F98A8' },
  { metal: { hi: '#FFCBA0', mid: '#C9783E', lo: '#81441D', deep: '#3F1E0A' }, gem: { hi: '#FFB27A', mid: '#E0561F', lo: '#8E2A08', deep: '#4A1303' }, glow: '#E07B3A' },
  { metal: { hi: '#FFFFFF', mid: '#C3CCDA', lo: '#7A869A', deep: '#343D4E' }, gem: { hi: '#BFE0FF', mid: '#3E8BFF', lo: '#1246B0', deep: '#07235E' }, glow: '#A9C6FF' },
  { metal: { hi: '#FFF6C2', mid: '#FFC61A', lo: '#B87800', deep: '#573600' }, gem: { hi: '#FF9C8C', mid: '#E8202E', lo: '#8C0716', deep: '#46020A' }, glow: '#FFC61A' },
  { metal: { hi: '#F3FFFF', mid: '#8FE6E4', lo: '#2F929C', deep: '#0C3F49' }, gem: { hi: '#D6FFF3', mid: '#12D6A8', lo: '#04765F', deep: '#023B32' }, glow: '#5FF0E6' },
  { metal: { hi: '#B9CBFF', mid: '#3F66FF', lo: '#1428A8', deep: '#070E4C' }, gem: { hi: '#E2FBFF', mid: '#19C8FF', lo: '#046AA8', deep: '#02324F' }, glow: '#3FA2FF' },
  { metal: { hi: '#F1C9FF', mid: '#A93BF5', lo: '#5B0F98', deep: '#28033F' }, gem: { hi: '#FFF3B0', mid: '#FFC61A', lo: '#B06F00', deep: '#533200' }, glow: '#C767FF' },
  { metal: { hi: '#FFF1B8', mid: '#FF7A1F', lo: '#C5102B', deep: '#360212' }, gem: { hi: '#FFFFFF', mid: '#FFE46B', lo: '#FF6A00', deep: '#8A1500' }, glow: '#FF5A2A' },
];
type P = [number, number];
const f = (n: number) => Math.round(n * 10) / 10;
const pts = (l: P[]) => l.map(([x, y]) => `${f(x)},${f(y)}`).join(' ');
const poly = (l: P[], fill: string, more = '') => `<polygon points="${pts(l)}" fill="${fill}" ${more}/>`;
const polar = (r: number, deg: number): P => [Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r];
const ring = (n: number, r: (i: number) => number, from = -90): P[] => Array.from({ length: n }, (_, i) => polar(r(i), from + (i * 360) / n));

/** The outline of each tier, about 60 across the middle. */
const SHAPE: P[][] = [
  ring(12, () => 60, -75),
  ring(6, () => 66),
  [[0, -64], [30, -54], [56, -56], [58, -4], [46, 32], [24, 54], [0, 70], [-24, 54], [-46, 32], [-58, -4], [-56, -56], [-30, -54]],
  ring(8, () => 66, -67.5),
  [[0, -78], [44, -40], [62, 2], [38, 44], [0, 82], [-38, 44], [-62, 2], [-44, -40]],
  [[0, -58], [22, -72], [64, -54], [54, -14], [62, 14], [34, 44], [0, 84], [-34, 44], [-62, 14], [-54, -14], [-64, -54], [-22, -72]],
  [[0, -50], [26, -66], [60, -46], [66, 4], [46, 44], [20, 58], [0, 84], [-20, 58], [-46, 44], [-66, 4], [-60, -46], [-26, -66]],
  [[0, -84], [20, -54], [58, -62], [52, -24], [80, 4], [48, 26], [44, 62], [18, 56], [0, 92], [-18, 56], [-44, 62], [-48, 26], [-80, 4], [-52, -24], [-58, -62], [-20, -54]],
];
const mix = (a: string, b: string, k: number) => { const h = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16); return `#${[0, 1, 2].map((i) => Math.round(h(a, i) + (h(b, i) - h(a, i)) * k).toString(16).padStart(2, '0')).join('')}`; };
/** Shade for a face, from where it points. */
const lit = (m: Metal, nx: number, ny: number) => { const k = (-nx * 0.55 - ny * 0.83 + 1) / 2; return k > 0.5 ? mix(m.mid, m.hi, (k - 0.5) * 2) : mix(m.lo, m.mid, k * 2); };
/** A sloped frame between an outline and a smaller copy of itself. */
function bevel(out: P[], k: number, m: Metal, push = 1): string {
  return out.map((a, i) => { const b = out[(i + 1) % out.length], nx = b[1] - a[1], ny = a[0] - b[0], n = Math.hypot(nx, ny) || 1; return poly([a, b, [b[0] * k, b[1] * k], [a[0] * k, a[1] * k]], lit(m, (nx / n) * push, (ny / n) * push), `stroke="${m.deep}" stroke-width="0.6"`); }).join('');
}
/** A long blade in two facets. */
function blade(deg: number, r0: number, len: number, w: number, m: Metal, edge = m.deep): string {
  const at = (r: number, off: number): P => { const [x, y] = polar(r, deg), [u, v] = polar(off, deg + 90); return [x + u, y + v]; };
  const tip = at(r0 + len, -w * 0.35), root = at(r0, 0), up: P[] = [root, at(r0 + len * 0.12, -w), at(r0 + len * 0.62, -w * 0.95), tip], dn: P[] = [root, at(r0 + len * 0.12, w), at(r0 + len * 0.5, w * 0.75), tip];
  return poly([...up, ...dn.slice(1, 3).reverse()], edge, `stroke="${edge}" stroke-width="3" stroke-linejoin="round"`) + poly(up, lit(m, Math.cos(((deg - 90) * Math.PI) / 180), Math.sin(((deg - 90) * Math.PI) / 180))) + poly(dn, lit(m, Math.cos(((deg + 90) * Math.PI) / 180), Math.sin(((deg + 90) * Math.PI) / 180)));
}
const pair = (deg: number, r0: number, len: number, w: number, m: Metal) => blade(deg, r0, len, w, m) + blade(180 - deg, r0, len, w, m);
/** A loaded bar at an angle, sitting behind the badge. */
function barbell(deg: number, m: Metal, plate: Metal, big: number): string {
  const end = (s: 1 | -1) => [[84, 13, 36], [97, 10, 27], ...(big > 1 ? [[107, 7, 18]] : [])].map(([x, w, h]) => `<rect x="${s > 0 ? x : -x - w}" y="${-h / 2}" width="${w}" height="${h}" rx="3" fill="${plate.mid}" stroke="${m.deep}" stroke-width="2.4"/><rect x="${(s > 0 ? x : -x - w) + 1.6}" y="${-h / 2 + 1.6}" width="${w - 3.2}" height="${h * 0.3}" rx="1.6" fill="${plate.hi}"/><rect x="${(s > 0 ? x : -x - w) + 1.6}" y="${h * 0.16}" width="${w - 3.2}" height="${h * 0.34 - 1.6}" rx="1.6" fill="${plate.lo}"/>`).join('');
  return `<g transform="rotate(${deg})"><rect x="-120" y="-4.500" width="240" height="9" rx="4" fill="${m.deep}"/><rect x="-118" y="-3" width="236" height="3" fill="${m.hi}"/><rect x="-118" y="0" width="236" height="3" fill="${m.lo}"/>${end(1)}${end(-1)}</g>`;
}
/** Roman numeral cut from metal. */
function numeral(level: number, m: Metal): string {
  const I = (x: number) => `<path d="M${x - 8} -19h16v6h-4v26h4v6h-16v-6h4v-26h-4z"/>`, V = (x: number) => `<path d="M${x - 17} -19h14v5h-3l7.500 20l7.500 -20h-3v-5h13v5h-3l-11.500 33h-7l-11.500 -33h-3z"/>`;
  const g = [I(0), I(-9) + I(9), I(-17.5) + I(0) + I(17.5), I(-17) + V(8), V(0)][level - 1];
  const k = level === 3 ? 0.92 : 1;
  return `<g transform="scale(${k})"><g fill="${m.deep}" transform="translate(0 2.600)" stroke="${m.deep}" stroke-width="3" stroke-linejoin="round">${g}</g><g fill="${m.hi}">${g}</g></g>`;
}
/** A cut stone. */
function stone(cx: number, cy: number, r: number, m: Metal, n = 6): string {
  const o = ring(n, () => r), i = o.map(([x, y]): P => [x * 0.5, y * 0.5]);
  return `<g transform="translate(${cx} ${cy})">${poly(o.map(([x, y]): P => [x * 1.18, y * 1.18]), m.deep)}${o.map((a, k) => { const b = o[(k + 1) % n], nx = a[0] + b[0], ny = a[1] + b[1], d = Math.hypot(nx, ny); return poly([a, b, i[(k + 1) % n], i[k]], lit(m, nx / d, ny / d)); }).join('')}${poly(i, mix(m.mid, m.hi, 0.55))}</g>`;
}
const crownTop = (y: number, m: Metal, g: Metal, tall: number) => { const l: P[] = [[-36, y], [-42, y - 26 * tall], [-21, y - 13 * tall], [0, y - 38 * tall], [21, y - 13 * tall], [42, y - 26 * tall], [36, y]]; return poly(l, m.mid, `stroke="${m.deep}" stroke-width="3" stroke-linejoin="round"`) + poly([l[0], l[1], l[2], [-21, y]], m.hi) + poly([[-21, y], l[2], l[3], [0, y]], mix(m.mid, m.hi, 0.4)) + poly([[21, y], l[4], l[5], l[6]], m.lo) + stone(-42, y - 26 * tall, 5, g) + stone(42, y - 26 * tall, 5, g) + stone(0, y - 38 * tall, 6.5, g); };
const flame = (deg: number, r: number, h: number, w: number, c: string) => { const [x, y] = polar(r, deg); return `<path transform="translate(${f(x)} ${f(y)}) rotate(${f(deg + 90)})" d="M${-w} 0C${-w * 1.2} ${-h * 0.4} ${-w * 0.2} ${-h * 0.5} ${w * 0.1} ${-h}C${w * 0.5} ${-h * 0.6} ${w * 1.3} ${-h * 0.4} ${w} 0z" fill="${c}"/>`; };

export interface Layers { /** Turns slowly behind everything. */ rays: string; /** Breathes. */ wings: string; body: string; /** Turns around the badge. */ orbit: string; /** The outline the shine is cut to. */ outline: string }
/** Tier 0 to 7, level 1 to 5. Drawn around 0,0 inside a box of about 150 each way. */
export function badge(tier: number, level: number): Layers {
  const { metal: m, gem: g, glow } = LOOKS[tier], out = SHAPE[tier], royal = tier === 6, legend = tier === 7;
  const trim: Metal = royal ? LOOKS[3].metal : legend ? LOOKS[3].metal : m, plate = tier >= 5 ? g : m;
  let rays = '', wings = '', orbit = '';

  // Light behind it: more beams the higher the tier, all of them at level five.
  const beams = legend ? 16 : tier < 2 ? 0 : level === 5 ? 16 : level >= 3 && tier >= 3 ? 8 : 0;
  for (let i = 0; i < beams; i++) { const a = (i * 360) / beams, long = i % 2 ? 118 : 146; rays += poly([[0, 0], polar(long, a - 5), polar(long, a + 5)], 'url(#ray)', `opacity="${i % 2 ? 0.6 : 0.95}"`); }

  if (rays) rays = `<defs><radialGradient id="ray" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="146"><stop offset=".3" stop-color="${glow}" stop-opacity=".85"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient></defs>${rays}`;

  // Wings: swept blades that grow in number with the level and in length with the tier.
  const n = [0, 0, 1, 1, 2, 2, 3, 3][tier] + (level >= 3 ? 1 : 0) + (level >= 5 ? 1 : 0) + (level >= 4 && tier >= 4 ? 1 : 0);
  for (let i = 0; i < n; i++) { const deg = (tier >= 5 ? -58 : -44) + i * (tier >= 5 ? 19 : 21), len = 56 + tier * 4 - i * 9 + (level - 1) * 3; wings += pair(deg, 44, Math.max(26, len), 9.5 - i * 0.7, legend || (i % 2 && tier >= 5) ? trim : m); }
  if (level >= 2 || legend) wings = barbell(-38, m, plate, level >= 4 ? 2 : 1) + (level >= 4 || tier >= 4 ? barbell(38, m, plate, level >= 4 ? 2 : 1) : '') + wings;
  if (legend) { let fire = ''; for (let i = 0; i < 9 + level * 2; i++) { const a = -168 + (i * 156) / (8 + level * 2); fire += flame(a, 56, 44 + (i % 3) * 15 + level * 5, 13, i % 2 ? '#C5102B' : '#FF7A1F'); } for (let i = 0; i < 9; i++) fire += flame(-150 + i * 15, 54, 32 + (i % 2) * 12 + level * 3, 8, '#FFD23F'); wings = fire + wings;
    // A sun of golden blades from level three, a second row in white gold at five.
    if (level >= 3) { let sun = ''; const n = level === 5 ? 28 : level === 4 ? 24 : 18; for (let i = 0; i < n; i++) sun += blade((i * 360) / n + 360 / n / 2, 62, (i % 2 ? 40 : 54) + level * 2, 5, level === 5 && i % 2 ? { hi: '#FFFFFF', mid: '#FFF1B8', lo: '#FFC61A', deep: '#8A1500' } : LOOKS[3].metal, '#5A0E10'); wings = sun + wings; }
  }

  // The badge itself: frame, inner frame, dark face, plate, stone and numeral.
  let body = poly(out.map(([x, y]): P => [x * 1.07, y * 1.07 + 2]), m.deep, `stroke="${m.deep}" stroke-width="4" stroke-linejoin="round"`) + bevel(out, 0.84, m);
  if (tier >= 2) body += bevel(out.map(([x, y]): P => [x * 0.84, y * 0.84]), 0.77, trim, -1);
  const inner = out.map(([x, y]): P => [x * (tier >= 2 ? 0.77 : 0.84), y * (tier >= 2 ? 0.77 : 0.84)]);
  body += poly(inner, g.deep) + poly(inner.filter((q) => q[0] <= 0.1), mix(g.deep, g.lo, 0.5));
  body += `<circle r="37" fill="${m.deep}"/><circle r="35" fill="${mix(m.mid, m.lo, 0.35)}"/><path d="M-24.700 -24.700A35 35 0 0124.700 -24.700" fill="none" stroke="${m.hi}" stroke-width="2.200"/><circle r="30.500" fill="none" stroke="${m.deep}" stroke-width="1.600" opacity=".7"/>`;
  body += stone(0, 0, 27, g, legend ? 10 : tier >= 4 ? 8 : 6) + numeral(level, tier === 0 ? m : { ...trim, hi: '#FFFFFF' });

  // Rivets, then points on top, then a crown.
  if (level >= 2 && tier < 2) body += inner.filter((_, i) => i % (tier ? 1 : 2) === 0).map(([x, y]) => `<circle cx="${f(x * 0.98)}" cy="${f(y * 0.98)}" r="3.600" fill="${m.deep}"/><circle cx="${f(x * 0.98) - 0.6}" cy="${f(y * 0.98) - 0.8}" r="2.500" fill="${m.hi}"/>`).join('');
  const topY = Math.min(...out.filter(([x]) => Math.abs(x) < 28).map((q) => q[1]));
  if (royal) body += crownTop(topY + 4, LOOKS[3].metal, LOOKS[3].gem, 0.8 + level * 0.09);
  else if (legend) body += crownTop(topY + 16, LOOKS[3].metal, level >= 4 ? LOOKS[4].gem : LOOKS[6].metal, 0.72 + level * 0.11);
  else if (level >= 4) body += [-1, 1].map((s) => poly([[s * 8, topY + 8], [s * 26, topY + 4], [s * 20, topY - 14 - tier * 1.5]], s < 0 ? trim.hi : trim.lo, `stroke="${m.deep}" stroke-width="2.4" stroke-linejoin="round"`)).join('') + poly([[-10, topY + 8], [0, topY - 24 - tier * 2.5], [10, topY + 8]], trim.mid, `stroke="${m.deep}" stroke-width="2.4" stroke-linejoin="round"`) + poly([[-10, topY + 8], [0, topY - 24 - tier * 2.5], [0, topY + 8]], trim.hi);
  if (level >= 5 && !royal && !legend) body += stone(0, topY + 6, 8, g);
  if (level >= 3 || legend) { const low = Math.max(...out.map((q) => q[1])); body += [-1, 1].map((s) => poly([[s * 6, low - 4], [s * 30, low - 20], [s * 16, low + 12 + tier]], s < 0 ? trim.mid : trim.lo, `stroke="${m.deep}" stroke-width="2.4" stroke-linejoin="round"`)).join('') + stone(0, low - 2, 7 + tier * 0.4, g, 4); }

  // Level five wears a ring of little plates. Legend always does.
  if (level === 5 || legend) { const k = legend ? 12 : 8, r = 112; orbit = `<circle r="${r}" fill="none" stroke="${trim.mid}" stroke-width="1.600" opacity=".55"/>` + Array.from({ length: k }, (_, i) => { const [x, y] = polar(r, (i * 360) / k); return i % 2 ? `<circle cx="${f(x)}" cy="${f(y)}" r="2.600" fill="${trim.hi}"/>` : `<circle cx="${f(x)}" cy="${f(y)}" r="7" fill="${m.deep}"/><circle cx="${f(x)}" cy="${f(y)}" r="5.600" fill="${g.mid}"/><circle cx="${f(x)}" cy="${f(y)}" r="2" fill="${g.deep}"/>`; }).join(''); }
  if (legend && level >= 4) orbit += `<circle r="124" fill="none" stroke="${LOOKS[3].metal.mid}" stroke-width="${level === 5 ? 5 : 2.5}" stroke-dasharray="${level === 5 ? '26 12.950' : '4 9'}" opacity=".85"/>`;
  return { rays, wings, body, orbit, outline: pts(out) };
}
