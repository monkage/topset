// The three mascots, drawn in layers so each part can move by itself. No eyes and no mouths: sunglasses, eyebrows and body do the talking.
// Bumper is a bumper plate. Hundo is a 100 lb dumbbell standing on one end. Bell is a kettlebell and the coach.
import type { Color } from '../data/exercises';

export interface Part { /** Drawing, in the scene's own units. */ d?: string; /** Which part it is. moves.ts says how that part moves in each mood. */ k?: string; /** The point it turns and grows around. */ at?: [number, number]; /** Standing still at an angle or a size: [turn, width, height]. */ pose?: [number, number, number]; kids?: Part[] }
export interface Scene { box: [number, number, number, number]; parts: Part[] }
export type BumperMood = 'hello' | 'happy' | 'calm' | 'think' | 'drink' | 'party' | 'strong' | 'stress' | 'rough' | 'grit' | 'sleep' | 'cool' | 'wow';
export type HundoMood = 'lift' | 'hoist' | 'flex' | 'cheer' | 'flag';
export type BellMood = 'coach' | 'stretch' | 'breathe' | 'jack' | 'sleep' | 'swing' | 'home';
export type Who = 'bumper' | 'hundo' | 'bell';
export const MOODS = {
  bumper: ['hello', 'happy', 'calm', 'think', 'drink', 'party', 'strong', 'stress', 'rough', 'grit', 'sleep', 'cool', 'wow'] as BumperMood[],
  hundo: ['lift', 'hoist', 'flex', 'cheer', 'flag'] as HundoMood[], bell: ['coach', 'stretch', 'breathe', 'jack', 'sleep', 'swing', 'home'] as BellMood[],
};
/** Room around the 160 by 160 stage, so nothing is cut off. */
export const EDGE = 26;
const BOX: Scene['box'] = [-EDGE, -8 - EDGE, 160 + EDGE * 2, 164 + EDGE * 2];

const K = '#101114', W = '#FFFFFF', RED = '#DB2A24', YEL = '#FFC400', BLU = '#0B49F5', SKY = '#5BB8FF', BAR = '#8A8F98';
/** The plate, its shaded side, and the number that goes with that colour everywhere else in the app. */
const PAINT: Record<Color, [string, string, number, string]> = { blue: [BLU, '#0833B8', 45, W], yellow: [YEL, '#CF9800', 35, K], red: [RED, '#9C1712', 55, W], green: ['#0B8A49', '#075F32', 25, W], pink: ['#FF9CC2', '#E06A9B', 5, K], black: ['#4A4E57', '#2C2F35', 10, W] };
type Bit = string | Part;
const l = (d: string, c: string, w = 8) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const o = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const p = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`;
const join = (bits: Bit[]): Part[] => bits.reduce<Part[]>((a, b) => { const e = a[a.length - 1]; if (typeof b === 'string') { if (!b) return a; if (e && !e.kids) e.d += b; else a.push({ d: b }); } else a.push(b); return a; }, []);
const G = (k: string, x: number, y: number, ...bits: Bit[]): Part => ({ k, at: [x, y], kids: join(bits) });
const pose = (x: number, y: number, r: number, sx: number, sy: number, ...bits: Bit[]): Part => ({ at: [x, y], pose: [r, sx, sy], kids: join(bits) });

// One pair of sunglasses for everyone. The shine sits inside the lenses, so nothing has to be cut out.
const shades = (x: number, y: number, r = 0, k = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">${p('M-42 -12H42Q45.5 -12 45 -8.5L43.5 2Q41 15 28 15H22Q9 15 6.5 3L5.5 -1.5Q0 -5 -5.5 -1.5L-6.500 3Q-9 15 -22 15H-28Q-41 15 -43.5 2L-45 -8.5Q-45.5 -12 -42 -12z', K)}${p('M-33.700 -12H-24.900L-36 13Q-41 10.500 -43 4.500L-43.200 3.600zM16.300 -12H25.100L13.300 13.800Q10 11.500 8 7z', W)}</g>`;
const rounds = (x: number, y: number, r = 0, k = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">${o(-24, 2, 16, K)}${o(24, 2, 16, K)}${l('M-9 0Q0 -6 9 0', K, 5)}${p('M-29 -13L-20.500 -13.600L-32 15.900L-37.500 10.800zM19 -13L27.500 -13.600L16 15.900L10.500 10.800z', W)}</g>`;
const BROW = { up: 'M-34 -26Q-24 -34 -14 -29M34 -26Q24 -34 14 -29', mad: 'M-35 -31L-13 -21M35 -31L13 -21', sad: 'M-35 -21Q-25 -24 -15 -32M35 -21Q25 -24 15 -32', flat: 'M-34 -25H-14M34 -25H14', one: 'M-34 -31Q-24 -38 -14 -33M34 -24L14 -23' };
type Brow = keyof typeof BROW;
const brow = (x: number, y: number, b: Brow, r = 0, k = 1, w = 7, c = K) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">${l(BROW[b], c, w)}</g>`;
const shoe = (x: number, y: number, f: 1 | -1, c: string, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${f} 1)">${p('M-7 0V-15H5Q7 -11 13 -10Q21 -8 21 -1Q21 0 20 0z', c)}<path d="M-7 -1H20" stroke="${c === W ? '#C9CED8' : W}" stroke-width="3"/></g>`;
const arm = (d: string, x: number, y: number, i: string) => l(d, i) + o(x, y, 8.5, i);
const drop = (x: number, y: number, k = 1) => p(`M${x} ${y - 8 * k}Q${x + 7 * k} ${y + k} ${x} ${y + 6 * k}Q${x - 7 * k} ${y + k} ${x} ${y - 8 * k}z`, SKY);
const zed = (x: number, y: number, k: number, i: string) => l(`M${x} ${y}h${11 * k}l${-11 * k} ${12 * k}h${11 * k}`, i, 4.2 * k);
const under = (rx = 36, x = 80) => G('sh', x, 151, `<ellipse cx="${x}" cy="151" rx="${rx}" ry="3.500" fill="#000000" opacity=".14"/>`);
const hits = (i: string) => G('tk', 80, 150, l('M34 146L20 139M30 151H13M126 146L140 139M130 151H147', i, 4.5));
const barbell = (y: number, sag: number) => l(`M8 ${y + sag}Q80 ${y - sag} 152 ${y + sag}`, BAR, 5) + ([[14, 1], [146, -1]] as const).map(([x, f]) => `<rect x="${x - 5}" y="${y + sag * 0.9 - 21}" width="10" height="42" rx="4" fill="${RED}"/><rect x="${x - f * 10 - 4}" y="${y + sag * 0.9 - 14}" width="8" height="28" rx="3.500" fill="${YEL}"/>`).join('');

export type Ground = 'light' | 'dark' | 'page';
// ---------- Bumper
export function bumper(mood: BumperMood, color: Color = 'blue', dark = false, ground: Ground = 'page', small = false): Scene {
  const i = dark ? W : K, s = ground === 'dark' ? W : color === 'red' || color === 'yellow' || color === 'pink' ? BLU : RED, [c, d, num, ink] = PAINT[color], mark = color === 'red' || (dark && ground === 'dark') ? YEL : RED;
  const plate = (x: number, y: number, b: Brow, r = 0): Bit[] => [o(x + 4, y + 3, 50, d) + o(x, y, 50, c) + `<circle cx="${x}" cy="${y}" r="41" fill="none" stroke="${d}" stroke-width="3"/>` + (small ? '' : `<text x="${x}" y="${y + 33}" text-anchor="middle" font-family="SofiaSansExtraCondensed_800ExtraBold" font-size="19" fill="${ink}">${num}</text>`), G('g', x, y - 5, shades(x, y - 5, r)), G('bw', x, y - 20, brow(x, y - 5, b, r, 1, 7, color === 'black' ? W : K))];
  const legs = l('M66 116V136M94 116V136', i) + shoe(66, 150, -1, s) + shoe(94, 150, 1, s), hipL = arm('M33 84Q14 94 28 108', 30, 109, i), hipR = arm('M127 84Q146 94 132 108', 130, 109, i);
  const sit = l('M62 140L46 143M98 140L116 142', i), scene = (...bits: Bit[]): Scene => ({ box: BOX, parts: join(bits) });
  switch (mood) {
    case 'hello': return scene(under(), hits(i), G('hi', 80, 150, legs, G('hip', 33, 84, hipL), G('tw', 80, 136, ...plate(80, 74, 'up'), G('wave', 127, 64, arm('M127 64Q145 56 145 38', 145, 31, i)))));
    case 'happy': return scene(under(), hits(i), G('hop', 80, 150, legs, G('up', 40, 46, arm('M40 46Q24 34 26 16', 26, 12, i)), G('up b', 120, 46, arm('M120 46Q136 34 134 16', 134, 12, i)), ...plate(80, 74, 'up')));
    case 'calm': return scene(under(), l('M66 116V136M94 116V136', i) + shoe(66, 150, -1, s), G('tap', 90, 150, shoe(94, 150, 1, s)), G('sway', 80, 140, hipL + hipR, ...plate(80, 74, 'up')));
    case 'think': return scene(under(), legs, G('sway', 80, 140, hipL, ...plate(80, 74, 'one'), G('chin', 126, 96, arm('M126 96Q142 122 112 124', 106, 122, i))), G('dot', 134, 22, o(134, 22, 4, BAR)), G('dot b', 146, 8, o(146, 8, 6, BAR)), G('dot c', 163, -10, o(163, -10, 8.5, BAR)));
    case 'drink': return scene(under(46), G('pant', 80, 150, arm('M34 110Q20 122 24 140', 24, 142, i), ...plate(80, 98, 'one')), sit + shoe(48, 150, -1, s, 8), G('tap', 110, 150, shoe(114, 150, 1, s, -6)), G('sip', 124, 108, l('M124 108Q146 110 142 88', i) + `<g transform="rotate(10 142 80)"><rect x="135" y="52" width="14" height="30" rx="4.500" fill="${SKY}"/><rect x="138.500" y="46" width="7" height="8" rx="2" fill="${i}"/></g>` + o(142, 82, 8.5, i)), G('sp', 134, 60, drop(136, 62, 0.9)));
    case 'party': return scene(under(), hits(i), G('jump', 80, 150, G('flip', 80, 82, legs, G('up', 40, 46, arm('M40 46Q24 34 26 16', 26, 12, i)), G('up b', 120, 46, arm('M120 46Q136 34 134 16', 134, 12, i)), ...plate(80, 74, 'up'))));
    case 'strong': { const half = (f: 1 | -1, v: string): Part => { const x = (q: number) => 80 + f * q; return G(v, x(46), 84, l(`M${x(20)} 86L${x(66)} 84L${x(62)} 50`, i, 13) + o(x(62), 45, 10.5, i), G(f < 0 ? 'bi' : 'bi b', x(56), 74, o(x(56), 75, 12.5, i))); }; return scene(under(), hits(i), G('slam', 80, 150, legs, half(-1, 'fl'), half(1, 'fl b'), ...plate(80, 74, 'mad'))); }
    case 'stress': return scene(under(42), l('M64 120Q48 124 52 136M96 120Q112 124 108 136', i) + shoe(53, 150, -1, s) + shoe(107, 150, 1, s), G('sink', 80, 150, G('jit', 80, 90, barbell(31, 5) + arm('M36 66Q18 52 32 34', 32, 32, i) + arm('M124 66Q142 52 128 34', 128, 32, i), pose(80, 90, 0, 1.07, 0.93, ...plate(80, 88, 'sad', -6)))), G('sp', 134, 76, drop(143, 70, 1.15)), G('sp b', 26, 80, drop(17, 74)), G('sp c', 134, 96, drop(146, 94, 0.85)));
    case 'rough': return scene(under(46), hits(i), G('fall', 80, 150, G('rock', 80, 150, G('flp', 36, 114, arm('M36 114Q20 122 16 142', 16, 143, i)), G('flp b', 124, 114, arm('M124 114Q140 122 144 142', 144, 143, i)), ...plate(80, 98, 'sad', 9), sit + shoe(48, 150, -1, s, 14) + shoe(114, 150, 1, s, -14))));
    case 'grit': return scene(under(), hits(i), G('stomp', 80, 150, legs, G('jab', 32, 82, arm('M62 84L32 82Q8 84 16 60', 17, 56, i)), G('jab b', 128, 82, arm('M98 84L128 82Q152 84 144 60', 143, 56, i)), G('jit2', 80, 80, ...plate(80, 74, 'mad'))), G('vein', 138, 20, l('M128 17Q134 17 134 11M148 17Q142 17 142 11M128 25Q134 25 134 31M148 25Q142 25 142 31', mark, 4)));
    case 'sleep': return scene(under(48, 78), l('M96 138L120 143', i), G('kick', 98, 140, shoe(118, 150, 1, s, -10)), arm('M34 126Q22 134 22 145', 23, 144, i), G('snore', 74, 150, pose(74, 100, -13, 1, 1, ...plate(74, 98, 'flat', 3))), G('z', 112, 70, zed(118, 50, 1.1, i)), G('z b', 112, 70, zed(134, 20, 1.55, i)));
    case 'cool': return scene(under(), hits(i), G('fire', 80, 60, p('M28 66C22 40 34 26 40 8C46 20 50 22 54 26C56 8 64 -8 80 -24C84 -4 92 4 100 20C104 14 110 8 116 0C122 22 140 38 132 66z', RED)), G('fire b', 80, 60, p('M42 62C38 44 48 34 54 24C58 32 62 34 66 36C68 20 74 10 84 0C86 16 94 24 100 34C104 30 108 26 112 22C116 38 122 46 118 62z', YEL)), G('stomp', 80, 150, legs, hipL + hipR, ...plate(80, 74, 'one')));
    default: return scene(under(), G('jolt', 80, 150, legs, G('up', 40, 46, arm('M40 46Q24 34 26 16', 26, 12, i)), G('up b', 120, 46, arm('M120 46Q136 34 134 16', 134, 12, i)), ...plate(80, 74, 'up')), G('tt', 80, 40, l('M80 4V-14M56 8L46 -8M104 8L114 -8', mark, 5)));
  }
}

// ---------- Hundo
const S1 = '#7D8699', S2 = '#59617A', S3 = '#A9B1C2', big = (d: string, x: number, y: number) => l(d, S2, 15) + o(x, y, 11, S2);
export function hundo(mood: HundoMood, dark = false, ground: Ground = 'page', small = false): Scene {
  const i = dark ? W : K, foot = ground === 'light' ? RED : YEL, feet = `<path d="M58 130V140M102 130V140" stroke="${S2}" stroke-width="13"/>` + shoe(59, 150, -1, foot) + shoe(101, 150, 1, foot), scene = (...bits: Bit[]): Scene => ({ box: BOX, parts: join(bits) });
  const body = (b: Brow): Bit[] => [`<rect x="72" y="86" width="16" height="22" fill="${S3}"/>` + p('M50 104H110L116 111V127L110 133H50L44 127V111z', S2) + p('M36 30H124L134 40V80L124 90H36L26 80V40z', S1) + p('M124 30L134 40V80L124 90H116L124 80V40L116 30z', S2) + (small ? '' : `<text x="80" y="126" text-anchor="middle" font-family="SofiaSansExtraCondensed_800ExtraBold" font-size="18" fill="${W}">100</text>`), G('g', 78, 65, shades(78, 65, 0, 0.98)), G('bw', 78, 50, brow(78, 69, b, 0, 0.95, 7.5))];
  const up = (f: 1 | -1, v: string): Part => { const x = (q: number) => 80 + f * q; return G(v, x(50), 62, l(`M${x(44)} 62L${x(64)} 44L${x(58)} 8`, S2, 15) + o(x(58), 4, 11, S2)); };
  switch (mood) {
    case 'flex': return scene(under(), hits(i), G('slam', 80, 150, feet, G('fl', 30, 62, big('M30 62L6 64L10 32', 10, 26), G('bi', 14, 52, o(14, 52, 12, S2))), G('fl b', 130, 62, big('M130 62L154 64L150 32', 150, 26), G('bi b', 146, 52, o(146, 52, 12, S2))), ...body('mad')));
    case 'hoist': return scene(under(), hits(i), G('lj', 80, 150, feet, G('press', 80, 150, G('whip', 80, 0, barbell(0, 0)), big('M34 62L14 40L32 6', 32, 1) + big('M126 62L146 40L128 6', 128, 1)), G('dip', 80, 136, ...body('mad'))));
    case 'cheer': return scene(under(), hits(i), G('hop', 80, 150, feet, up(-1, 'ja'), up(1, 'ja b'), ...body('up')));
    case 'flag': return scene(under(), feet, G('rep', 80, 150, big('M30 64L8 78L26 98', 28, 98), ...body('one')), G('pole', 142, 74, l('M130 64L146 78L142 52', S2, 15) + l('M142 88V-22', BAR, 5), G('flag', 142, 0, `<path d="M139 -20H88V16H139z" fill="${W}"/>` + p('M88 -20H101V-8H88zM114 -20H127V-8H114zM101 -8H114V4H101zM127 -8H139V4H127zM88 4H101V16H88zM114 4H127V16H114z', K)), o(142, 50, 11, S2)));
    default: return scene(under(), feet, G('rep', 80, 150, big('M30 64L8 78L26 98', 28, 98), ...body('one')), G('pr1', 130, 64, l('M130 64L146 56L142 18', S2, 15)), G('db', 131, 10, `<rect x="100" y="7" width="60" height="6" rx="3" fill="${BAR}"/><rect x="100" y="-6" width="11" height="32" rx="4" fill="${RED}"/><rect x="149" y="-6" width="11" height="32" rx="4" fill="${RED}"/>`), G('pr1', 130, 64, o(136, 11, 11, S2)));
  }
}

// ---------- Bell
export function bell(mood: BellMood, dark = false, ground: Ground = 'page', small = false): Scene {
  const i = dark ? W : K, s = ground === 'dark' ? W : BLU, scene = (...bits: Bit[]): Scene => ({ box: BOX, parts: join(bits) }), legs = l('M66 122V138M94 122V138', i) + shoe(66, 150, -1, s) + shoe(94, 150, 1, s);
  const body = (b: Brow): Bit[] => [p('M54 60L46 26Q45 10 60 10H100Q115 10 114 26L106 60H92L99 30Q100 23 93 23H67Q60 23 61 30L68 60z', '#D9578B') + p('M58 50H102Q128 66 128 92Q128 112 112 124H48Q32 112 32 92Q32 66 58 50z', '#FF8DBA') + p('M112 124Q128 112 128 92Q128 74 116 61Q124 100 86 124z', '#D9578B') + (small ? '' : `<text x="78" y="118" text-anchor="middle" font-family="SofiaSansExtraCondensed_800ExtraBold" font-size="17" fill="${K}">24</text>`), G('g', 80, 86, rounds(80, 86, 0, 0.98)), G('bw', 80, 72, brow(80, 88, b, 0, 0.95))];
  const hipL = arm('M36 86Q16 100 34 114', 36, 114, i), leg = (x: 66 | 94, f: 1 | -1, v: string) => G(v, x, 122, l(`M${x} 122V138`, i) + shoe(x, 150, f, s));
  switch (mood) {
    case 'jack': return scene(under(), hits(i), G('hop', 80, 150, leg(66, -1, 'lg'), leg(94, 1, 'lg b'), G('ja', 36, 80, arm('M36 80Q16 70 14 50', 14, 44, i)), G('ja b', 124, 80, arm('M124 80Q144 70 146 50', 146, 44, i)), ...body('up')));
    case 'stretch': return scene(under(), legs, G('side', 80, 136, hipL, ...body('flat'), G('over', 126, 82, arm('M126 82Q156 34 108 0', 104, -1, i))));
    case 'coach': return scene(under(), legs, G('yell', 80, 150, hipL, ...body('mad'), G('horn', 122, 92, l('M122 94Q134 108 138 96', i), `<g transform="rotate(-14 140 84)">${p('M126 76L160 60V108L126 92z', W)}${p('M118 74H128V94H118zM160 57H167V111H160z', RED)}${l('M133 80L152 71', '#C9CED8', 3)}</g>` + o(139, 94, 8.5, i))), G('snd', 168, 70, l('M176 50L184 42M179 68H190M176 86L184 94', ground === 'light' ? K : RED, 5)));
    case 'breathe': return scene(under(), legs, G('air', 80, 136, G('ja', 38, 88, arm('M38 88Q14 98 14 122', 14, 126, i)), G('ja b', 122, 88, arm('M122 88Q146 98 146 122', 146, 126, i)), ...body('flat')));
    case 'sleep': return scene(under(44), l('M96 138L118 143', i), G('kick', 98, 140, shoe(116, 150, 1, s, -10)), arm('M38 118Q24 130 24 143', 25, 143, i), G('snore', 76, 150, pose(76, 140, -11, 1, 1, ...body('flat').map((b) => (typeof b === 'string' ? `<g transform="translate(-4 24)">${b}</g>` : { ...b, at: [b.at![0] - 4, b.at![1] + 24] as [number, number], kids: b.kids!.map((q) => ({ d: `<g transform="translate(-4 24)">${q.d}</g>` })) })))), G('z', 126, 60, zed(130, 40, 1.1, i)), G('z b', 126, 60, zed(144, 12, 1.5, i)));
    case 'swing': return scene(l('M6 -22H154', BAR, 7), G('swing', 80, -22, `<g transform="translate(0 -14)">${l('M38 74Q24 30 70 -4M122 74Q136 30 90 -4', i) + o(70, -8, 9, i) + o(90, -8, 9, i)}</g>`, leg(66, -1, 'lg'), leg(94, 1, 'lg b'), ...body('up')));
    default: return scene(under(44), `<rect x="126" y="126" width="30" height="24" rx="4" fill="#C9783E"/><rect x="123" y="121" width="36" height="9" rx="3" fill="#E08E50"/>`, G('leaf', 141, 122, l('M141 122V94M141 108Q126 106 124 90M141 102Q156 100 158 82M141 96Q136 84 141 72', '#0B8A49', 6)), G('hop', 74, 150, `<g transform="translate(-12 0)">${legs}</g>`, G('wave', 24, 80, arm('M26 80Q4 70 2 50', 2, 44, i)), ...body('up').map((b) => (typeof b === 'string' ? `<g transform="translate(-12 0)">${b}</g>` : { ...b, at: [b.at![0] - 12, b.at![1]] as [number, number], kids: b.kids!.map((q) => ({ d: `<g transform="translate(-12 0)">${q.d}</g>` })) }))));
  }
}
