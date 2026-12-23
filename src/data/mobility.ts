import type { Limb, Move, Pose } from '../figure';

export type Area = 'hips' | 'shoulders' | 'upper' | 'lower' | 'ankles' | 'neck';
export const AREA_LABEL: Record<Area, string> = { hips: 'Hips', shoulders: 'Shoulders', upper: 'Upper back', lower: 'Lower back and pelvis', ankles: 'Ankles and legs', neck: 'Neck and wrists' };

const G = 164, there = (a: Pose, b: Pose, hold = 0.12): [number, Pose][] => [[0, a], [0.5 - hold, b], [0.5 + hold, b], [1, a]];
const both = (l: Limb): Pick<Pose, 'aN' | 'aF'> => ({ aN: l, aF: l.to ? { ...l, to: [l.to[0] + 4, l.to[1]] } : l });
const knees: Pick<Pose, 'lN' | 'lF'> = { lN: { k: [60, G], to: [24, G], f: 170 }, lF: { k: [66, G], to: [30, G], f: 170 } };
const hands: Pick<Pose, 'aN' | 'aF'> = { aN: { to: [112, G], b: 0 }, aF: { to: [118, G], b: 0 } };
const lie = { nk: [52, 158] as [number, number], hd: 180 }, flat: Pick<Pose, 'aN' | 'aF'> = { aN: { to: [100, 164], b: 0 }, aF: { to: [104, 164], b: 0 } }, bent: Pick<Pose, 'lN' | 'lF'> = { lN: { to: [138, G], b: 1 }, lF: { to: [144, G], b: 1 } };
const tall: Pick<Pose, 'lN' | 'lF'> = { lN: { a: [90, 90] }, lF: { a: [90, 90] } };
const front = (o: Partial<Pose>): Pose => ({ hip: [100, 88], sp: [-90, -90], hd: -90, aN: { a: [78, 86] }, aF: { a: [102, 94] }, lN: { a: [88, 90], f: 30 }, lF: { a: [92, 90], f: 150 }, ...o });
const WALL: [number, number, number, number] = [138, 44, 12, 128];

export const MOB_MOVES: Move[] = [
  // Hips
  { id: 'm-lunge', name: 'Kneeling hip flexor stretch', dose: '40 seconds each side', sec: 80, loop: 5, props: ['mat'], cue: 'Kneel on one knee. Squeeze that glute, tuck your tailbone, then shift forward a little. You should feel the front of the back hip.',
    keys: there({ hip: [70, 124], sp: [-86, -88], hd: -88, aN: { to: [108, 126], b: -1 }, aF: { to: [112, 126], b: -1 }, lN: { k: [64, G], to: [28, G], f: 170 }, lF: { to: [116, G], b: 1 } }, { hip: [86, 129], sp: [-92, -94], hd: -92, aN: { to: [120, 128], b: -1 }, aF: { to: [124, 128], b: -1 }, lN: { k: [64, G], to: [28, G], f: 170 }, lF: { to: [116, G], b: 1 } }, 0.2) },
  // Shoulders
  { id: 'm-slides', name: 'Wall slides', dose: '10 slow reps', sec: 45, view: 'front', loop: 4, props: ['ground'], cue: 'Stand with your back against a wall. Slide your arms up and down without letting your ribs flare or your lower back arch.',
    keys: there(front({ aN: { a: [22, -86] }, aF: { a: [158, 266] } }), front({ aN: { a: [-62, -80] }, aF: { a: [242, 260] } })) },
  { id: 'm-pass', name: 'Towel pass-overs', dose: '8 slow reps', sec: 45, loop: 5, props: ['ground'], cue: 'Hold a towel or band wide. Take it over your head and behind you with straight arms. Grip wider if it pinches.',
    keys: there({ hip: [98, 88], sp: [-90, -90], hd: -88, ...both({ a: [70, 70] }), ...tall }, { hip: [98, 88], sp: [-90, -92], hd: -90, ...both({ a: [-222, -222] }), ...tall }, 0.05) },
  { id: 'm-cross', name: 'Cross-body stretch', dose: '30 seconds each arm', sec: 60, view: 'front', loop: 4.5, props: ['ground'], cue: 'Bring one arm across your chest and hug it in with the other. Keep that shoulder down, away from your ear.',
    keys: there(front({ aN: { a: [158, 160] }, aF: { to: [80, 62], b: 1 } }), front({ aN: { a: [178, 184] }, aF: { to: [72, 48], b: 1 } }), 0.2) },
  { id: 'm-puppy', name: 'Puppy stretch', dose: '40 seconds', sec: 40, loop: 5, props: ['mat'], cue: 'Keep your hips above your knees, walk your hands out and let your chest sink toward the floor.',
    keys: there({ hip: [64, 126], nk: [110, 124], bow: 0, hd: 10, ...both({ to: [146, G], b: 0 }), ...knees }, { hip: [66, 126], nk: [110, 149], bow: 4, hd: 20, ...both({ to: [158, G], b: 0 }), ...knees }, 0.2) },
  // Upper back
  { id: 'm-rotate', name: 'Upper back rotations', dose: '8 each side', sec: 60, loop: 4, props: ['mat'], cue: 'On hands and knees, put one hand behind your head. Point that elbow at the floor, then turn and point it at the ceiling.',
    keys: there({ hip: [62, 126], nk: [108, 124], hd: 30, ...knees, aF: { to: [114, G], b: 0 }, aN: { k: [110, 150], to: [124, 134] } }, { hip: [62, 126], nk: [108, 120], hd: -30, ...knees, aF: { to: [114, G], b: 0 }, aN: { k: [100, 96], to: [120, 108] } }) },
  { id: 'm-cobra', name: 'Cobra', dose: '8 slow reps', sec: 40, loop: 4.5, props: ['mat'], cue: 'Lie face down with your hands under your shoulders. Lift your chest a little and breathe out. Keep your hips on the floor.',
    keys: there({ hip: [84, 160], nk: [134, 157], hd: 4, ...both({ to: [126, G], b: 1 }), lN: { to: [8, 162], b: 0, f: 168 }, lF: { to: [8, 162], b: 0, f: 168 } }, { hip: [84, 160], nk: [124, 128], bow: 7, hd: -62, ...both({ to: [128, G], b: 1 }), lN: { to: [8, 162], b: 0, f: 168 }, lF: { to: [8, 162], b: 0, f: 168 } }, 0.15) },
  { id: 'm-child', name: 'Child’s pose', dose: '45 seconds', sec: 45, loop: 5, props: ['mat'], cue: 'Sit back toward your heels, reach your hands forward and breathe into your back.',
    keys: there({ hip: [62, 126], nk: [108, 121], hd: 10, ...both({ to: [132, G], b: 0 }), ...knees }, { hip: [38, 143], nk: [86, 151], bow: -5, hd: 20, ...both({ to: [134, G], b: 0 }), ...knees }, 0.2) },
  // Lower back and pelvis
  { id: 'm-tilt', name: 'Pelvic tilts', dose: '12 slow reps', sec: 45, loop: 3.6, props: ['mat'], cue: 'Lie down with your knees bent. Flatten your lower back into the floor by tucking your pelvis, then let it arch a little. Small and slow.',
    keys: there({ hip: [102, 157], ...lie, bow: -6, ...flat, ...bent }, { hip: [101, 152], ...lie, bow: 2, ...flat, ...bent }, 0.12) },
  { id: 'm-knees', name: 'Knees to chest', dose: '40 seconds', sec: 40, loop: 5, props: ['mat'], cue: 'Hug both knees in and let your lower back round into the floor.',
    keys: there({ hip: [102, 158], ...lie, ...both({ to: [106, 136], b: 1 }), lN: { a: [-70, 20], f: -60 }, lF: { a: [-66, 24], f: -60 } }, { hip: [100, 155], ...lie, ...both({ to: [88, 126], b: 1 }), lN: { a: [-126, 4], f: -80 }, lF: { a: [-122, 8], f: -80 } }, 0.2) },
  { id: 'm-bird', name: 'Bird dog', dose: '6 each side', sec: 60, loop: 6, props: ['mat'], cue: 'Reach one arm forward and the opposite leg back. Keep your hips level, as if a cup sat on your lower back.',
    keys: ([[0, 0], [0.18, 1], [0.32, 1], [0.5, 0], [0.68, 2], [0.82, 2], [1, 0]] as const).map(([t, k]) => [t, { hip: [62, 126], nk: [108, 121], hd: 0, aN: { to: k === 2 ? [160, 114] : [112, G], b: 0 }, aF: { to: k === 1 ? [160, 112] : [118, G], b: 0 }, lN: k === 1 ? { k: [23, 124], to: [-14, 122], f: 110 } : knees.lN, lF: k === 2 ? { k: [23, 124], to: [-14, 122], f: 110 } : knees.lF } as Pose]) },
  { id: 'm-twist', name: 'Lying knee drops', dose: '8 each side', sec: 50, view: 'top', loop: 5.5, cue: 'Seen from above. Lie on your back with your arms wide and let both knees fall to one side, then the other. Keep your shoulders down.',
    keys: ([[0, -1], [0.12, -1], [0.31, 0], [0.5, 1], [0.62, 1], [0.81, 0], [1, -1]] as const).map(([t, d]) => [t, { hip: [100, 112], nk: [100, 62], hd: -90, aN: { a: [4, -2] }, aF: { a: [176, 182] }, lN: { k: [109 + d * 34, 130], to: [109 + d * 26, 158], f: 70 }, lF: { k: [91 + d * 34, 130], to: [91 + d * 26, 158], f: 110 } } as Pose]) },
  // Ankles and legs
  { id: 'm-ankle', name: 'Knee to wall', dose: '10 each side', sec: 60, loop: 3.4, props: ['ground'], box: WALL, cue: 'Stand a hand’s width from a wall. Drive your front knee toward it while that heel stays down.',
    keys: there({ hip: [84, 98], sp: [-82, -80], hd: -84, ...both({ to: [134, 74], b: -1 }), lN: { to: [118, G], b: 1 }, lF: { to: [58, 156], b: 1, f: 45 } }, { hip: [98, 104], sp: [-82, -80], hd: -84, ...both({ to: [134, 78], b: -1 }), lN: { to: [118, G], b: 1 }, lF: { to: [58, 156], b: 1, f: 45 } }) },
  { id: 'm-calf', name: 'Wall calf stretch', dose: '30 seconds each side', sec: 60, loop: 4.5, props: ['ground'], box: WALL, cue: 'Step one foot back with the leg straight and the heel down. Lean in until your calf stretches.',
    keys: there({ hip: [80, 95], sp: [-80, -80], hd: -84, ...both({ to: [134, 72], b: -1 }), lN: { to: [48, G], b: 0 }, lF: { to: [104, G], b: 1 } }, { hip: [90, 99], sp: [-74, -74], hd: -80, ...both({ to: [134, 74], b: -1 }), lN: { to: [48, G], b: 0 }, lF: { to: [104, G], b: 1 } }, 0.2) },
  { id: 'm-dog', name: 'Down dog pedals', dose: '30 seconds', sec: 30, loop: 3.4, props: ['mat'], cue: 'Push your hips up and back. Bend one knee and press the other heel down, then switch.',
    keys: ([[0, 0], [0.4, 1], [0.5, 1], [0.9, 0], [1, 0]] as const).map(([t, k]) => [t, { hip: [92, 93], nk: [127, 128], hd: 78, ...both({ to: [162, G], b: 0 }), lN: { to: k ? [60, 157] : [60, G], b: 1, f: k ? 48 : 4 }, lF: { to: k ? [54, G] : [54, 157], b: 1, f: k ? 4 : 48 } } as Pose]) },
  { id: 'm-ham', name: 'Lying hamstring stretch', dose: '40 seconds each side', sec: 80, loop: 5, props: ['mat'], cue: 'Raise one leg as straight as you can and hold behind the thigh, or loop a towel round your foot. Keep the other leg long.',
    keys: there({ hip: [102, 158], ...lie, ...both({ to: [112, 132], b: 1 }), lN: { a: [-58, -40], f: -120 }, lF: { to: [178, 162], b: 0, f: -80 } }, { hip: [102, 158], ...lie, ...both({ to: [97, 130], b: 1 }), lN: { a: [-96, -92], f: -185 }, lF: { to: [178, 162], b: 0, f: -80 } }, 0.2) },
  // Neck and wrists
  { id: 'm-chin', name: 'Chin tucks', dose: '10 slow reps', sec: 40, loop: 3, props: ['ground'], cue: 'Slide your head straight back, as if making a double chin. Hold for two seconds. Good after a long time at a screen.',
    keys: there({ hip: [98, 88], sp: [-92, -80], hd: -52, ...both({ a: [94, 84] }), ...tall }, { hip: [98, 88], sp: [-91, -92], hd: -92, ...both({ a: [95, 85] }), ...tall }, 0.15) },
  { id: 'm-wrist', name: 'Wrist rocks', dose: '10 slow reps', sec: 40, loop: 3.4, props: ['mat'], cue: 'On hands and knees with flat palms, rock forward until your wrists stretch, then back.',
    keys: there({ hip: [54, 128], nk: [100, 125], hd: 6, ...hands, ...knees }, { hip: [80, 127], nk: [126, 122], hd: 6, ...hands, ...knees }) },
];

/** Where every stretch belongs, including the older ones that live with the warm-ups. */
export const AREA_OF: Record<string, Area> = {
  'm-9090': 'hips', 'm-couch': 'hips', 'm-squat': 'hips', 'm-fig4': 'hips', 'm-frog': 'hips', 'm-lunge': 'hips', 'm-slides': 'shoulders', 'm-pass': 'shoulders', 'm-cross': 'shoulders', 'm-puppy': 'shoulders',
  'w-catcow': 'upper', 'm-rotate': 'upper', 'm-cobra': 'upper', 'm-child': 'upper', 'm-tilt': 'lower', 'w-deadbug': 'lower', 'w-bridge': 'lower', 'm-knees': 'lower', 'm-bird': 'lower', 'm-twist': 'lower',
  'm-ankle': 'ankles', 'm-calf': 'ankles', 'm-dog': 'ankles', 'm-ham': 'ankles', 'm-chin': 'neck', 'm-wrist': 'neck',
};
export interface Routine { id: string; name: string; moves: string[] }
export const ROUTINES: Routine[] = [
  { id: 'hips', name: 'Hips', moves: ['m-9090', 'm-couch', 'm-squat', 'm-fig4', 'm-frog'] },
  { id: 'shoulders', name: 'Shoulders', moves: ['m-slides', 'm-pass', 'm-cross', 'm-puppy'] },
  { id: 'back', name: 'Better back', moves: ['w-catcow', 'm-rotate', 'm-cobra', 'm-child', 'm-bird'] },
  { id: 'pelvis', name: 'Pelvic tilt', moves: ['m-tilt', 'w-deadbug', 'w-bridge', 'm-lunge', 'm-knees'] },
  { id: 'ankles', name: 'Ankles and legs', moves: ['m-ankle', 'm-calf', 'm-dog', 'm-ham'] },
  { id: 'desk', name: 'Desk reset', moves: ['m-chin', 'm-slides', 'm-rotate', 'm-lunge', 'm-wrist'] },
  { id: 'full', name: 'Head to toe', moves: ['w-catcow', 'm-rotate', 'm-pass', 'm-9090', 'm-lunge', 'm-dog', 'm-squat'] },
];
/** Built-in routines, with your changes on top, then your own. */
export const routinesOf = (mine: Routine[]): Routine[] => [...ROUTINES.map((r) => mine.find((q) => q.id === r.id) ?? r), ...mine.filter((q) => !ROUTINES.some((r) => r.id === q.id))];
