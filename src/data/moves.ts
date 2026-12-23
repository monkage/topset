import type { Limb, Move, Pose } from '../figure';
import { HOME_MOVES } from './homemoves';
import { MOB_MOVES } from './mobility';
import { WARM_MOVES } from './warmmoves';
import { BY_ID, type Slot } from './exercises';

const down: Limb = { a: [95, 85] }, G = 164;
const stand = (o: Partial<Pose> = {}): Pose => ({ hip: [98, 88], sp: [-90, -90], hd: -88, aN: down, aF: { a: [85, 78] }, lN: { a: [90, 90] }, lF: { a: [90, 90] }, ...o });
const there = (a: Pose, b: Pose, hold = 0.1): [number, Pose][] => [[0, a], [0.5 - hold, b], [0.5 + hold, b], [1, a]];
const feet: Pick<Pose, 'lN' | 'lF'> = { lN: { to: [98, G], b: 1 }, lF: { to: [92, G], b: 1 } };
const front = (o: Partial<Pose>): Pose => ({ hip: [100, 88], sp: [-90, -90], hd: -90, aN: { a: [78, 86] }, aF: { a: [102, 94] }, lN: { a: [88, 90], f: 30 }, lF: { a: [92, 90], f: 150 }, ...o });
const four: Pick<Pose, 'lN' | 'lF' | 'aN' | 'aF'> = { lN: { k: [60, G], to: [24, G], f: 170 }, lF: { k: [66, G], to: [30, G], f: 170 }, aN: { to: [112, G], b: 0 }, aF: { to: [118, G], b: 0 } };
const lie = { nk: [52, 158] as [number, number], hd: 180 };

export const MOVES: Move[] = [
  // Hip mobility
  { id: 'm-9090', name: '90/90 hip switches', dose: '10 each side', sec: 60, view: 'front', loop: 5, props: ['ground'],
    cue: 'Sit tall with your hands behind you. Let both knees fall to one side, then the other.',
    keys: ([[-1, 0], [-1, 0.12], [0, 0.31], [1, 0.5], [1, 0.62], [0, 0.81], [-1, 1]] as const).map(([d, t]) => [t, { hip: [100, 146], sp: [-90 + d * 5, -90 - d * 3], hd: -90, aN: { k: [128, 122], to: [134, 160] }, aF: { k: [72, 122], to: [66, 160] },
      lN: { k: [126 + d * 24, d === 0 ? 116 : d > 0 ? 154 : 140], to: [138 + d * 4, G], f: 20 }, lF: { k: [74 + d * 24, d === 0 ? 116 : d < 0 ? 154 : 140], to: [62 + d * 4, G], f: 160 } }]) },
  { id: 'm-couch', name: 'Couch stretch', dose: '45 seconds each side', sec: 90, loop: 5, props: ['ground', 'wall'],
    cue: 'Back shin up the wall, front foot flat. Squeeze your glute and bring your chest up until the front of your hip stretches.',
    keys: there({ hip: [76, 128], sp: [-58, -54], hd: -60, aN: { to: [116, 126], b: -1 }, aF: { to: [120, 126], b: -1 }, lN: { k: [62, G], to: [44, 131], f: -90 }, lF: { to: [122, G], b: 1 } },
      { hip: [84, 130], sp: [-88, -94], hd: -92, aN: { to: [116, 124], b: -1 }, aF: { to: [121, 125], b: -1 }, lN: { k: [62, G], to: [44, 131], f: -90 }, lF: { to: [122, G], b: 1 } }, 0.2) },
  { id: 'm-squat', name: 'Deep squat hold', dose: '1 minute', sec: 60, loop: 4, props: ['ground'],
    cue: 'Sit as low as you can with your heels down. Push your knees out with your elbows and rock gently. Hold a rack if you need to.',
    keys: there({ hip: [74, 142], sp: [-66, -60], hd: -70, aN: { to: [131, 116], b: -1 }, aF: { to: [131, 113], b: -1 }, ...feet }, { hip: [80, 138], sp: [-64, -60], hd: -72, aN: { to: [136, 113], b: -1 }, aF: { to: [136, 110], b: -1 }, ...feet }) },
  { id: 'm-fig4', name: 'Figure-4 stretch', dose: '45 seconds each side', sec: 90, loop: 5, props: ['mat'],
    cue: 'Lie down and rest one ankle on the other knee. Pull that thigh toward your chest and keep your head down.',
    keys: there({ hip: [102, 158], ...lie, aN: { to: [106, 134], b: 1 }, aF: { to: [108, 132], b: 1 }, lF: { a: [-68, 30], f: -60 }, lN: { k: [138, 138], to: [113, 118], f: -120 } },
      { hip: [101, 156], ...lie, aN: { to: [88, 128], b: 1 }, aF: { to: [90, 126], b: 1 }, lF: { a: [-108, 5], f: -80 }, lN: { k: [116, 128], to: [86, 116], f: -130 } }, 0.2) },
  { id: 'm-frog', name: 'Frog stretch', dose: '45 seconds', sec: 45, view: 'top', loop: 5,
    cue: 'Seen from above. Go down on your forearms with your knees wide, then slide your hips back until your inner thighs stretch.',
    keys: there({ hip: [100, 108], nk: [100, 60], hd: -90, aN: { k: [126, 48], to: [116, 24] }, aF: { k: [74, 48], to: [84, 24] }, lN: { k: [146, 112], to: [142, 152], f: 40 }, lF: { k: [54, 112], to: [58, 152], f: 140 } },
      { hip: [100, 134], nk: [100, 86], hd: -90, aN: { k: [122, 62], to: [116, 24] }, aF: { k: [78, 62], to: [84, 24] }, lN: { k: [146, 112], to: [142, 152], f: 40 }, lF: { k: [54, 112], to: [58, 152], f: 140 } }, 0.18) },
  // Warm-ups
  { id: 'w-jacks', name: 'Jumping jacks', dose: '30 seconds', sec: 30, view: 'front', loop: 1.3, props: ['ground'],
    cue: 'Stay light on your feet. Step side to side instead if you want it easier.',
    keys: [[0, front({})], [0.25, front({ hip: [100, 82], aN: { a: [10, 0] }, aF: { a: [170, 180] }, lN: { a: [78, 80], f: 45 }, lF: { a: [102, 100], f: 135 } })], [0.5, front({ hip: [100, 92], aN: { a: [-52, -72] }, aF: { a: [232, 252] }, lN: { a: [68, 70], f: 30 }, lF: { a: [112, 110], f: 150 } })], [0.75, front({ hip: [100, 82], aN: { a: [10, 0] }, aF: { a: [170, 180] }, lN: { a: [78, 80], f: 45 }, lF: { a: [102, 100], f: 135 } })], [1, front({})]] },
  { id: 'w-march', name: 'High knee march', dose: '30 seconds', sec: 30, loop: 1.7, props: ['ground'],
    cue: 'Lift each knee to hip height and swing the opposite arm.',
    keys: [[0, stand({ lN: { a: [0, 92] }, aN: { a: [130, 60] }, aF: { a: [50, -30] } })], [0.25, stand({ aN: { a: [92, 40] }, aF: { a: [88, 30] } })], [0.5, stand({ lF: { a: [0, 92] }, aN: { a: [50, -30] }, aF: { a: [130, 60] } })], [0.75, stand({ aN: { a: [92, 40] }, aF: { a: [88, 30] } })], [1, stand({ lN: { a: [0, 92] }, aN: { a: [130, 60] }, aF: { a: [50, -30] } })]] },
  { id: 'w-circles', name: 'Arm circles', dose: '10 each way', sec: 30, loop: 2.4, linear: true, props: ['ground'],
    cue: 'Make big slow circles. Go forward, then backward.',
    keys: [[0, stand({ aN: { a: [90, 90] }, aF: { a: [90, 90] } })], [1, stand({ aN: { a: [-270, -270] }, aF: { a: [-270, -270] } })]] },
  { id: 'w-hugs', name: 'Arm hugs', dose: '10 reps', sec: 30, view: 'front', loop: 2.4, props: ['ground'],
    cue: 'Open your arms wide, then hug yourself. Switch which arm goes on top.',
    keys: there(front({ aN: { a: [-6, -14] }, aF: { a: [186, 194] } }), front({ aN: { a: [38, 196] }, aF: { a: [142, -10] } }), 0.06) },
  { id: 'w-swings', name: 'Leg swings', dose: '10 each leg', sec: 40, loop: 2, props: ['ground', 'rail'],
    cue: 'Hold something steady. Swing one leg forward and back without moving your back.',
    keys: there(stand({ hip: [96, 88], sp: [-88, -90], lN: { a: [122, 138], f: 60 }, lF: { a: [90, 90] }, aF: { to: [136, 84], b: 1 }, aN: { a: [80, 60] } }), stand({ hip: [96, 88], sp: [-94, -92], lN: { a: [38, 30], f: -50 }, lF: { a: [90, 90] }, aF: { to: [136, 84], b: 1 }, aN: { a: [120, 110] } }), 0.02) },
  { id: 'w-squat', name: 'Bodyweight squat', dose: '10 reps', sec: 30, loop: 3, props: ['ground'],
    cue: 'Sit down between your hips, heels flat, arms out for balance.',
    keys: there({ hip: [95, 87], sp: [-90, -90], hd: -88, aN: { a: [80, 74] }, aF: { a: [76, 70] }, ...feet }, { hip: [68, 126], sp: [-58, -56], hd: -66, aN: { a: [2, -2] }, aF: { a: [-2, -6] }, ...feet }, 0.06) },
  { id: 'w-catcow', name: 'Cat-cow', dose: '8 slow reps', sec: 40, loop: 4, props: ['mat'],
    cue: 'Round your whole back up, then let your belly sink and look forward.',
    keys: there({ hip: [62, 126], nk: [108, 121], bow: -17, hd: 58, ...four }, { hip: [62, 123], nk: [108, 118], bow: 13, hd: -38, ...four }, 0.08) },
  { id: 'w-inch', name: 'Inchworm', dose: '5 reps', sec: 40, loop: 6, props: ['ground'],
    cue: 'Fold down, walk your hands out to a plank, walk them back and stand up.',
    keys: ([[0, 's'], [0.2, 'f'], [0.45, 'p'], [0.56, 'p'], [0.8, 'f'], [1, 's']] as const).map(([t, k]) => [t, {
      s: { hip: [48, 88], sp: [-90, -90], hd: -88, aN: { to: [54, 88], b: -1 }, aF: { to: [58, 88], b: -1 }, lN: { to: [50, G], b: 1, f: 0 }, lF: { to: [44, G], b: 1, f: 0 } },
      f: { hip: [40, 92], sp: [32, 62], hd: 80, aN: { to: [82, G], b: -1 }, aF: { to: [88, G], b: -1 }, lN: { to: [50, G], b: 1, f: 0 }, lF: { to: [44, G], b: 1, f: 0 } },
      p: { hip: [121, 134], sp: [-14, -14], hd: -8, aN: { to: [168, G], b: -1 }, aF: { to: [174, G], b: -1 }, lN: { to: [50, 160], b: 1, f: 62 }, lF: { to: [44, 160], b: 1, f: 62 } },
    }[k] as Pose]) },
  { id: 'w-bridge', name: 'Bodyweight glute bridge', dose: '12 reps', sec: 30, loop: 2.8, props: ['mat'],
    cue: 'Push through your heels, squeeze at the top, and lower slowly.',
    keys: there({ hip: [100, 158], ...lie, aN: { to: [100, 164], b: 0 }, aF: { to: [104, 164], b: 0 }, lN: { to: [138, G], b: 1 }, lF: { to: [144, G], b: 1 } }, { hip: [100, 132], ...lie, bow: 2, aN: { to: [100, 164], b: 0 }, aF: { to: [104, 164], b: 0 }, lN: { to: [138, G], b: 1 }, lF: { to: [144, G], b: 1 } }, 0.1) },
  { id: 'w-deadbug', name: 'Dead bug', dose: '6 each side', sec: 40, loop: 5, props: ['mat'],
    cue: 'Press your lower back into the floor. Reach one arm and the opposite leg away, then switch.',
    keys: ([[0, 0], [0.2, 1], [0.3, 1], [0.5, 0], [0.7, 2], [0.8, 2], [1, 0]] as const).map(([t, k]) => [t, { hip: [102, 158], ...lie, aN: { a: k === 1 ? [-160, -166] : [-86, -88] }, aF: { a: k === 2 ? [-160, -166] : [-82, -84] }, lF: { a: k === 1 ? [-10, -4] : [-84, 0], f: k === 1 ? -80 : -70 }, lN: { a: k === 2 ? [-10, -4] : [-88, 0], f: k === 2 ? -80 : -70 } } as Pose]) },
  // Drawn here because the picture library has no version of it
  { id: 'plank', name: 'Plank', dose: '', sec: 0, cue: '', loop: 4, props: ['mat'],
    keys: there({ hip: [110, 142], sp: [-10, -10], hd: -4, aN: { k: [160, G], to: [184, G] }, aF: { k: [160, G], to: [184, G] }, lN: { to: [36, 158], b: 0, f: 60 }, lF: { to: [30, 158], b: 0, f: 60 } }, { hip: [110, 140], sp: [-10, -8], hd: -4, aN: { k: [160, G], to: [184, G] }, aF: { k: [160, G], to: [184, G] }, lN: { to: [36, 158], b: 0, f: 60 }, lF: { to: [30, 158], b: 0, f: 60 } }) },
];
export const MOVE: Record<string, Move> = Object.fromEntries([...MOVES, ...HOME_MOVES, ...MOB_MOVES, ...WARM_MOVES].map((m) => [m.id, m]));
/** Exercises that use one of these figures as their picture. */
export const figureOf = (id: string): string | undefined => (id === 'dead-bug' ? 'w-deadbug' : id === 'air-squat' ? 'w-squat' : MOVE[id] ? id : undefined);

export type WarmStyle = 'stand' | 'cardio' | 'sets' | 'floor' | 'own';
export const WARM: Record<WarmStyle, { name: string; hint: string }> = {
  stand: { name: 'Standing', hint: 'Low-key. Nothing on the floor.' },
  cardio: { name: 'Cardio', hint: 'Five easy minutes, then two loose moves.' },
  sets: { name: 'Light sets', hint: 'No extra moves. Warm up with the lift itself.' },
  floor: { name: 'On a mat', hint: 'The full version, with cat-cow and floor work.' },
  own: { name: 'My own', hint: 'Only what you pick.' },
};
/** Everything that can go in your own warm-up. */
export const WARM_ALL = [...WARM_MOVES, ...MOVES].map((m) => m.id).filter((id) => id.startsWith('w-'));
/** Easy moves that match what the workout trains, in the style you like. About five minutes. */
export function warmupFor(slots: Pick<Slot, 'ex'>[], style: WarmStyle = 'stand', place: 'gym' | 'home' = 'gym', own: string[] = []): string[] {
  if (style === 'own') return own.filter((q) => MOVE[q]);
  if (style === 'sets') return [];
  const n = { up: 0, low: 0 };
  slots.forEach(({ ex }) => BY_ID[ex]?.main.forEach((m) => {
    if (['quadriceps', 'hamstring', 'gluteal', 'calves', 'adductors'].includes(m)) n.low++; else if (!['abs', 'obliques', 'lower-back'].includes(m)) n.up++;
  }));
  const legs = n.low > n.up * 2, arms = n.up > n.low * 2;
  if (style === 'cardio') return [...(place === 'gym' ? [legs ? 'w-bike' : 'w-walk'] : ['w-march', 'w-jacks', 'w-march']), ...(legs ? ['w-swings', 'w-squat'] : arms ? ['w-circles', 'w-hugs'] : ['w-circles', 'w-swings'])].filter((q, i, l) => l.indexOf(q) === i);
  if (style === 'floor') return [n.low >= n.up ? 'w-march' : 'w-jacks', 'w-catcow', ...(legs ? ['w-swings', 'w-squat', 'w-bridge'] : arms ? ['w-circles', 'w-hugs', 'w-inch'] : ['w-circles', 'w-swings', 'w-squat', 'w-inch'])];
  return legs ? ['w-march', 'w-hips', 'w-swings', 'w-squat', 'w-hinge'] : arms ? ['w-march', 'w-twist', 'w-circles', 'w-hugs', 'w-wall'] : ['w-march', 'w-twist', 'w-circles', 'w-swings', 'w-squat'];
}
