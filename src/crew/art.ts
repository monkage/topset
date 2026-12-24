// The three mascots, drawn in layers so each part can move by itself.
// Bumper is a bumper plate whose steel centre is his mouth. Atlas is an ant, who lifts far more than she should. Bell is a kettlebell and the coach.
import type { Color } from '../data/exercises';

export type Move = 'bob' | 'hop' | 'jump' | 'sway' | 'breathe' | 'sag' | 'wave' | 'swat' | 'blink' | 'lift' | 'flex' | 'shake' | 'drop' | 'puff' | 'float' | 'flicker' | 'sip' | 'tilt' | 'twitch' | 'lean' | 'swing' | 'fall' | 'pump' | 'jackL' | 'jackR';
export interface Part { /** Drawing, in the scene's own units. */ d?: string; move?: Move; /** The point it turns or grows around. */ at?: [number, number]; /** Where in the loop it starts, 0 to 1. */ off?: number; kids?: Part[] }
export interface Scene { box: [number, number, number, number]; parts: Part[] }

const K = '#101114', W = '#FFFFFF', S = '#D5D9E0', SD = '#8A8F98', SKY = '#5BB8FF';
const PAINT: Record<Color, [string, string]> = { blue: ['#0B49F5', '#0833B8'], yellow: ['#FFC400', '#CF9800'], red: ['#DB2A24', '#9C1712'], green: ['#0B8A49', '#075F32'], pink: ['#FF9CC2', '#E06A9B'], black: ['#4A4E57', '#2C2F35'] };
const [B, BD] = PAINT.blue, [Y, YD] = PAINT.yellow, [R, RD] = PAINT.red, [G, GD] = PAINT.green;
const line = (d: string, c: string, w = 9) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const drop = (x: number, y: number, k = 1) => `<path d="M${x} ${y - 9 * k}q${8 * k} ${10 * k} 0 ${16 * k}q${-8 * k} ${-6 * k} 0 ${-16 * k}z" fill="${SKY}" stroke="#1C7FC4" stroke-width="1.500"/>`;
const shadow = (x: number, y: number, r: number) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="5" fill="#000000" opacity=".16"/>`;
const zed = (x: number, y: number, k: number, c: string) => line(`M${x} ${y}h${12 * k}l${-12 * k} ${13 * k}h${12 * k}`, c, 4.5 * k);

// ---------- Bumper
export type BumperMood = 'hello' | 'happy' | 'calm' | 'think' | 'drink' | 'party' | 'strong' | 'stress' | 'rough' | 'grit' | 'sleep' | 'cool' | 'wow';
type Eyes = 'open' | 'up' | 'happy' | 'shut' | 'squeeze' | 'mean' | 'sad' | 'wide' | 'shades';
type Mouth = 'smile' | 'o' | 'big' | 'grit' | 'tiny' | 'grin' | 'frown' | 'snore' | 'side';
const eyesOf = (e: Eyes, c: string, lash: string): Part[] => {
  const each = (f: (x: number, s: -1 | 1) => string) => f(69, -1) + f(123, 1), blink = (d: string): Part[] => [{ d, move: 'blink', at: [96, 58] }];
  const white = (x: number, px = 0, py = 60, r = 7.5) => `<rect x="${x - 11}" y="40" width="22" height="34" rx="11" fill="${W}"/>${dot(x + px, py, r, K)}${dot(x + px + 2.5, py - 3, 2.2, W)}`;
  if (e === 'open') return blink(each((x, s) => white(x, -s * 2)));
  if (e === 'up') return blink(each((x) => white(x, 3, 51)));
  if (e === 'wide') return [{ d: each((x) => `${dot(x, 56, 17, W)}${dot(x, 57, 6.5, K)}${dot(x + 2.5, 54, 2.2, W)}`) }];
  if (e === 'happy') return [{ d: each((x) => line(`M${x - 12} 64q12 -20 24 0`, lash, 8)) }];
  if (e === 'shut') return [{ d: each((x) => line(`M${x - 11} 58q11 11 22 0`, lash, 7)) }];
  if (e === 'squeeze') return [{ d: each((x, s) => line(s < 0 ? `M${x - 10} 48l20 11l-20 11` : `M${x + 10} 48l-20 11l20 11`, lash, 8) + line(s < 0 ? `M${x - 17} 38l24 6` : `M${x + 17} 38l-24 6`, K, 7)) }];
  if (e === 'mean') return blink(each((x, s) => `<rect x="${x - 12}" y="40" width="24" height="32" rx="12" fill="${W}"/>${dot(x - s * 3, 60, 7.5, K)}<path d="M${x - 13} ${s < 0 ? 38 : 49}L${x + 13} ${s < 0 ? 49 : 38}V36h-26z" fill="${c}"/>${line(`M${x - 15} ${s < 0 ? 39 : 51}L${x + 15} ${s < 0 ? 51 : 39}`, K, 7)}`));
  if (e === 'sad') return blink(each((x, s) => white(x, 0, 64) + `<path d="M${x - 13} ${s < 0 ? 50 : 39}L${x + 13} ${s < 0 ? 39 : 50}V34h-26z" fill="${c}"/>${line(`M${x - 14} ${s < 0 ? 50 : 38}L${x + 14} ${s < 0 ? 38 : 50}`, K, 6)}`));
  return [{ d: `<path d="M44 44h104v5q-2 22 -23 22q-17 0 -21 -17h-16q-4 17 -21 17q-21 0 -23 -22z" fill="${K}"/><path d="M55 50l12 0l-9 13q-3 -6 -3 -13zM112 50l12 0l-9 13q-3 -6 -3 -13z" fill="${W}" opacity=".55"/>` }];
};
const MOUTHS: Record<Mouth, string> = {
  smile: `<path d="M78 98h36a18 18 0 01-36 0z" fill="${K}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/><path d="M86 112a11 9 0 0120 0a18 18 0 01-20 0z" fill="#FF6A5E"/>`,
  big: `<path d="M75 95h42a21 22 0 01-42 0z" fill="${K}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/><path d="M80 97h32v5h-32z" fill="${W}"/><path d="M84 112a13 9 0 0124 0a20 20 0 01-24 0z" fill="#FF6A5E"/>`,
  o: `<ellipse cx="96" cy="103" rx="11" ry="14" fill="${K}"/>`, snore: dot(96, 104, 8, K), tiny: line('M86 101q10 8 20 0', K, 6), side: line('M88 106q9 -5 17 -4', K, 6),
  frown: line('M84 110q12 -13 24 0', K, 6.5),
  grit: `<rect x="77" y="93" width="38" height="20" rx="8" fill="${W}" stroke="${K}" stroke-width="4.500"/><path d="M77 103h38M89.500 93v20M102.500 93v20" stroke="${K}" stroke-width="3"/>`,
  grin: `<path d="M77 97q19 5 38 -4q-2 23 -20 23q-15 0 -18 -19z" fill="${W}" stroke="${K}" stroke-width="4.500" stroke-linejoin="round"/><path d="M79 106q18 4 34 -3" stroke="${K}" stroke-width="3" fill="none"/>`,
};
const plate = (c: string, d: string, e: Eyes, m: Mouth, lash: string): Part[] => [
  { d: `${dot(104, 97, 77, d)}${dot(96, 95, 77, c)}<circle cx="96" cy="95" r="62" fill="none" stroke="${d}" stroke-width="5"/><path d="M36 62a68 68 0 0128 -31" fill="none" stroke="${W}" stroke-opacity=".45" stroke-width="5" stroke-linecap="round"/>` },
  ...eyesOf(e, c, lash), { d: `${dot(98, 104, 26, SD)}${dot(96, 102, 26, S)}${MOUTHS[m]}` },
];
const legs = (ink: string, shoe: string) => line('M80 164v24M118 164v24', ink) + `<path d="M62 198a4 4 0 01-4-4c0-9 8-14 18-14h12v18zM136 198a4 4 0 004-4c0-9-8-14-18-14h-12v18z" fill="${shoe}"/>`;
const L: [number, number] = [30, 108], RT: [number, number] = [168, 108];
const arm = (d: string, hx: number, hy: number, ink: string) => line(d, ink) + dot(hx, hy, 9.5, ink);
const downL = (ink: string) => arm('M28 112q-15 14 -11 32', 17, 144, ink), downR = (ink: string) => arm('M170 112q15 14 11 32', 181, 144, ink);
const hipL = (ink: string) => arm('M28 106q-26 16 -3 38', 25, 144, ink), hipR = (ink: string) => arm('M170 106q26 16 3 38', 173, 144, ink);
const upL = (ink: string) => arm('M34 66q-26 -12 -24 -44', 10, 22, ink), upR = (ink: string) => arm('M164 66q26 -12 24 -44', 188, 22, ink);
/** A bent arm with a real biceps. */
const bigArm = (s: number[], e: number[], h: number[], c: string, d: string, k = 1): [string, string, [number, number]] => {
  const mx = (s[0] + e[0]) / 2, my = (s[1] + e[1]) / 2;
  return [line(`M${s}L${e}`, d, 30 * k) + line(`M${e}L${h}`, d, 22 * k) + line(`M${s}L${e}`, c, 25 * k) + line(`M${e}L${h}`, c, 17 * k),
    dot(mx, my - 13 * k, 21.5 * k, d) + dot(mx, my - 11.5 * k, 20.5 * k, c) + line(`M${mx - 11 * k} ${my - k}q${11 * k} ${9 * k} ${22 * k} 0`, d, 4 * k) + `<path d="M${mx - 9 * k} ${my - 21 * k}q${5 * k} ${-6 * k} ${11 * k} ${-5 * k}" fill="none" stroke="#FFFFFF" stroke-opacity=".7" stroke-width="${4 * k}" stroke-linecap="round"/>`, [mx, my]];
};
/** A bar that bends, because the weight on it is real. */
const bar = (y: number, sag: number, sets: [string, string, number, number][]) => {
  const at = (x: number) => { const q = (x - 8) / 304; return y + sag - 4 * sag * q * (1 - q); }, sl = (x: number) => Math.atan((at(x + 1) - at(x - 1)) / 2) * 57.3; let l = 62, o = '';
  for (const [c, dd, h, w] of sets) { l -= w + 2; for (const x of [l + w / 2, 320 - l - w / 2]) o += `<g transform="translate(${x} ${at(x)}) rotate(${sl(x)})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="5" fill="${c}"/><rect x="${-w / 2}" y="${-h / 2}" width="4" height="${h}" rx="2" fill="${dd}"/></g>`; }
  return line(`M8 ${y + sag}Q160 ${y - sag} 312 ${y + sag}`, SD, 8) + o;
};
const shift = (parts: Part[], x: number, y: number, k: number): Part[] => parts.map((p) => ({ ...p, d: p.d && `<g transform="translate(${x} ${y}) scale(${k})">${p.d}</g>`, at: p.at && [x + p.at[0] * k, y + p.at[1] * k], kids: p.kids && shift(p.kids, x, y, k) }));
const BOX: Scene['box'] = [-34, -44, 260, 256], WIDE: Scene['box'] = [-14, -16, 348, 284];

/** Shoes that show up on whatever the mascot is standing on. */
export type Ground = 'page' | 'light' | 'dark';
export function bumper(mood: BumperMood, color: Color = 'blue', dark = false, ground: Ground = 'page'): Scene {
  const [c, d] = PAINT[color], ink = dark ? '#C9CED8' : K, lash = color === 'yellow' || color === 'pink' ? K : W, shoe = ground === 'dark' ? W : ground === 'light' ? (color === 'red' ? B : R) : color === 'yellow' ? B : Y;
  const body = (e: Eyes, m: Mouth) => plate(c, d, e, m, lash), feet: Part = { d: legs(ink, shoe) }, floor: Part = { d: shadow(97, 202, 52) };
  if (mood === 'strong') {
    const rack: [string, string, number, number][] = color === 'blue' ? [[R, RD, 92, 20], [Y, YD, 92, 17], [G, GD, 70, 13]] : [[B, BD, 92, 20], color === 'red' ? [Y, YD, 92, 17] : [R, RD, 92, 17], color === 'green' ? [Y, YD, 70, 13] : [G, GD, 70, 13]];
    const l = bigArm([104, 140], [70, 122], [84, 34], c, d), r = bigArm([216, 140], [250, 122], [236, 34], c, d), hand = (x: number) => `<circle cx="${x}" cy="34" r="13" fill="${c}" stroke="${d}" stroke-width="3"/>`;
    return { box: WIDE, parts: [{ d: shadow(160, 257, 74) }, { d: line('M136 214v26M184 214v26', ink, 13) + `<path d="M108 254a4 4 0 01-4-4c0-11 11-17 24-17h16v21zM212 254a4 4 0 004-4c0-11-11-17-24-17h-16v21z" fill="${shoe}"/>` },
      { move: 'lift', kids: [{ d: bar(38, 20, rack) }, { d: l[0] + r[0] }, { d: l[1], move: 'flex', at: l[2] }, { d: r[1], move: 'flex', at: r[2] }, { d: hand(84) + hand(236) }] }, ...shift(body('mean', 'grin'), 74, 69, 0.9)] };
  }
  if (mood === 'stress') {
    const rack: [string, string, number, number][] = [color === 'blue' ? [R, RD, 96, 20] : [B, BD, 96, 20], color === 'yellow' ? [G, GD, 78, 16] : [Y, YD, 78, 16], ['#4A4E57', '#2C2F35', 58, 12]];
    const l = bigArm([102, 150], [78, 176], [88, 106], c, d, 0.8), r = bigArm([218, 150], [242, 176], [232, 106], c, d, 0.8), hand = (x: number) => `<circle cx="${x}" cy="106" r="10.400" fill="${c}" stroke="${d}" stroke-width="2.400"/>`;
    return { box: WIDE, parts: [{ d: shadow(160, 258, 84) }, { move: 'shake', kids: [{ d: bar(112, 17, rack) + line('M130 206L112 224L122 242M190 206L208 224L198 242', ink, 13) + `<path d="M96 256a4 4 0 01-4-4c0-10 10-16 22-16h18v20zM224 256a4 4 0 004-4c0-10-10-16-22-16h-18v20z" fill="${shoe}"/>` },
      ...shift(body('squeeze', 'grit'), 74, 58, 0.9), { d: line('M153 80l6 7l-3 6l8 6', d, 4.5) }, { d: l[0] + r[0] + hand(88) + hand(232) }, { d: l[1], move: 'flex', at: l[2] }, { d: r[1], move: 'flex', at: r[2] }] },
      { d: drop(84, 56, 1.3), move: 'drop' }, { d: drop(238, 50, 1.5), move: 'drop', off: 0.35 }, { d: drop(262, 80), move: 'drop', off: 0.7 }, { d: drop(60, 84), move: 'drop', off: 0.55 }, { d: line('M126 34l-6 -16M160 28v-17M194 34l6 -16', c, 6), move: 'puff', at: [160, 40] }] };
  }
  const std = (move: Move | undefined, kids: Part[], extra: Part[] = []): Scene => ({ box: BOX, parts: [floor, feet, { move, at: [96, 198], kids }, ...extra] });
  switch (mood) {
    case 'hello': return std('bob', [{ d: hipL(ink) }, { d: arm('M166 84q26 -10 24 -52', 190, 32, ink), move: 'wave', at: [166, 84] }, ...body('open', 'smile')]);
    case 'happy': return { box: BOX, parts: [floor, { move: 'hop', at: [96, 198], kids: [feet, { d: upL(ink), move: 'wave', at: [34, 66], off: 0.5 }, { d: upR(ink), move: 'wave', at: [164, 66] }, ...body('happy', 'big')] }] };
    case 'calm': return std('sway', [{ d: hipL(ink) + hipR(ink) }, ...body('happy', 'tiny')], [{ d: line('M188 40q8 -8 0 -16q-8 -8 0 -16', color === 'black' ? SD : c, 5), move: 'float' }]);
    case 'think': return std('tilt', [{ d: hipL(ink) }, ...body('up', 'side'), { d: arm('M170 116q12 40 -28 34', 140, 146, ink) }], [{ d: dot(176, 14, 6, dark ? S : SD), move: 'puff', at: [176, 14] }, { d: dot(193, -4, 8, dark ? S : SD), move: 'puff', at: [193, -4], off: 0.15 }, { d: dot(211, -26, 11, dark ? S : SD), move: 'puff', at: [211, -26], off: 0.3 }]);
    case 'drink': return std('breathe', [{ d: hipL(ink) }, ...body('happy', 'o'), { move: 'sip', at: [172, 116], kids: [{ d: `<g transform="translate(120 84) rotate(-62)"><rect x="-13" y="-2" width="26" height="52" rx="8" fill="${SKY}"/><rect x="-13" y="18" width="26" height="32" rx="8" fill="#1C7FC4"/><rect x="-9" y="-13" width="18" height="12" rx="4" fill="${W}" stroke="#1C7FC4" stroke-width="2.500"/></g>` + arm('M171 116q10 -14 -16 -14', 152, 101, ink) }] }], [{ d: drop(26, 30, 1.2), move: 'drop' }, { d: drop(8, 58, 0.9), move: 'drop', off: 0.5 }]);
    case 'party': return { box: BOX, parts: [floor, { move: 'jump', at: [96, 198], kids: [feet, { d: upL(ink), move: 'wave', at: [34, 66], off: 0.5 }, { d: upR(ink), move: 'wave', at: [164, 66] }, ...body('happy', 'big'), { d: `<path d="M74 22L104 -36L124 20Q98 30 74 22z" fill="${color === 'red' ? B : R}"/><path d="M84 3l34 1M94 -16l18 1" stroke="${Y}" stroke-width="6" stroke-linecap="round"/>${dot(104, -36, 8, Y)}` }] },
      ...([[4, -30, R], [44, -38, Y], [150, -36, G], [192, -28, B], [214, 6, Y], [-22, 4, G], [204, 60, R], [-26, 66, B]] as [number, number, string][]).map(([x, y, q], i): Part => ({ d: `<rect x="${x - 4}" y="${y - 8}" width="8" height="16" rx="2" fill="${q}" transform="rotate(${i * 47} ${x} ${y})"/>`, move: 'fall', off: (i * 0.37) % 1 }))] };
    case 'rough': return std('sag', [{ d: downL(ink) + downR(ink) }, ...body('sad', 'frown'), { d: `<g transform="translate(136 27) rotate(38)"><rect x="-19" y="-7.500" width="38" height="15" rx="7.500" fill="#F3C9A0" stroke="#B98A5E" stroke-width="2"/><rect x="-7" y="-7" width="14" height="14" fill="#E3AE7E"/></g>` }], [{ d: drop(34, 26, 1.2), move: 'drop' }]);
    case 'grit': return std('pump', [{ d: hipL(ink) }, ...body('mean', 'grin'), { d: `<path d="M23 71A77 77 0 0130 55Q96 20 162 55a77 77 0 017 16Q96 34 23 71z" transform="translate(0 -28)" fill="${color === 'red' ? W : R}"/><path d="M162 28l30 -12l-4 14l12 8l-32 4z" fill="${color === 'red' ? S : RD}"/>` }, { d: arm('M168 112q32 6 24 -34', 192, 78, ink) + `<rect x="181" y="66" width="22" height="22" rx="8" fill="${ink}"/>`, move: 'swat', at: [168, 112] }]);
    case 'sleep': return std('breathe', [{ d: downL(ink) + downR(ink) }, ...body('shut', 'snore')], [{ d: zed(160, 6, 0.9, dark ? S : SD), move: 'float' }, { d: zed(180, -14, 1.2, dark ? S : SD), move: 'float', off: 0.33 }, { d: zed(202, -38, 1.5, dark ? S : SD), move: 'float', off: 0.66 }]);
    case 'cool': return { box: BOX, parts: [floor, ...([[36, 34, 66, 40, R], [60, 14, 74, 42, '#FF7A1F'], [98, 4, 84, 44, R], [136, 14, 74, 42, '#FF7A1F'], [158, 34, 66, 40, R], [52, 26, 44, 26, Y], [82, 10, 48, 28, Y], [118, 10, 48, 28, Y], [142, 26, 44, 26, Y]] as [number, number, number, number, string][]).map(([x, y, h, w, q], i): Part => ({ d: `<path d="M${x - w / 2} ${y + 22}C${x - w * 0.6} ${y - h * 0.2} ${x - w * 0.1} ${y - h * 0.3} ${x + 3} ${y + 20 - h}C${x + w * 0.2} ${y - h * 0.3} ${x + w * 0.65} ${y - h * 0.1} ${x + w / 2} ${y + 22}z" fill="${q}"/>`, move: 'flicker', at: [x, y + 26], off: (i * 0.29) % 1 })), feet, { move: 'bob', at: [96, 198], kids: [{ d: hipL(ink) + hipR(ink) }, ...body('shades', 'grin')] }] };
    default: return { box: BOX, parts: [floor, feet, { move: 'pump', at: [96, 198], kids: [{ d: upL(ink) + upR(ink) }, ...body('wide', 'o')] }, { d: line('M-8 -8l-14 -10M96 -4v-24M200 -8l14 -10', color === 'black' ? SD : c, 7), move: 'puff', at: [96, 50] }] };
  }
}

// ---------- Atlas
export type AtlasMood = 'lift' | 'hoist' | 'flex' | 'cheer' | 'flag';
export function atlas(mood: AtlasMood, dark = false): Scene {
  const ink = dark ? '#C9CED8' : K, eye = (x: number, s: number) => `<ellipse cx="${x}" cy="80" rx="11" ry="14" fill="${W}"/>${dot(x + s * 2, 82, 6.5, K)}${dot(x + s * 2 + 2, 79.5, 2, W)}`;
  const legsA: Part = { d: shadow(100, 202, 56) + line('M80 126L54 140L46 196M120 126L146 140L154 196M86 170L76 196M114 170L124 196', ink, 7.5) + line('M40 197h10M150 197h10M70 197h10M120 197h10', ink, 7) };
  const body: Part = { d: `<ellipse cx="100" cy="156" rx="28" ry="28" fill="${RD}"/><path d="M76 150q24 9 48 0M75 164q25 9 50 0" fill="none" stroke="${R}" stroke-width="4"/>${dot(100, 122, 18, R)}` };
  const feel: Part[] = [{ d: line('M86 58Q82 40 68 38', ink, 6.5) + dot(66, 38, 6, ink), move: 'twitch', at: [86, 58] }, { d: line('M114 58Q118 40 132 38', ink, 6.5) + dot(134, 38, 6, ink), move: 'twitch', at: [114, 58], off: 0.5 }];
  const skull = `<ellipse cx="103" cy="86" rx="40" ry="31" fill="${RD}"/><ellipse cx="100" cy="84" rx="40" ry="31" fill="${R}"/><path d="M68 72q6 -12 18 -15" fill="none" stroke="#FFFFFF" stroke-opacity=".5" stroke-width="4.500" stroke-linecap="round"/>`;
  const face = (kind: 'open' | 'happy' | 'proud'): Part[] => [...feel, { d: skull }, kind === 'open' ? { d: eye(82, 1) + eye(118, -1), move: 'blink', at: [100, 80] } : { d: kind === 'happy' ? line('M70 84q11 -17 22 0M108 84q11 -17 22 0', W, 7) : line('M71 78q11 9 22 0M107 78q11 9 22 0', W, 6.5) + line('M70 66l20 5M130 66l-20 5', K, 6) }, { d: kind === 'open' ? line('M88 100q12 9 24 0', K, 5) : `<path d="M86 97h28a14 13 0 01-28 0z" fill="${K}"/><path d="M92 106a9 6 0 0116 0a14 10 0 01-16 0z" fill="#FF9A92"/>` }];
  const box: Scene['box'] = [-14, -46, 228, 252];
  const pl = (x: number, c: string, d: string, h: number, w = 15) => `<rect x="${x}" y="${-10 - h / 2}" width="${w}" height="${h}" rx="5" fill="${c}"/><rect x="${x}" y="${-10 - h / 2}" width="4" height="${h}" rx="2" fill="${d}"/>`;
  if (mood === 'lift') return { box, parts: [legsA, { move: 'lift', kids: [{ d: `<rect x="-12" y="-14" width="224" height="8" rx="4" fill="${SD}"/>${pl(24, B, BD, 66)}${pl(7, Y, YD, 54)}${pl(-8, G, GD, 38, 13)}${pl(161, B, BD, 66)}${pl(178, Y, YD, 54)}${pl(195, G, GD, 38, 13)}` + line('M58 -8L50 62L78 118M142 -8L150 62L122 118', ink, 8.5) + dot(58, -10, 9, ink) + dot(142, -10, 9, ink) }] }, body, ...face('open')] };
  if (mood === 'hoist') return { box, parts: [legsA, { move: 'lift', kids: [{ d: line('M52 -30L42 50L78 118M148 -30L158 50L122 118', ink, 8.5) + dot(52, -34, 10, ink) + dot(148, -34, 10, ink) }] }, body, ...face('happy')] };
  if (mood === 'flex') { const a = (s: 1 | -1): Part[] => { const X = (x: number) => 100 + s * x, at: [number, number] = [X(52), 106]; return [{ d: line(`M${X(18)} 122L${X(66)} 118L${X(58)} 66`, ink, 10) + dot(X(57), 62, 11, ink) }, { d: `<ellipse cx="${X(44)}" cy="110" rx="17" ry="14" fill="${ink}"/>`, move: 'flex', at }]; }; return { box, parts: [legsA, ...a(-1), ...a(1), body, ...face('proud'), { d: line('M22 40l-13 -9M178 40l13 -9M14 62h-15M186 62h15', Y, 6.5), move: 'puff', at: [100, 70] }] }; }
  if (mood === 'cheer') return { box, parts: [{ d: shadow(100, 202, 50) }, { move: 'hop', at: [100, 198], kids: [{ d: line('M80 126L54 140L46 196M120 126L146 140L154 196M86 170L76 196M114 170L124 196', ink, 7.5) }, { d: line('M84 118L40 88L30 34', ink, 8.5) + dot(30, 30, 10, ink), move: 'wave', at: [84, 118], off: 0.5 }, { d: line('M116 118L160 88L170 34', ink, 8.5) + dot(170, 30, 10, ink), move: 'wave', at: [116, 118] }, body, ...face('happy')] }] };
  return { box, parts: [legsA, { d: `<rect x="172" y="-34" width="7" height="232" rx="3.500" fill="${SD}"/>${dot(175.5, -36, 7, Y)}` }, { d: `<path d="M172 -26q-26 -12 -46 2q-14 10 -28 2v44q14 8 28 -2q20 -14 46 -2z" fill="${B}"/><path d="M124 -2l8 9l15 -17" fill="none" stroke="${W}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`, move: 'twitch', at: [172, 0] }, { d: line('M84 118L52 128L74 146', ink, 8.5) + line('M116 118L150 128L175 104', ink, 8.5) + dot(175, 102, 10, ink) }, body, ...face('open')] };
}

// ---------- Bell
export type BellMood = 'coach' | 'stretch' | 'breathe' | 'jack' | 'sleep' | 'swing' | 'home';
export function bell(mood: BellMood, dark = false, ground: Ground = 'page'): Scene {
  const shoe = ground === 'dark' ? W : B;
  const ink = dark ? '#C9CED8' : K, grip = dark ? '#8A8F98' : '#26282D';
  const cast: Part = { d: `<path d="M62 78C48 18 152 18 138 78" fill="none" stroke="${grip}" stroke-width="19" stroke-linecap="round"/><path d="M66 52q8 -17 34 -17" fill="none" stroke="#FFFFFF" stroke-opacity=".3" stroke-width="4.500" stroke-linecap="round"/><path d="M100 60c41 0 66 28 66 64c0 24-11 44-26 56h-80c-15-12-26-32-26-56c0-36 25-64 66-64z" fill="${YD}"/><path d="M96 60c40 0 63 28 63 62c0 22-9 40-22 52h-80c-13-12-22-30-22-52c0-34 21-62 61-62z" fill="${Y}"/><path d="M46 104q6 -22 26 -30" fill="none" stroke="#FFFFFF" stroke-opacity=".6" stroke-width="5" stroke-linecap="round"/>` };
  const face = (e: 'open' | 'happy' | 'shut', m: 'smile' | 'calm' | 'snore' | 'whistle'): Part[] => [e === 'open' ? { d: [76, 118].map((x, i) => `<rect x="${x - 10}" y="92" width="20" height="30" rx="10" fill="${W}"/>${dot(x + (i ? -2 : 2), 110, 7, K)}${dot(x + (i ? 0 : 4), 107, 2, W)}`).join(''), move: 'blink', at: [97, 108] } : { d: [76, 118].map((x) => line(e === 'happy' ? `M${x - 11} 113q11 -18 22 0` : `M${x - 10} 107q10 10 20 0`, K, 7)).join('') },
    { d: m === 'smile' ? `<path d="M81 134h32a16 16 0 01-32 0z" fill="${K}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/><path d="M89 145a9 6 0 0116 0a16 14 0 01-16 0z" fill="#FF6A5E"/>` : m === 'calm' ? line('M87 137q10 8 20 0', K, 5.5) : m === 'snore' ? dot(97, 138, 7, K) : `${line('M60 160Q80 178 106 146', R, 4)}${dot(97, 139, 5, K)}<rect x="96" y="132" width="24" height="12" rx="4" fill="${SD}"/>${dot(118, 143, 9, S)}${dot(118, 143, 4, K)}` }];
  const legsB: Part = { d: line('M80 172v12M116 172v12', ink) + `<path d="M62 199a4 4 0 01-4-4c0-9 8-14 18-14h12v18zM134 199a4 4 0 004-4c0-9-8-14-18-14h-12v18z" fill="${shoe}"/>` }, floor: Part = { d: shadow(98, 203, 50) }, box: Scene['box'] = [-26, -26, 252, 236];
  const a = (d: string, x: number, y: number) => line(d, ink) + dot(x, y, 9.5, ink);
  switch (mood) {
    case 'coach': return { box, parts: [floor, legsB, { move: 'bob', at: [98, 198], kids: [{ d: a('M42 126q-28 6 -14 32', 30, 158) }, { d: a('M156 118q30 -4 38 -40', 195, 76), move: 'wave', at: [156, 118] }, cast, ...face('open', 'whistle')] }, { d: line('M148 146l13 3M144 158l11 8M150 134l13 -5', R, 5), move: 'puff', at: [130, 143] }] };
    case 'stretch': return { box, parts: [floor, legsB, { move: 'lean', at: [98, 190], kids: [{ d: a('M42 130q-26 10 -12 34', 32, 164) }, { d: a('M154 108q44 -40 6 -100', 158, 6) }, cast, ...face('happy', 'smile')] }] };
    case 'breathe': return { box, parts: [floor, { d: `<path d="M34 190q64 -38 128 0q10 10 -8 11h-112q-18 -1 -8 -11z" fill="${ink}"/>${dot(38, 194, 9, shoe)}${dot(158, 194, 9, shoe)}` }, { move: 'breathe', at: [98, 188], kids: [{ d: a('M42 128q-34 14 -20 44', 22, 172) + a('M154 128q34 14 20 44', 174, 172) }, cast, ...face('shut', 'calm')] }, { d: line('M12 60q-10 -8 0 -16q10 -8 0 -16', dark ? SKY : B, 5) , move: 'float' }, { d: line('M184 60q-10 -8 0 -16q10 -8 0 -16', dark ? SKY : B, 5), move: 'float', off: 0.5 }] };
    case 'jack': return { box, parts: [floor, { move: 'hop', at: [98, 198], kids: [{ d: line('M78 168l-14 18', ink) + `<path d="M46 201a4 4 0 01-4-4c0-9 8-14 18-14h12v18z" fill="${shoe}"/>`, move: 'jackR', at: [80, 168] }, { d: line('M118 168l14 18', ink) + `<path d="M150 201a4 4 0 004-4c0-9-8-14-18-14h-12v18z" fill="${shoe}"/>`, move: 'jackL', at: [116, 168] }, { d: a('M42 116q-34 -16 -36 -52', 6, 62), move: 'jackL', at: [42, 116] }, { d: a('M154 116q34 -16 36 -52', 190, 62), move: 'jackR', at: [154, 116] }, cast, ...face('happy', 'smile')] }] };
    case 'sleep': return { box, parts: [floor, legsB, { move: 'breathe', at: [98, 198], kids: [{ d: a('M42 126q-22 6 -20 30', 22, 156) + a('M156 126q22 6 20 30', 176, 156) }, cast, { d: `<path d="M50 50Q96 -6 146 48q34 0 36 44q-24 -22 -44 -22q-44 -14 -84 0z" fill="${B}"/><path d="M48 58q50 -26 98 -4" fill="none" stroke="${W}" stroke-width="13" stroke-linecap="round"/>${dot(182, 94, 10, W)}` }, ...face('shut', 'snore')] }, { d: zed(170, 34, 0.9, dark ? S : SD), move: 'float' }, { d: zed(188, 12, 1.2, dark ? S : SD), move: 'float', off: 0.4 }] };
    case 'swing': return { box, parts: [{ d: line('M20 -16h160', SD, 9) + line('M34 -16v-8M166 -16v-8', SD, 9) }, { move: 'swing', at: [100, -14], kids: [{ d: line('M78 -14q-10 24 2 46M122 -14q10 24 -2 46', ink) + dot(78, -14, 10, ink) + dot(122, -14, 10, ink) }, legsB, cast, ...face('happy', 'smile')] }] };
    default: return { box, parts: [floor, legsB, { d: `<path d="M172 156h42l-6 42h-30z" fill="#C9783E"/><rect x="168" y="150" width="50" height="12" rx="4" fill="#E08E50"/>` }, { d: line('M193 150v-34M193 134q-20 -2 -24 -22M193 126q20 -2 22 -26M193 118q-8 -12 -2 -30', G, 7), move: 'twitch', at: [193, 150] }, { move: 'bob', at: [98, 198], kids: [{ d: a('M42 118q-30 -4 -34 -42', 8, 74), move: 'wave', at: [42, 118], off: 0.5 }, { d: a('M156 126q20 4 16 30', 172, 154) }, cast, ...face('open', 'smile')] }] };
  }
}
export type Who = 'bumper' | 'atlas' | 'bell';
export const MOODS = {
  bumper: ['hello', 'happy', 'calm', 'think', 'drink', 'party', 'strong', 'stress', 'rough', 'grit', 'sleep', 'cool', 'wow'] as BumperMood[],
  atlas: ['lift', 'hoist', 'flex', 'cheer', 'flag'] as AtlasMood[], bell: ['coach', 'stretch', 'breathe', 'jack', 'sleep', 'swing', 'home'] as BellMood[],
};
