import { bodyText, inStone, LU, tallText, TU, units } from '../units';
import { HeightStep, WeightStep } from './Weigh';
import { useNavigation } from '@react-navigation/native';
import { Crew } from '../crew/Crew';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { setStatusBarStyle } from 'expo-status-bar';
import { GEAR_LABEL, HOME_LABEL, type Color, type Gear, type HomeGear } from '../data/exercises';
import { MIN_AGE, TOO_YOUNG } from '../age';
import { tick } from '../lib/haptic';
import { BLANK, bigStep, easyDays, fitTime, planFor, type Answers } from '../plan';
import { addSplit, addWeek, get, letterOf, pickSplit, saveWeight, set, setSettings, useApp, pickUnits } from '../store';
import { FIELD, PLATE, useTheme } from '../theme';
import { Btn, Choice, Icon, Pop, Stepper, T, Tap } from '../ui';
import { Field } from './Edit';
import { callIt, gymCalled, GYMS, gymSplit, type Gym } from '../gym';
import { PRESETS, fill } from './Split';

const GYM = (Object.keys(GEAR_LABEL) as Gear[]).filter((g) => !['bodyweight', 'bag', 'band'].includes(g)), ROOM = Object.keys(HOME_LABEL) as HomeGear[];
type Step = 'aim' | 'level' | 'now' | 'days' | 'minutes' | 'place' | 'you' | 'steps' | 'plan';
const STEPS: Step[] = ['aim', 'level', 'now', 'days', 'minutes', 'place', 'you', 'steps', 'plan'];
const ASK: Record<Step, { q: string; sub?: string; c: Color }> = {
  aim: { q: 'What are you training for?', sub: 'Sets your reps, rest and food goal.', c: 'blue' },
  level: { q: 'How long have you been lifting?', sub: 'Sets your first weights.', c: 'red' },
  now: { q: 'How often do you train now?', sub: 'So the plan is a step up, not a leap.', c: 'yellow' },
  days: { q: 'How many days do you want?', sub: 'Picks the split that suits it.', c: 'green' },
  minutes: { q: 'How long is a workout?', sub: 'Decides how many exercises you get.', c: 'pink' },
  place: { q: 'Where do you train?', sub: 'You only get exercises you can really do.', c: 'black' },
  you: { q: 'A bit about you', sub: 'For your first weights and food numbers. It stays on your phone.', c: 'blue' },
  steps: { q: 'How much do you walk?', sub: 'For your calories, until your phone or watch counts them.', c: 'yellow' },
  plan: { q: 'Your plan', c: 'green' },
};
type Opt = { v: string | number; t: string; s?: string };
const OPTS: Partial<Record<Step, Opt[]>> = {
  aim: [{ v: 'strong', t: 'Get stronger', s: 'Lift heavier over time' }, { v: 'muscle', t: 'Build muscle', s: 'Get bigger' }, { v: 'lean', t: 'Lose some fat', s: 'And keep the muscle' }, { v: 'fit', t: 'Stay fit', s: 'Feel good and keep moving' }],
  level: [{ v: 'new', t: 'I am new', s: 'Or only a few months in' }, { v: 'some', t: 'A year or two', s: 'I know the main lifts' }, { v: 'years', t: 'Longer than that', s: 'I know my numbers' }],
  now: [{ v: 0, t: 'Not right now' }, { v: 2, t: 'Once or twice a week' }, { v: 4, t: 'Three or four times' }, { v: 6, t: 'Five or more' }],
  minutes: [{ v: 30, t: 'About 30 minutes' }, { v: 45, t: 'About 45 minutes' }, { v: 60, t: 'About an hour' }, { v: 0, t: 'As long as it takes' }],
  steps: [{ v: 3000, t: 'Mostly sitting', s: 'Under 4,000 steps' }, { v: 5500, t: 'Some walking', s: '4,000 to 7,000' }, { v: 8500, t: 'On my feet a lot', s: '7,000 to 10,000' }, { v: 12000, t: 'All day long', s: 'Over 10,000' }],
};
// Each answer puts a plate on the bar.
const LOAD: [string, number][] = [[PLATE.red, 1], [PLATE.blue, 1], [PLATE.yellow, 0.9], [PLATE.green, 0.8], ['#FFFFFF', 0.66], ['#FF9CC2', 0.56], [PLATE.red, 0.46], [PLATE.steel, 0.38]];
function LoadedBar({ n, ink }: { n: number; ink: string }) {
  return (
    <View accessibilityLabel={`${n} of ${LOAD.length} answered`} style={{ height: 64, flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ position: 'absolute', left: 0, right: 40, height: 7, backgroundColor: ink, opacity: 0.35, borderRadius: 4 }} />
      <View style={{ width: 9, height: 24, borderRadius: 3, backgroundColor: ink, marginLeft: 22, marginRight: 4 }} />
      {LOAD.slice(0, n).map(([c, h], i) => <Pop key={i} by="right" style={{ width: 19, height: 64 * h, borderRadius: 5, marginRight: 3, backgroundColor: c, borderWidth: 2, borderColor: ink }} />)}
    </View>
  );
}

/** The questions a new person gets, one at a time. Every one can be skipped, and the last page shows what was set and why. */
export function SetUp({ onDone }: { onDone: () => void }) {
  const t = useTheme(), i = useSafeAreaInsets(), s = useApp((q) => q.settings), gym = useApp((q) => q.gymName), body = useApp((q) => q.body), old = useApp((q) => q.about), me0 = useApp((q) => q.me);
  const [a, setA] = useState<Answers>(() => ({ ...BLANK, place: get().place, ...old, ...(me0 ? { sex: me0.sex, age: me0.age, cm: me0.cm } : {}), lb: body[body.length - 1]?.lb ?? old?.lb ?? null }));
  const [at, setAt] = useState(0), [touched, setTouched] = useState(!!old), step = STEPS[at], ask = ASK[step], f = FIELD[ask.c], scroll = useRef<React.ComponentRef<typeof ScrollView>>(null), hop = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** The mascots wait until there is a first rank to show. */
  const [first] = useState(() => !get().setUp), asked = useRef(false);
  const [other, setOther] = useState(false), mineGym: Gym | undefined = other ? GYMS.find((g) => g.id === 'other') : gymCalled(gym);
  const pickGym = (g: Gym) => { setOther(g.id === 'other'); if (g.id === 'other') { set({ gymName: 'Gym' }); return; } asked.current = true; set({ gymName: callIt(g) }); setSettings({ gear: { ...get().settings.gear, barbell: !!g.rack, smith: !!g.smith }, floor: !!g.floor, ...(g.max ? { gymMax: g.max } : {}) }); };
  const young = a.age !== null && a.age < MIN_AGE;
  const put = (p: Partial<Answers>) => setA((q) => ({ ...q, ...p }));
  const go = (n: number) => {
    clearTimeout(hop.current);
    if (n < 0) return;
    // Read from the newest answers: this runs right after one was picked.
    if (STEPS[n] === 'days' && !touched) setA((q) => ({ ...q, days: easyDays(q) }));
    // Whoever knows the main lifts most likely trains where there is a rack. It is one tap to turn off on the same page.
    if (STEPS[n] === 'place' && first && !asked.current) { asked.current = true; setA((q) => { if (q.level === 'some' || q.level === 'years') setSettings({ gear: { ...get().settings.gear, barbell: true } }); return q; }); }
    setAt(Math.min(STEPS.length - 1, n)); scroll.current?.scrollTo({ y: 0, animated: false });
  };
  useEffect(() => { setStatusBarStyle(f.ink === '#FFFFFF' ? 'light' : 'dark'); }, [f.ink]);
  useEffect(() => { const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (at === 0) return false; go(at - 1); return true; }); return () => sub.remove(); });
  useEffect(() => () => clearTimeout(hop.current), []);
  // The choice shows for a moment before the next question comes.
  const choose = (v: string | number) => { tick(); put({ [step]: v } as Partial<Answers>); clearTimeout(hop.current); hop.current = setTimeout(() => go(at + 1), 220); };
  const plan = useMemo(() => (step === 'plan' ? planFor(a) : null), [step, a]);
  useApp((q) => q.units);
  // The week as it will be saved: made for the gym, or the starter workouts taking turns at home.
  const strip = useMemo((): ({ letter: string; color: Color } | null)[] => {
    if (!plan) return [];
    if (a.place === 'home' && plan.preset === 'Full body') return PRESETS[0].names.map((n, k) => (n && !(a.days === 2 && k === 4) ? { letter: k === 2 ? 'B' : 'A', color: k === 2 ? 'yellow' : 'blue' } : null));
    const r = gymSplit(plan.preset, { gear: s.gear, floor: !!s.floor, easy: a.level === 'new' }, a.days); return r.days.map((id) => { const w = r.workouts.find((q) => q.id === id); return w ? { letter: letterOf(w.name), color: w.color } : null; });
  }, [plan, a.place, a.days, a.level, s.gear, s.floor]);
  const opts = OPTS[step], blank: Partial<Record<Step, Partial<Answers>>> = { you: { sex: null, age: null, cm: null, lb: null }, steps: { steps: null } };
  const skip = () => { put(blank[step] ?? (opts ? { [step]: null } as Partial<Answers> : {})); go(at + 1); };

  const save = () => {
    const p = planFor(a), first = !get().sessions.length, preset = PRESETS.find((q) => q.name === p.preset)!;
    const mine = get().splits.find((q) => q.name === preset.name);
    const q0 = get(), made = a.place === 'gym' && !mine ? gymSplit(preset.name, { gear: q0.settings.gear, floor: !!q0.settings.floor, easy: a.level === 'new' }, a.days, first ? [] : q0.workouts.map((w) => w.name)) : null;
    if (mine) pickSplit(mine.id); else if (made) addWeek({ ...made, workouts: made.workouts.map((w) => ({ ...w, slots: fitTime(w.slots, a.minutes ?? 0, p.rest) })) }, false); else { const days = fill(preset); addSplit(preset.name, a.days === 2 ? days.map((n, k) => (k === 4 ? null : n)) : days); }
    const week = get().split ?? [];
    if (first) set((q) => ({
      // Starter workouts only stay when the plan uses them, and each one is cut to the time there is. Workouts you already trained with are left alone.
      workouts: (week.includes('*') ? q.workouts : q.workouts.filter((k) => week.includes(k.id))).map((w) => ({ ...w, slots: fitTime(w.slots, a.minutes ?? 0, p.rest) })),
    }));
    setSettings({ big: p.big, small: p.small, rest: p.rest, weeklySets: p.weeklySets, scale: p.scale });
    if (p.me) { set({ me: p.me }); if (a.lb && a.lb !== body[body.length - 1]?.lb) saveWeight(a.lb); }
    set((q) => ({ setUp: true, about: a, place: a.place, homeSet: q.homeSet || a.place === 'home', gymAsked: q.gymAsked || a.place === 'gym', gymName: q.gymName.trim() || 'Gym' }));
    onDone();
  };

  const Chip = ({ on, name, flip }: { on: boolean; name: string; flip: () => void }) => (
    <Tap key={name} role="checkbox" on={on} label={name} onPress={() => { tick(); flip(); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48, paddingHorizontal: 16, borderRadius: 24, backgroundColor: on ? t.ink : t.panel }}>{on && <Icon name="check" size={18} w={3.4} c={t.bg} />}<T w="s" c={on ? t.bg : t.ink}>{name}</T></Tap>
  );
  const Small = ({ children }: { children: string }) => <T w="b" size={18} style={{ marginTop: 24, marginBottom: 10 }}>{children}</T>;
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ backgroundColor: f.bg, paddingTop: i.top + 6, paddingBottom: 18 }}><View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', height: 48, marginLeft: -12 }}>{at > 0 ? <Tap label="Back" onPress={() => go(at - 1)} style={{ width: 48, height: 48, alignItems: 'center' }}><Icon name="back" c={f.ink} /></Tap> : <View style={{ width: 12 }} />}<View style={{ flex: 1 }} />{step !== 'plan' && <Tap label={get().setUp ? 'Close' : 'Skip all of this'} onPress={() => { if (!get().setUp) set({ setUp: true }); onDone(); }} style={{ paddingHorizontal: 6 }}><T w="s" c={f.ink}>{get().setUp ? 'Close' : 'Skip all'}</T></Tap>}</View>
        <LoadedBar n={at} ink={f.ink} />
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}><View style={{ flex: 1 }}><T w="x" size={46} c={f.ink} accessibilityRole="header" style={{ marginTop: 8 }}>{ask.q}</T>
        {ask.sub && <T size={17} c={f.ink} style={{ marginTop: 4 }}>{ask.sub}</T>}</View>{!first && (step === 'place' && a.place === 'home' ? <Crew who="bell" mood="home" on={f.ink === '#FFFFFF' ? 'dark' : 'light'} size={104} /> : <Crew who="bumper" mood={at === 0 ? 'hello' : step === 'plan' ? 'party' : step === 'days' ? 'strong' : 'think'} color={f.bg === FIELD.yellow.bg ? 'blue' : 'yellow'} on={f.ink === '#FFFFFF' ? 'dark' : 'light'} size={104} />)}</View>
        {plan && <View style={{ flexDirection: 'row', gap: 6, marginTop: 12 }}>{strip.map((q, k) => { const c = FIELD[q?.color ?? 'blue']; return <View key={k} style={{ flex: 1, alignItems: 'center', gap: 4 }}><View style={{ width: '100%', height: 46, borderRadius: 10, backgroundColor: q ? c.bg : f.body, borderWidth: q ? 2 : 0, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>{q && <T w="x" size={24} c={c.ink}>{q.letter}</T>}</View><T size={13} c={f.ink}>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][k]}</T></View>; })}</View>}
      </View></View>
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 18, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
        {opts && <View accessibilityRole="radiogroup" style={{ gap: 10 }}>{opts.map((o) => { const on = a[step as keyof Answers] === o.v; return <Tap key={o.v} role="radio" on={on} label={o.s ? `${o.t}. ${o.s}` : o.t} onPress={() => choose(o.v)} style={{ minHeight: 70, borderRadius: 18, paddingHorizontal: 18, paddingVertical: 12, backgroundColor: on ? t.ink : t.panel }}><T w="b" size={20} c={on ? t.bg : t.ink}>{o.t}</T>{o.s && <T size={15} c={on ? t.bg : t.sub}>{o.s}</T>}</Tap>; })}</View>}
        {step === 'days' && <>
          <Choice value={a.days} onChange={(days) => { setTouched(true); put({ days }); }} options={[2, 3, 4, 5, 6].map((v) => ({ v, t: String(v) }))} />
          <T w="b" size={20} style={{ marginTop: 20 }}>{planFor(a).preset}</T><T size={17} style={{ marginTop: 2 }}>{planFor(a).why[0].p}</T>
          <T c={t.sub} style={{ marginTop: 14 }}>{bigStep(a) ? `That is a lot more than now. ${easyDays(a)} is easier to keep up, and you can add days later.` : a.days === easyDays(a) ? 'A good fit for where you are now.' : 'Miss a day and it waits for you.'}</T>
        </>}
        {step === 'place' && <>
          <Choice value={a.place} onChange={(place) => put({ place })} options={[{ v: 'gym', t: 'At a gym' }, { v: 'home', t: 'At home' }]} />
          {a.place === 'gym' && <>
            {Small({ children: 'Which one?' })}
            <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{GYMS.map((g) => Chip({ on: g === mineGym, name: g.name, flip: () => pickGym(g) }))}</View>
            {mineGym?.id === 'other' ? <View style={{ marginTop: 12 }}><Field label="Gym name" value={gym === 'Gym' ? '' : gym} maxLength={14} placeholder="Its name, if you like" onChangeText={(v) => set({ gymName: v || 'Gym' })} /></View> : !!mineGym?.note && <T c={t.sub} style={{ marginTop: 12 }}>{mineGym.note}</T>}
          </>}
          {Small({ children: a.place === 'gym' ? 'What does it have?' : 'What do you have there?' })}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{a.place === 'gym' ? GYM.map((g) => Chip({ on: !!s.gear[g], name: GEAR_LABEL[g], flip: () => setSettings({ gear: { ...s.gear, [g]: !s.gear[g] } }) })).concat(s.gear.barbell ? [Chip({ on: !!s.floor, name: 'Deadlift spot', flip: () => setSettings({ floor: !s.floor }) })] : []) : ROOM.map((g) => Chip({ on: s.home[g], name: HOME_LABEL[g], flip: () => setSettings({ home: { ...s.home, [g]: !s.home[g] } }) }))}</View>
          <T c={t.sub} style={{ marginTop: 12 }}>{mineGym && mineGym.id !== 'other' ? 'Clubs differ, so fix anything that is wrong.' : 'Not sure? Leave it. You can swap any exercise later.'}</T>
        </>}
        {step === 'you' && <>
          <T w="b" size={18} style={{ marginBottom: 10 }}>The formulas differ for</T>
          <Choice<string> value={a.sex ?? ''} onChange={(v) => put({ sex: v as 'm' | 'f' })} options={[{ v: 'm', t: 'Men' }, { v: 'f', t: 'Women' }]} style={{ marginBottom: 20 }} />
          <Choice<string> value={LU() === 'kg' ? 'kg' : 'lb'} onChange={(v) => pickUnits(v === 'kg' ? { lift: 'kg', body: 'kg', tall: units().tall === 'ft' && units().far === 'mi' ? 'ft' : 'cm' } : { lift: 'lb', body: 'lb', tall: 'ft' })} options={[{ v: 'lb', t: 'Pounds' }, { v: 'kg', t: 'Kilos' }]} style={{ marginBottom: 20 }} />
          <View style={{ flexDirection: 'row', gap: 16 }}>
            <View style={{ flex: 1 }}><T c={t.sub} center>Age</T><Stepper label="Age" type value={a.age ?? 20} step={1} min={MIN_AGE} max={100} big={50} onChange={(age) => put({ age })} /></View>
            <View style={{ flex: 1 }}><T c={t.sub} center>{inStone() ? `Weight, ${bodyText(Math.round(a.lb ?? 160))}` : 'Weight'}</T><WeightStep lb={a.lb ?? 160} big={50} onChange={(lb) => put({ lb })} /></View>
          </View>
          {young && <T w="b" accessibilityLiveRegion="polite" style={{ marginTop: 12 }}>{TOO_YOUNG}</T>}
          <View style={{ marginTop: 18 }}><T c={t.sub} center>{TU() === 'cm' ? 'Height' : `Height, ${tallText(a.cm ?? 170)}`}</T><HeightStep cm={a.cm ?? 170} big={50} onChange={(cm) => put({ cm })} /></View>
          <T size={15} c={t.sub} style={{ marginTop: 16 }}>Rough numbers are fine. Skip this and everything still works, just without a calorie target. If you are pregnant, have a health condition, or counting food stresses you out, skipping it is a good idea.</T>
        </>}
        {plan && <>
          {plan.why.map((w, k) => <View key={w.h} style={{ flexDirection: 'row', gap: 14, paddingVertical: 14, borderTopWidth: k ? 1 : 0, borderColor: t.line }}><Icon name={w.icon} size={26} w={2.8} c={t.ink} /><View style={{ flex: 1 }}><T w="b" size={19}>{w.h}</T><T c={t.sub} style={{ marginTop: 2 }}>{w.p}</T></View></View>)}
          <T size={15} c={t.sub} style={{ borderTopWidth: 1, borderColor: t.line, paddingTop: 14 }}>These are suggestions, not medical advice. You can change all of it, or answer again, in Settings.</T>
        </>}
      </ScrollView>
      <View style={{ padding: 16, paddingBottom: i.bottom + 10, borderTopWidth: 1, borderColor: t.line, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
        {step === 'plan' ? <Btn title="Use this plan" h={62} bg={t.ink} c={t.bg} onPress={save} />
          : opts ? <Btn title={a[step as keyof Answers] === null ? 'Skip' : 'Next'} h={54} {...(a[step as keyof Answers] === null ? { bg: 'transparent', c: t.sub } : { bg: t.ink, c: t.bg })} onPress={() => (a[step as keyof Answers] === null ? skip() : go(at + 1))} />
          : <View style={{ flexDirection: 'row', gap: 10 }}>{step === 'you' && <Btn title="Skip" h={58} onPress={skip} />}<Btn title="Next" h={58} style={{ flex: 1 }} bg={t.ink} c={t.bg} disabled={step === 'you' && (!a.sex || young)} onPress={() => { if (step === 'you') put({ age: a.age ?? 20, lb: a.lb ?? 160, cm: a.cm ?? 170 }); go(at + 1); }} /></View>}
      </View>
    </View>
  );
}
/** The same questions again, from Settings. */
export function SetUpScreen() { const nav = useNavigation(); return <SetUp onDone={() => nav.goBack()} />; }
