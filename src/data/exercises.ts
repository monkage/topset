export type Muscle =
  | 'chest' | 'upper-back' | 'trapezius' | 'deltoids' | 'biceps' | 'triceps' | 'forearm'
  | 'quadriceps' | 'hamstring' | 'gluteal' | 'calves' | 'adductors' | 'abs' | 'obliques' | 'lower-back';

export type Gear = 'dumbbell' | 'barbell' | 'smith' | 'cable' | 'machine' | 'plates' | 'bodyweight' | 'bag' | 'band';
/** Things people have at home. A wall and a floor are assumed. */
export type HomeGear = 'dumbbells' | 'bench' | 'chair' | 'bed' | 'backpack' | 'bands' | 'bar';
export type Pattern =
  | 'squat' | 'hinge' | 'press' | 'incline' | 'overhead' | 'row' | 'pulldown' | 'glutes'
  | 'quads' | 'hams' | 'fly' | 'side delts' | 'rear delts' | 'biceps' | 'triceps' | 'calves' | 'core';

export interface Exercise {
  id: string;
  name: string;
  gear: Gear;
  pattern: Pattern;
  main: Muscle[];
  also: Muscle[];
  /** 'big' lifts use the main rep range, 'small' ones the higher range. */
  size: 'big' | 'small';
  kind: 'weight' | 'reps' | 'time';
  /** Smallest sensible jump in lb. Dumbbell weights are per hand. */
  step: number;
  /** Deliberately light first guess in lb, before there is any history. */
  start: number;
  home: boolean;
  cues: string[];
  hidden?: boolean;
  /** What it takes at home. A list inside the list means any one of them will do. */
  needs?: (HomeGear | HomeGear[])[];
  homeOnly?: boolean;
  /** Where to go once this gets easy. */
  harder?: string;
}

const e = (
  id: string, name: string, gear: Gear, pattern: Pattern, main: Muscle[], also: Muscle[],
  size: 'big' | 'small', step: number, start: number, cues: [string, string, string],
  opt: Partial<Exercise> = {},
): Exercise => ({
  id, name, gear, pattern, main, also, size, step, start, cues, kind: 'weight',
  home: gear === 'dumbbell' || gear === 'bodyweight', needs: gear === 'dumbbell' ? ['dumbbells'] : [], ...opt,
});

export const EXERCISES: Exercise[] = [
  e('db-squat', 'Dumbbell squat', 'dumbbell', 'squat', ['quadriceps', 'gluteal'], ['hamstring', 'adductors', 'lower-back'], 'big', 5, 25,
    ['Feet about shoulder width, toes slightly out.', 'Sit down between your hips and keep your whole foot flat.', 'Drive the floor away and stand tall without leaning forward.']),
  e('goblet-squat', 'Sumo goblet squat', 'dumbbell', 'squat', ['quadriceps', 'adductors', 'gluteal'], ['hamstring'], 'big', 5, 35,
    ['Take a wide stance with your toes turned out.', 'Lower straight down and push your knees out over your toes.', 'Keep your chest up the whole way.']),
  e('back-squat', 'Barbell squat', 'barbell', 'squat', ['quadriceps', 'gluteal'], ['hamstring', 'lower-back', 'adductors'], 'big', 5, 75,
    ['Rest the bar on your upper back, not your neck, and set the safety arms.', 'Brace your stomach before each rep.', 'Go as deep as you can while your lower back stays flat.']),
  e('smith-squat', 'Smith machine squat', 'smith', 'squat', ['quadriceps', 'gluteal'], ['hamstring', 'adductors'], 'big', 5, 60,
    ['Set your feet slightly in front of the bar.', 'Lower under control until your thighs are about level.', 'Rotate the bar back onto the hooks when you finish.']),
  e('leg-press', 'Leg press', 'plates', 'squat', ['quadriceps', 'gluteal'], ['hamstring', 'adductors', 'calves'], 'big', 10, 140,
    ['Put your feet shoulder width in the middle of the platform.', 'Lower until just before your hips curl off the pad.', 'Push through your whole foot and stop short of locking your knees.']),
  e('hack-squat', 'Hack squat', 'plates', 'squat', ['quadriceps'], ['gluteal', 'adductors'], 'big', 10, 70,
    ['Keep your back and hips against the pad.', 'Lower slowly and let your knees travel forward.', 'Drive up without snapping your knees straight.']),
  e('lunge', 'Dumbbell lunge', 'dumbbell', 'squat', ['quadriceps', 'gluteal'], ['hamstring', 'adductors', 'calves'], 'big', 5, 15,
    ['Step long enough that both knees can bend to about 90 degrees.', 'Drop straight down instead of forward.', 'Do every rep on one leg, then switch. Count one leg.']),
  e('leg-ext', 'Leg extension', 'machine', 'quads', ['quadriceps'], [], 'small', 5, 60,
    ['Line your knees up with the machine pivot.', 'Straighten your legs and pause for a second.', 'Lower slowly. Do not let the stack drop.']),
  e('seated-curl', 'Seated leg curl', 'machine', 'hams', ['hamstring'], ['calves'], 'small', 5, 60,
    ['Line your knees up with the machine pivot.', 'Pull your heels down and back as far as you can.', 'Take about three seconds on the way back.']),
  e('lying-curl', 'Lying leg curl', 'machine', 'hams', ['hamstring'], ['calves'], 'small', 5, 50,
    ['Keep your hips pressed into the pad.', 'Curl your heels toward your glutes.', 'Lower slowly to a full stretch.']),
  e('db-rdl', 'Dumbbell Romanian deadlift', 'dumbbell', 'hinge', ['hamstring', 'gluteal'], ['lower-back', 'forearm', 'trapezius'], 'big', 5, 30,
    ['Start standing with a soft bend in your knees.', 'Push your hips back and slide the weights down your legs.', 'Stop when your hamstrings are tight and your back is still flat.']),
  e('bb-rdl', 'Barbell Romanian deadlift', 'barbell', 'hinge', ['hamstring', 'gluteal'], ['lower-back', 'forearm', 'trapezius'], 'big', 5, 75,
    ['Keep the bar close enough to brush your legs.', 'Push your hips back instead of reaching down.', 'Squeeze your glutes to stand up.']),
  e('back-ext', 'Back extension', 'bodyweight', 'hinge', ['lower-back', 'gluteal'], ['hamstring'], 'small', 1, 10,
    ['Set the pad just below your hips.', 'Hinge down with a flat back.', 'Come up until your body is straight, not arched.'], { kind: 'reps', home: false }),
  e('bridge', 'Glute bridge', 'dumbbell', 'glutes', ['gluteal'], ['hamstring', 'abs'], 'big', 5, 30,
    ['Rest one dumbbell across your hips.', 'Push through your heels until your body is straight from knees to shoulders.', 'Hold the top for a second and keep your ribs down.']),
  e('db-bench', 'Dumbbell bench press', 'dumbbell', 'press', ['chest'], ['triceps', 'deltoids'], 'big', 5, 30,
    ['Pull your shoulder blades back and down into the bench.', 'Lower to the sides of your chest with elbows at about 45 degrees.', 'Press up and slightly in.']),
  e('bb-bench', 'Barbell bench press', 'barbell', 'press', ['chest'], ['triceps', 'deltoids'], 'big', 5, 75,
    ['Keep your feet flat and shoulder blades pinned back.', 'Touch the bar to your lower chest.', 'Use a spotter or safety arms when it gets heavy.']),
  e('machine-press', 'Machine chest press', 'machine', 'press', ['chest'], ['triceps', 'deltoids'], 'big', 5, 60,
    ['Set the seat so the handles are level with mid chest.', 'Press without letting your shoulders roll forward.', 'Come back until you feel a stretch.']),
  e('smith-bench', 'Smith machine bench press', 'smith', 'press', ['chest'], ['triceps', 'deltoids'], 'big', 5, 50,
    ['Line the bar up with your lower chest before you unhook it.', 'Lower under control to your chest.', 'Set the safety stops just below chest height.']),
  e('incline-db', 'Incline dumbbell press', 'dumbbell', 'incline', ['chest'], ['deltoids', 'triceps'], 'big', 5, 25,
    ['Set the bench to about 30 degrees.', 'Lower the weights to your upper chest.', 'Press up without arching off the bench.']),
  e('incline-machine', 'Incline chest press machine', 'machine', 'incline', ['chest'], ['deltoids', 'triceps'], 'big', 5, 50,
    ['Set the seat so the handles start at your upper chest.', 'Press up and keep your shoulders down.', 'Return slowly.']),
  e('push-up', 'Push-up', 'bodyweight', 'incline', ['chest'], ['triceps', 'deltoids', 'abs'], 'small', 1, 10,
    ['Hands just wider than your shoulders.', 'Keep a straight line from head to heels.', 'Lower until your chest is just off the floor.'], { kind: 'reps' }),
  e('pec-deck', 'Pec deck', 'machine', 'fly', ['chest'], ['deltoids'], 'small', 5, 50,
    ['Keep a slight bend in your elbows.', 'Bring your arms together and squeeze.', 'Open only until you feel a stretch.']),
  e('crossover', 'Cable crossover', 'cable', 'fly', ['chest'], ['deltoids'], 'small', 5, 15,
    ['Set the pulleys above your shoulders and step forward.', 'Sweep your hands down and together.', 'Keep the same elbow bend the whole time.']),
  e('pulldown', 'Lat pulldown', 'cable', 'pulldown', ['upper-back'], ['biceps', 'deltoids', 'forearm'], 'big', 5, 80,
    ['Grip a bit wider than your shoulders and lock your thighs in.', 'Pull your elbows down to your sides.', 'Bring the bar to your upper chest without swinging back.']),
  e('underhand-pulldown', 'Underhand pulldown', 'cable', 'pulldown', ['upper-back', 'biceps'], ['forearm'], 'big', 5, 80,
    ['Palms face you, hands shoulder width.', 'Pull your elbows down and in.', 'Let your arms straighten fully at the top.']),
  e('close-pulldown', 'Close-grip pulldown', 'cable', 'pulldown', ['upper-back'], ['biceps', 'forearm'], 'big', 5, 80,
    ['Use the V handle.', 'Pull it to your upper chest with your chest up.', 'Control the way up to a full stretch.']),
  e('pull-up', 'Pull-up', 'bodyweight', 'pulldown', ['upper-back'], ['biceps', 'forearm', 'abs'], 'small', 1, 4,
    ['Start from straight arms.', 'Pull your elbows toward your ribs.', 'Lower all the way each time.'], { kind: 'reps', home: false }),
  e('cable-row', 'Seated cable row', 'cable', 'row', ['upper-back'], ['biceps', 'trapezius', 'deltoids', 'forearm'], 'big', 5, 80,
    ['Sit tall with a slight bend in your knees.', 'Pull the handle to your belly button and squeeze your shoulder blades.', 'Reach forward without rounding your lower back.']),
  e('db-row', 'One-arm dumbbell row', 'dumbbell', 'row', ['upper-back'], ['biceps', 'deltoids', 'forearm'], 'big', 5, 30,
    ['Put one hand and knee on the bench with a flat back.', 'Pull your elbow toward your hip.', 'Do every rep on one side, then switch. Count one side.']),
  e('db-shoulder', 'Dumbbell shoulder press', 'dumbbell', 'overhead', ['deltoids'], ['triceps', 'trapezius'], 'big', 5, 25,
    ['Start with the weights level with your ears.', 'Press up without arching your lower back.', 'Lower until your elbows are just below your shoulders.']),
  e('machine-shoulder', 'Machine shoulder press', 'machine', 'overhead', ['deltoids'], ['triceps', 'trapezius'], 'big', 5, 40,
    ['Set the seat so the handles start at shoulder height.', 'Keep your back on the pad.', 'Press up and stop just short of locking out.']),
  e('arnold', 'Arnold press', 'dumbbell', 'overhead', ['deltoids'], ['triceps', 'chest'], 'big', 5, 20,
    ['Start with your palms facing you.', 'Turn your palms forward as you press.', 'Reverse it slowly on the way down.']),
  e('lateral', 'Lateral raise', 'dumbbell', 'side delts', ['deltoids'], ['trapezius'], 'small', 5, 10,
    ['Lean forward very slightly with soft elbows.', 'Raise out to the sides until your arms are level.', 'Lower slowly. If you have to swing, go lighter.']),
  e('rear-delt', 'Rear delt raise', 'dumbbell', 'rear delts', ['deltoids', 'upper-back'], ['trapezius'], 'small', 5, 10,
    ['Rest your forehead on an incline bench.', 'Raise your arms out wide with soft elbows.', 'Think about spreading, not pulling back.']),
  e('curl', 'Dumbbell curl', 'dumbbell', 'biceps', ['biceps'], ['forearm'], 'small', 5, 15,
    ['Keep your elbows beside your ribs.', 'Curl up without swinging your body.', 'Lower all the way to straight arms.']),
  e('hammer', 'Hammer curl', 'dumbbell', 'biceps', ['biceps', 'forearm'], [], 'small', 5, 15,
    ['Palms face each other the whole time.', 'Curl up with your elbows still.', 'Lower slowly.']),
  e('rope-curl', 'Rope hammer curl', 'cable', 'biceps', ['biceps', 'forearm'], [], 'small', 5, 30,
    ['Clip the rope to the low pulley.', 'Keep your elbows still and curl up.', 'Lower until your arms are straight.']),
  e('cable-curl', 'Cable curl', 'cable', 'biceps', ['biceps'], ['forearm'], 'small', 5, 30,
    ['Use a straight bar on the low pulley.', 'Curl without leaning back.', 'Keep tension on the way down.']),
  e('pushdown', 'Rope pushdown', 'cable', 'triceps', ['triceps'], ['forearm'], 'small', 5, 30,
    ['Pin your elbows to your sides.', 'Push down and pull the rope apart at the bottom.', 'Let your hands come up to chest height.']),
  e('bar-pushdown', 'Bar pushdown', 'cable', 'triceps', ['triceps'], ['forearm'], 'small', 5, 35,
    ['Stand close with your elbows at your sides.', 'Push down until your arms are straight.', 'Do not let your elbows drift forward.']),
  e('overhead-tri', 'Overhead triceps extension', 'dumbbell', 'triceps', ['triceps'], ['deltoids'], 'small', 5, 20,
    ['Hold one dumbbell with both hands overhead.', 'Lower it behind your head with your elbows pointing up.', 'Straighten your arms without arching your back.']),
  e('calf-press', 'Calf press', 'plates', 'calves', ['calves'], [], 'small', 10, 90,
    ['Put the balls of your feet on the bottom edge of the platform.', 'Push through your toes and pause.', 'Lower into a deep stretch. Keep the safety on.']),
  e('calf-raise', 'Standing calf raise', 'machine', 'calves', ['calves'], [], 'small', 10, 70,
    ['Stand with your heels off the edge.', 'Rise as high as you can and pause.', 'Lower slowly until you feel a stretch.']),
  e('side-plank', 'Side plank', 'bodyweight', 'core', ['obliques'], ['abs', 'deltoids'], 'small', 5, 20,
    ['Put your elbow right under your shoulder.', 'Lift your hips so your body is one straight line.', 'Hold, then switch. Log the shorter side.'], { kind: 'time' }),
  e('plank', 'Plank', 'bodyweight', 'core', ['abs'], ['obliques', 'deltoids'], 'small', 5, 30,
    ['Elbows under your shoulders.', 'Squeeze your glutes so your hips stay level.', 'Stop when your lower back starts to sag.'], { kind: 'time' }),
  e('dead-bug', 'Dead bug', 'bodyweight', 'core', ['abs'], ['obliques'], 'small', 1, 10,
    ['Press your lower back into the floor.', 'Reach one arm and the opposite leg away.', 'Breathe out as you reach. Count one side.'], { kind: 'reps' }),
  e('crunch', 'Crunch', 'bodyweight', 'core', ['abs'], [], 'small', 1, 12,
    ['Rest your calves on a bench.', 'Curl your ribs toward your hips.', 'Do not pull on your neck.'], { kind: 'reps' }),
  e('reverse-crunch', 'Reverse crunch', 'bodyweight', 'core', ['abs'], ['obliques'], 'small', 1, 10,
    ['Lie flat with your knees bent.', 'Curl your hips up off the floor.', 'Lower slowly without arching your back.'], { kind: 'reps' }),
  e('cable-crunch', 'Cable crunch', 'cable', 'core', ['abs'], ['obliques'], 'small', 5, 40,
    ['Hold the rope beside your head.', 'Round down and bring your ribs to your hips.', 'Move your spine, not your arms.']),
  e('bicycle', 'Bicycle crunch', 'bodyweight', 'core', ['abs', 'obliques'], [], 'small', 1, 12,
    ['Bring your elbow toward the opposite knee.', 'Go slowly and turn your chest.', 'Count one side.'], { kind: 'reps' }),
  // Barbell and machine staples most programs use
  e('deadlift', 'Deadlift', 'barbell', 'hinge', ['gluteal', 'hamstring', 'lower-back'], ['quadriceps', 'trapezius', 'forearm'], 'big', 10, 95,
    ['Bar over the middle of your feet, shins just touching it.', 'Take the slack out first, then push the floor away.', 'Keep the bar against your legs and your back flat the whole way.']),
  e('bb-ohp', 'Barbell overhead press', 'barbell', 'overhead', ['deltoids'], ['triceps', 'trapezius', 'abs'], 'big', 5, 45,
    ['Hands just outside your shoulders, elbows under the bar.', 'Squeeze your glutes and press straight up past your face.', 'Finish with the bar over the middle of your feet.']),
  e('bb-row', 'Barbell row', 'barbell', 'row', ['upper-back'], ['biceps', 'lower-back', 'deltoids'], 'big', 5, 65,
    ['Hinge until your chest points at the floor, back flat.', 'Pull the bar to your belly button.', 'Lower it under control. If you have to swing, it is too heavy.']),
  e('tbar-row', 'T-bar row', 'plates', 'row', ['upper-back'], ['biceps', 'deltoids'], 'big', 10, 45,
    ['Chest up, knees soft, back flat.', 'Drive your elbows behind you and squeeze.', 'Let your arms go long at the bottom.']),
  e('machine-row', 'Machine row', 'machine', 'row', ['upper-back'], ['biceps', 'deltoids'], 'big', 10, 50,
    ['Set the pad so you can just reach the handles.', 'Pull your elbows back, not your hands.', 'Keep your chest on the pad.']),
  e('incline-bb', 'Incline barbell press', 'barbell', 'incline', ['chest', 'deltoids'], ['triceps'], 'big', 5, 65,
    ['Bench at about 30 degrees.', 'Lower the bar to the top of your chest.', 'Press up and slightly back.']),
  e('bb-thrust', 'Barbell hip thrust', 'barbell', 'glutes', ['gluteal'], ['hamstring'], 'big', 10, 95,
    ['Shoulder blades on the bench, bar padded on your hips.', 'Drive up until your body is flat from knees to shoulders.', 'Chin tucked, ribs down, pause at the top.']),
  e('bb-curl', 'Barbell curl', 'barbell', 'biceps', ['biceps'], ['forearm'], 'small', 5, 40,
    ['Elbows pinned to your sides.', 'Curl without leaning back.', 'Take two seconds on the way down.']),
  e('preacher', 'Preacher curl', 'machine', 'biceps', ['biceps'], ['forearm'], 'small', 5, 30,
    ['Armpits over the top of the pad.', 'Curl up, then lower almost to straight.', 'Do not bounce out of the bottom.']),
  e('skullcrusher', 'Skullcrusher', 'barbell', 'triceps', ['triceps'], [], 'small', 5, 40,
    ['Upper arms point up and stay there.', 'Lower the bar to just behind your head.', 'Straighten your arms without flaring your elbows.']),
  e('face-pull', 'Face pull', 'cable', 'rear delts', ['deltoids', 'upper-back'], ['trapezius'], 'small', 5, 25,
    ['Rope at eye height.', 'Pull to your forehead and turn your thumbs behind you.', 'Go light and hold each one for a moment.']),
  e('cable-lateral', 'Cable lateral raise', 'cable', 'side delts', ['deltoids'], [], 'small', 5, 10,
    ['Stand side on with the handle in your far hand.', 'Raise out to the side, not in front.', 'Stop at shoulder height.']),
  e('shrug', 'Shrug', 'dumbbell', 'rear delts', ['trapezius'], ['forearm'], 'small', 5, 40,
    ['Arms straight, weights at your sides.', 'Lift your shoulders to your ears and hold.', 'No rolling. Straight up, straight down.']),
  e('hip-abduct', 'Hip abduction machine', 'machine', 'glutes', ['gluteal'], [], 'small', 10, 60,
    ['Back flat on the pad.', 'Push your knees apart and hold.', 'Come back slowly without the stack touching.']),
  e('hip-adduct', 'Hip adduction machine', 'machine', 'quads', ['adductors'], [], 'small', 10, 60,
    ['Set the pads as wide as is comfortable.', 'Squeeze your knees together.', 'Open slowly and never force the stretch.']),
  // ---------- The rest of the gym
  e('dips', 'Dips', 'bodyweight', 'press', ['chest', 'triceps'], ['deltoids'], 'small', 1, 5,
    ['Start tall on straight arms.', 'Lean forward a little and lower until your upper arms are level.', 'Press up without shrugging.'], { kind: 'reps', home: false }),
  e('close-bench', 'Close-grip bench press', 'barbell', 'triceps', ['triceps'], ['chest', 'deltoids'], 'big', 5, 55,
    ['Hands about shoulder width, not closer.', 'Keep your elbows near your ribs.', 'Touch your lower chest and press up.']),
  e('decline-bb', 'Decline bench press', 'barbell', 'press', ['chest'], ['triceps', 'deltoids'], 'big', 5, 65,
    ['Hook your legs in before you take the bar.', 'Lower to the bottom of your chest.', 'Use a spotter or the safety arms.']),
  e('decline-db', 'Decline dumbbell press', 'dumbbell', 'press', ['chest'], ['triceps', 'deltoids'], 'big', 5, 25,
    ['Hook your legs in before you lie back.', 'Lower beside your lower chest.', 'Press up and slightly together.'], { home: false }),
  e('plate-press', 'Plate-loaded chest press', 'plates', 'press', ['chest'], ['triceps', 'deltoids'], 'big', 10, 40,
    ['Set the seat so the handles line up with mid chest.', 'Press both sides evenly.', 'Lower until you feel a stretch.']),
  e('db-fly', 'Dumbbell fly', 'dumbbell', 'fly', ['chest'], ['deltoids'], 'small', 5, 10,
    ['Start above your chest with soft elbows.', 'Open wide until your chest stretches.', 'Close as if hugging a barrel.'], { needs: ['dumbbells', 'bench'] }),
  e('incline-fly', 'Incline dumbbell fly', 'dumbbell', 'fly', ['chest'], ['deltoids'], 'small', 5, 10,
    ['Set the bench to a low incline.', 'Open wide with soft elbows.', 'Bring your hands together over your upper chest.'], { needs: ['dumbbells', 'bench'] }),
  e('low-fly', 'Low-to-high cable fly', 'cable', 'fly', ['chest'], ['deltoids'], 'small', 5, 10,
    ['Set the pulleys low and step forward.', 'Sweep up and together to face height.', 'Lower slowly along the same path.']),
  e('pullover', 'Dumbbell pullover', 'dumbbell', 'pulldown', ['upper-back', 'chest'], ['triceps'], 'small', 5, 20,
    ['Hold one dumbbell over your chest with both hands.', 'Lower it behind your head with soft elbows.', 'Pull it back over your chest.'], { needs: ['dumbbells', 'bench'] }),
  e('straight-pulldown', 'Straight-arm pulldown', 'cable', 'pulldown', ['upper-back'], ['triceps', 'abs'], 'small', 5, 25,
    ['Stand back from the pulley with straight arms.', 'Sweep the bar down to your thighs.', 'Let it rise slowly to eye level.']),
  e('high-row', 'High row machine', 'plates', 'row', ['upper-back'], ['biceps', 'deltoids'], 'big', 10, 40,
    ['Set the pad so you can just reach the handles.', 'Pull your elbows down and back.', 'Let your shoulder blades stretch at the top.']),
  e('plate-row', 'Plate-loaded row', 'plates', 'row', ['upper-back'], ['biceps', 'trapezius'], 'big', 10, 40,
    ['Keep your chest on the pad.', 'Pull your elbows past your ribs.', 'Lower all the way to straight arms.']),
  e('one-arm-row', 'One-arm cable row', 'cable', 'row', ['upper-back'], ['biceps', 'deltoids'], 'small', 5, 25,
    ['Sit or stand square to the cable.', 'Pull your elbow to your hip.', 'Finish one side, then switch.']),
  e('inverted-row', 'Inverted row', 'bodyweight', 'row', ['upper-back'], ['biceps', 'deltoids', 'abs'], 'small', 1, 6,
    ['Hang under a bar with your body straight.', 'Pull your chest to the bar.', 'Raise the bar if it is too hard.'], { kind: 'reps', home: false }),
  e('plate-shoulder', 'Plate-loaded shoulder press', 'plates', 'overhead', ['deltoids'], ['triceps'], 'big', 10, 30,
    ['Set the seat so the handles start at your shoulders.', 'Press up without arching your back.', 'Lower to ear level.']),
  e('machine-lateral', 'Lateral raise machine', 'machine', 'side delts', ['deltoids'], [], 'small', 5, 30,
    ['Line your shoulders up with the hinges.', 'Push out with your elbows.', 'Stop at shoulder height.']),
  e('front-raise', 'Front raise', 'dumbbell', 'side delts', ['deltoids'], [], 'small', 5, 10,
    ['Hold the dumbbells in front of your thighs.', 'Raise to shoulder height without swinging.', 'Lower slowly.']),
  e('upright-row', 'Barbell upright row', 'barbell', 'side delts', ['deltoids', 'trapezius'], ['biceps'], 'small', 5, 35,
    ['Hands a little wider than your shoulders.', 'Lead with your elbows.', 'Stop at chest height, lower if it pinches.']),
  e('cable-upright', 'Cable upright row', 'cable', 'side delts', ['deltoids', 'trapezius'], ['biceps'], 'small', 5, 25,
    ['Stand close to a low pulley.', 'Lead with your elbows.', 'Stop at chest height, lower if it pinches.']),
  e('rear-machine', 'Reverse pec deck', 'machine', 'rear delts', ['deltoids'], ['trapezius', 'upper-back'], 'small', 5, 30,
    ['Sit facing the pad with the handles at shoulder height.', 'Push out and back with soft elbows.', 'Return slowly.']),
  e('cable-rear', 'Cable rear fly', 'cable', 'rear delts', ['deltoids'], ['trapezius', 'upper-back'], 'small', 5, 10,
    ['Hold the opposite cable in each hand.', 'Open your arms out to the sides.', 'Keep your shoulders away from your ears.']),
  e('bb-shrug', 'Barbell shrug', 'barbell', 'rear delts', ['trapezius'], ['forearm'], 'small', 10, 95,
    ['Hold the bar at arm’s length.', 'Lift your shoulders straight up.', 'Pause, then lower. Do not roll them.']),
  e('front-squat', 'Front squat', 'barbell', 'squat', ['quadriceps', 'gluteal'], ['abs', 'lower-back', 'adductors'], 'big', 5, 65,
    ['Rest the bar on the front of your shoulders, elbows high.', 'Sit straight down.', 'Drive up without letting your elbows drop.']),
  e('bb-lunge', 'Barbell lunge', 'barbell', 'squat', ['quadriceps', 'gluteal'], ['hamstring', 'adductors'], 'big', 5, 45,
    ['Rest the bar on your upper back.', 'Step long and drop your back knee.', 'Count one leg.']),
  e('db-step-up', 'Dumbbell step-up', 'dumbbell', 'squat', ['quadriceps', 'gluteal'], ['hamstring'], 'small', 5, 10,
    ['Put your whole foot on the bench.', 'Stand up with that leg, not the back one.', 'Count one leg.'], { needs: ['dumbbells', 'bench'] }),
  e('trap-deadlift', 'Trap-bar deadlift', 'barbell', 'hinge', ['gluteal', 'quadriceps'], ['hamstring', 'lower-back', 'trapezius', 'forearm'], 'big', 10, 115,
    ['Stand in the middle of the bar.', 'Brace, chest up, arms straight.', 'Push the floor away and stand tall.']),
  e('good-morning', 'Good morning', 'barbell', 'hinge', ['hamstring', 'gluteal'], ['lower-back'], 'big', 5, 45,
    ['Start very light, with the bar on your upper back.', 'Push your hips back with soft knees.', 'Stop before your back rounds.']),
  e('standing-curl', 'Standing leg curl', 'machine', 'hams', ['hamstring'], ['calves'], 'small', 5, 25,
    ['Line your knee up with the hinge.', 'Curl your heel to your glutes.', 'Finish one leg, then switch.']),
  e('cable-kickback', 'Cable glute kickback', 'cable', 'glutes', ['gluteal'], ['hamstring'], 'small', 5, 10,
    ['Put the strap on your ankle and hold the frame.', 'Push your heel back and squeeze.', 'Do not arch your lower back.']),
  e('seated-calf', 'Seated calf raise', 'plates', 'calves', ['calves'], [], 'small', 10, 45,
    ['Rest the weight just above your knees.', 'Rise onto your toes and pause.', 'Sink into a deep stretch.']),
  e('ez-curl', 'EZ-bar curl', 'barbell', 'biceps', ['biceps'], ['forearm'], 'small', 5, 35,
    ['Hold the angled part of the bar.', 'Keep your elbows by your ribs.', 'Lower all the way.']),
  e('machine-curl', 'Biceps curl machine', 'machine', 'biceps', ['biceps'], ['forearm'], 'small', 5, 25,
    ['Line your elbows up with the hinge.', 'Curl up and pause.', 'Lower almost to straight.']),
  e('db-preacher', 'Dumbbell preacher curl', 'dumbbell', 'biceps', ['biceps'], ['forearm'], 'small', 5, 15,
    ['Rest your upper arm on the pad.', 'Curl up without lifting your elbow.', 'Finish one arm, then switch.'], { home: false }),
  e('reverse-curl', 'Reverse barbell curl', 'barbell', 'biceps', ['forearm', 'biceps'], [], 'small', 5, 25,
    ['Palms face down.', 'Keep your wrists straight as you curl.', 'Lower slowly.']),
  e('db-reverse-curl', 'Reverse dumbbell curl', 'dumbbell', 'biceps', ['forearm', 'biceps'], [], 'small', 5, 10,
    ['Palms face down.', 'Keep your wrists straight as you curl.', 'Lower slowly.']),
  e('wrist-curl', 'Wrist curl', 'dumbbell', 'biceps', ['forearm'], [], 'small', 5, 10,
    ['Rest your forearms on your thighs, palms up.', 'Let the weight roll toward your fingers.', 'Curl your wrists up as far as they go.']),
  e('reverse-wrist-curl', 'Reverse wrist curl', 'dumbbell', 'biceps', ['forearm'], [], 'small', 5, 5,
    ['Rest your forearms on your thighs, palms down.', 'Lift the back of your hands.', 'Lower slowly. Go light.']),
  e('cable-overhead', 'Cable overhead extension', 'cable', 'triceps', ['triceps'], [], 'small', 5, 25,
    ['Face away from the pulley with your hands behind your head.', 'Straighten your arms up and forward.', 'Keep your elbows still.']),
  e('one-arm-pushdown', 'One-arm pushdown', 'cable', 'triceps', ['triceps'], [], 'small', 5, 10,
    ['Keep your elbow against your side.', 'Press down to straight.', 'Finish one arm, then switch.']),
  e('one-arm-overhead', 'One-arm overhead extension', 'dumbbell', 'triceps', ['triceps'], [], 'small', 5, 10,
    ['Point your elbow at the ceiling.', 'Lower behind your head.', 'Finish one arm, then switch.']),
  e('machine-tri', 'Triceps extension machine', 'machine', 'triceps', ['triceps'], [], 'small', 5, 30,
    ['Rest your elbows on the pad.', 'Press to straight arms and squeeze.', 'Return slowly.']),
  e('hanging-raise', 'Hanging leg raise', 'bodyweight', 'core', ['abs'], ['obliques', 'forearm'], 'small', 1, 6,
    ['Hang from a bar without swinging.', 'Curl your hips up, knees bent if needed.', 'Lower slowly.'], { kind: 'reps', home: false }),
  e('chair-raise', 'Captain’s chair leg raise', 'bodyweight', 'core', ['abs'], ['obliques'], 'small', 1, 8,
    ['Press your back into the pad and rest on your forearms.', 'Bring your knees or legs up and curl your hips.', 'Lower without swinging.'], { kind: 'reps', home: false }),
  e('leg-raise', 'Lying leg raise', 'bodyweight', 'core', ['abs'], ['obliques'], 'small', 1, 10,
    ['Press your lower back into the floor.', 'Raise your legs together.', 'Lower only as far as your back stays flat.'], { kind: 'reps' }),
  e('rollout', 'Ab rollout', 'bodyweight', 'core', ['abs'], ['obliques', 'upper-back'], 'small', 1, 5,
    ['Start on your knees with a wheel or a bar.', 'Roll out slowly with your hips tucked.', 'Turn back before your lower back sags.'], { kind: 'reps', home: false }),
  e('machine-crunch', 'Ab crunch machine', 'machine', 'core', ['abs'], ['obliques'], 'small', 5, 40,
    ['Set the pad at chest height.', 'Curl your ribs toward your hips.', 'Do not pull with your arms.']),
  e('side-bend', 'Side bend', 'dumbbell', 'core', ['obliques'], ['abs'], 'small', 5, 20,
    ['Hold one dumbbell at your side.', 'Bend toward it, then stand tall.', 'Finish one side, then switch.']),
];

const h = (id: string, name: string, gear: Gear, pattern: Pattern, main: Muscle[], also: Muscle[], needs: Exercise['needs'], cues: [string, string, string], opt: Partial<Exercise> = {}): Exercise =>
  e(id, name, gear, pattern, main, also, 'small', gear === 'bag' ? 5 : 1, gear === 'bag' ? 15 : 10, cues, { kind: gear === 'bag' ? 'weight' : 'reps', home: true, homeOnly: true, needs, ...opt });
const EDGE: HomeGear[] = ['chair', 'bed', 'bench'];
const AT_HOME: Exercise[] = [
  h('floor-press', 'Dumbbell floor press', 'dumbbell', 'press', ['chest'], ['triceps', 'deltoids'], ['dumbbells'], ['Lie down with your knees bent.', 'Lower until your upper arms touch the floor, then pause.', 'Press straight up.'], { kind: 'weight', size: 'big', step: 5, start: 30 }),
  h('incline-pushup', 'Incline push-up', 'bodyweight', 'press', ['chest'], ['triceps', 'deltoids', 'abs'], [EDGE], ['Hands on the edge. Push a chair against a wall so it cannot slide.', 'Keep one straight line from head to heels.', 'Bring your chest to the edge and press away.'], { harder: 'push-up' }),
  h('decline-pushup', 'Feet-up push-up', 'bodyweight', 'incline', ['chest', 'deltoids'], ['triceps', 'abs'], [EDGE], ['Put your feet on the edge and your hands on the floor.', 'Squeeze your glutes so your back stays flat.', 'Lower your chest between your hands.'], { harder: 'pike-pushup' }),
  h('close-pushup', 'Diamond push-up', 'bodyweight', 'triceps', ['triceps'], ['chest', 'deltoids'], [], ['Hands under your chest, thumbs and fingers touching.', 'Keep your elbows near your ribs.', 'Drop to your knees if your hips start to sag.']),
  h('pike-pushup', 'Pike push-up', 'bodyweight', 'overhead', ['deltoids'], ['triceps', 'trapezius'], [], ['Lift your hips high so you make an upside-down V.', 'Lower the top of your head toward the floor.', 'Press back up without dropping your hips.']),
  h('dip', 'Chair dip', 'bodyweight', 'triceps', ['triceps'], ['chest', 'deltoids'], [EDGE], ['Use something heavy that cannot tip or slide.', 'Stay close to the edge and bend your elbows straight back.', 'Stop when your upper arms are level. Skip it if your shoulders pinch.']),
  h('bag-press', 'Backpack floor press', 'bag', 'press', ['chest'], ['triceps', 'deltoids'], ['backpack'], ['Fill a backpack with books and hold it by the sides.', 'Lower until your upper arms touch the floor.', 'Press straight up.']),
  h('bag-row', 'Backpack row', 'bag', 'row', ['upper-back'], ['biceps', 'deltoids', 'lower-back'], ['backpack'], ['Push your hips back until your chest is nearly level.', 'Pull the bag to your belly button.', 'Lower it slowly without rounding your back.']),
  h('bag-curl', 'Backpack curl', 'bag', 'biceps', ['biceps'], ['forearm'], ['backpack'], ['Hold the top handle with both hands.', 'Keep your elbows beside your ribs.', 'Lower slowly.'], { start: 10 }),
  h('bag-goodmorning', 'Backpack good morning', 'bag', 'hinge', ['hamstring', 'gluteal'], ['lower-back'], ['backpack'], ['Wear the bag snug on your back.', 'Push your hips back with soft knees.', 'Stop when your hamstrings are tight, then stand tall.']),
  h('prone-y', 'Prone Y raise', 'bodyweight', 'rear delts', ['upper-back', 'deltoids'], ['trapezius', 'lower-back'], [], ['Lie face down with your arms out in a Y, thumbs up.', 'Lift your arms by squeezing your shoulder blades.', 'Hold for two seconds each time.'], { harder: 'prone-pull' }),
  h('prone-pull', 'Prone pulldown', 'bodyweight', 'rear delts', ['upper-back', 'deltoids'], ['trapezius', 'lower-back'], [], ['Lie face down with your chest just off the floor and arms reaching ahead.', 'Pull your elbows down to your ribs like a pulldown.', 'Squeeze your back, then reach out again slowly.']),
  h('towel-curl', 'Towel curl', 'bodyweight', 'biceps', ['biceps'], ['forearm'], [], ['Loop a towel under one foot and stand by a wall.', 'Pull up while your leg pushes back.', 'Fight it both ways, about four seconds each. Count one side.']),
  h('superman', 'Superman', 'bodyweight', 'core', ['lower-back'], ['upper-back', 'gluteal', 'deltoids'], [], ['Lie face down with your arms out in front.', 'Lift your arms, chest and legs a little.', 'Hold for a second, then lower slowly.']),
  h('air-squat', 'Bodyweight squat', 'bodyweight', 'squat', ['quadriceps', 'gluteal'], ['hamstring', 'adductors'], [], ['Feet about shoulder width.', 'Sit down between your hips with your heels flat.', 'Take three seconds down to make it harder.'], { harder: 'reverse-lunge' }),
  h('reverse-lunge', 'Reverse lunge', 'bodyweight', 'squat', ['quadriceps', 'gluteal'], ['hamstring', 'adductors'], [], ['Step straight back and drop your knee toward the floor.', 'Keep your weight on the front foot.', 'Finish one side, then switch. Count one leg.'], { harder: 'split-squat' }),
  h('split-squat', 'Rear-foot split squat', 'bodyweight', 'squat', ['quadriceps', 'gluteal'], ['hamstring', 'adductors'], [EDGE], ['Rest the top of your back foot on the edge.', 'Drop straight down over your front foot.', 'Hold a backpack when it gets easy. Count one leg.']),
  h('step-up', 'Step-up', 'bodyweight', 'quads', ['quadriceps', 'gluteal'], ['hamstring', 'calves'], [['chair', 'bench']], ['Use a chair that does not wobble, against a wall.', 'Put your whole foot on it and stand up tall.', 'Step down slowly. Count one leg.']),
  h('wall-sit', 'Wall sit', 'bodyweight', 'quads', ['quadriceps'], ['gluteal'], [], ['Slide down until your thighs are level.', 'Keep your whole back on the wall.', 'Breathe and hold.'], { kind: 'time', step: 5, start: 25 }),
  h('one-leg-bridge', 'Single-leg glute bridge', 'bodyweight', 'glutes', ['gluteal'], ['hamstring', 'abs'], [], ['Hold one leg out straight.', 'Push through your other heel and lift your hips.', 'Keep your hips level. Count one side.'], { harder: 'hip-thrust' }),
  h('hip-thrust', 'Hip thrust', 'bodyweight', 'glutes', ['gluteal'], ['hamstring'], [['bed', 'bench']], ['Rest your shoulder blades on the edge.', 'Drive your hips up until your body is level.', 'Tuck your chin and pause at the top.']),
  h('calf-floor', 'Standing calf raise', 'bodyweight', 'calves', ['calves'], [], [], ['Touch the wall for balance.', 'Rise as high as you can and pause.', 'Go one leg at a time when it gets easy.']),
  h('chin-up', 'Chin-up', 'bodyweight', 'pulldown', ['upper-back', 'biceps'], ['forearm', 'abs'], ['bar'], ['Palms face you, hands shoulder width.', 'Pull your chest toward the bar.', 'Lower all the way each time.'], { start: 4, harder: 'pull-up' }),
  h('band-press', 'Band chest fly', 'band', 'fly', ['chest'], ['deltoids'], ['bands'], ['Anchor the band behind you at chest height.', 'Bring your hands together with soft elbows.', 'Let them open slowly.']),
  h('band-fly', 'Band rear fly', 'band', 'rear delts', ['deltoids', 'upper-back'], ['trapezius'], ['bands'], ['Anchor the band in front of you.', 'Pull your arms wide and squeeze your shoulder blades.', 'Return slowly.']),
  h('band-upright', 'Band upright row', 'band', 'side delts', ['deltoids'], ['trapezius', 'biceps'], ['bands'], ['Stand on the band.', 'Pull up to mid chest with your elbows leading.', 'Stop lower if your shoulders pinch.']),
  h('band-curl', 'Band curl', 'band', 'biceps', ['biceps'], ['forearm'], ['bands'], ['Stand on the band.', 'Curl with your elbows still.', 'Lower slowly.']),
  h('band-squat', 'Band squat', 'band', 'squat', ['quadriceps', 'gluteal'], ['hamstring'], ['bands'], ['Stand on the band and hold it at your shoulders.', 'Sit down between your hips.', 'Stand up against the pull.']),
  h('climber', 'Mountain climbers', 'bodyweight', 'core', ['abs'], ['obliques', 'deltoids', 'quadriceps'], [], ['Start in a push-up position.', 'Drive one knee in, then switch.', 'Keep your hips low.'], { kind: 'time', step: 5, start: 20 }),
];
EXERCISES.push(...AT_HOME);
for (const x of EXERCISES) {
  if (['db-bench', 'incline-db', 'rear-delt'].includes(x.id)) x.needs = ['dumbbells', 'bench'];
  if (x.id === 'db-row') x.needs = ['dumbbells', EDGE];
  if (x.id === 'pull-up') { x.home = true; x.needs = ['bar']; }
  if (x.id === 'push-up') x.harder = 'decline-pushup';
  // Done at home and in the gym.
  if (['close-pushup', 'chin-up', 'decline-pushup', 'pike-pushup', 'split-squat', 'step-up', 'superman', 'climber'].includes(x.id)) x.homeOnly = false;
}

export const HOME_LABEL: Record<HomeGear, string> = { dumbbells: 'Dumbbells', bench: 'Bench', chair: 'Sturdy chair', bed: 'Bed or couch', backpack: 'Backpack', bands: 'Bands', bar: 'Pull-up bar' };

export const BY_ID: Record<string, Exercise> = Object.fromEntries(EXERCISES.map((x) => [x.id, x]));
const BUILT_IN = EXERCISES.length;
/** Puts the lifter's own exercises next to the built-in ones. Deleted ones stay readable for old workouts. */
export function registerCustom(list: Exercise[]) {
  EXERCISES.length = BUILT_IN;
  list.forEach((x) => { BY_ID[x.id] = x; if (!x.hidden) EXERCISES.push(x); });
}

export const GEAR_LABEL: Record<Gear, string> = {
  dumbbell: 'Dumbbells', barbell: 'Barbell and rack', smith: 'Smith machine', cable: 'Cables',
  machine: 'Weight-stack machines', plates: 'Plate-loaded machines', bodyweight: 'Bodyweight', bag: 'Backpack', band: 'Bands',
};

export const MUSCLE_LABEL: Record<Muscle, string> = {
  chest: 'Chest', 'upper-back': 'Back', trapezius: 'Traps', deltoids: 'Shoulders', biceps: 'Biceps',
  triceps: 'Triceps', forearm: 'Forearms', quadriceps: 'Quads', hamstring: 'Hamstrings', gluteal: 'Glutes',
  calves: 'Calves', adductors: 'Inner thighs', abs: 'Abs', obliques: 'Obliques', 'lower-back': 'Lower back',
};

/** Muscles the weekly target applies to. The rest get enough work indirectly. */
export const TRACKED: Muscle[] = ['chest', 'upper-back', 'deltoids', 'quadriceps', 'hamstring', 'gluteal', 'biceps', 'triceps', 'calves', 'abs'];

/** `pair` joins an exercise to the one after it as a superset. */
export interface Slot { ex: string; sets: number; pair?: boolean }
export const DEFAULT_PLAN: Record<'A' | 'B', Slot[]> = {
  A: [
    { ex: 'db-squat', sets: 3 }, { ex: 'db-bench', sets: 3 }, { ex: 'pulldown', sets: 3 }, { ex: 'db-rdl', sets: 3 },
    { ex: 'lateral', sets: 2 }, { ex: 'curl', sets: 2 }, { ex: 'side-plank', sets: 3 },
  ],
  B: [
    { ex: 'leg-press', sets: 3 }, { ex: 'db-shoulder', sets: 3 }, { ex: 'cable-row', sets: 3 }, { ex: 'incline-db', sets: 3 },
    { ex: 'bridge', sets: 3 }, { ex: 'pushdown', sets: 2 }, { ex: 'reverse-crunch', sets: 3 },
  ],
};

export type Color = 'blue' | 'yellow' | 'red' | 'green' | 'pink' | 'black';
export interface Workout { id: string; name: string; color: Color; slots: Slot[]; warm?: boolean; /** A mobility routine that goes with it, if you chose one. */ mob?: string }
export const DEFAULT_WORKOUTS: Workout[] = [
  { id: 'A', name: 'Workout A', color: 'blue', slots: DEFAULT_PLAN.A },
  { id: 'B', name: 'Workout B', color: 'yellow', slots: DEFAULT_PLAN.B },
];

const pick = (...q: [string, number][]): Slot[] => q.map(([ex, sets]) => ({ ex, sets }));
export const TEMPLATES: { name: string; color: Color; slots: Slot[] }[] = [
  { name: 'Push', color: 'red', slots: pick(['db-bench', 3], ['db-shoulder', 3], ['incline-db', 3], ['lateral', 3], ['pushdown', 3], ['overhead-tri', 2]) },
  { name: 'Pull', color: 'green', slots: pick(['pulldown', 3], ['cable-row', 3], ['db-row', 3], ['rear-delt', 3], ['curl', 3], ['hammer', 2]) },
  { name: 'Legs', color: 'yellow', slots: pick(['leg-press', 3], ['db-rdl', 3], ['leg-ext', 3], ['seated-curl', 3], ['calf-press', 3], ['reverse-crunch', 3]) },
  { name: 'Upper', color: 'blue', slots: pick(['db-bench', 3], ['cable-row', 3], ['db-shoulder', 3], ['pulldown', 3], ['curl', 2], ['pushdown', 2]) },
  { name: 'Lower', color: 'pink', slots: pick(['db-squat', 3], ['db-rdl', 3], ['leg-press', 3], ['seated-curl', 3], ['calf-raise', 3], ['cable-crunch', 3]) },
  { name: 'Arms', color: 'black', slots: pick(['curl', 3], ['pushdown', 3], ['hammer', 3], ['overhead-tri', 3], ['lateral', 3]) },
];

/** With a rack, the big dumbbell lifts have a barbell version for the same muscles. */
const RACK: Record<string, string> = { 'db-squat': 'back-squat', 'db-bench': 'bb-bench', 'db-rdl': 'bb-rdl', 'db-shoulder': 'bb-ohp', 'db-row': 'bb-row' };
/** The same workout with the barbell for its big lifts. Legs without a squat get one instead of the leg press. */
export function racked(slots: Slot[]): Slot[] {
  const have = new Set(slots.map((q) => q.ex)), legs = have.has('leg-press') && have.has('leg-ext') && !slots.some((q) => BY_ID[q.ex]?.pattern === 'squat' && q.ex !== 'leg-press');
  return slots.map((q) => { const to = q.ex === 'leg-press' && legs ? 'back-squat' : RACK[q.ex]; return to && !have.has(to) ? { ...q, ex: to } : q; });
}
