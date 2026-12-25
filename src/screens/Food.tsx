import { body, bodyDiff, bodyText, BU, inStone, tallText, TU } from '../units';
import { HeightStep, WeightDial } from './Weigh';
import { useNavigation } from '@react-navigation/native';
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { estimate, KINDS, type Kind } from '../data/guess';
import { Cloth, DinnerPlate, FoodPic, Pic, MACRO, MiniPlate } from '../Plate';
import { Ruler } from '../Ruler';
import { activity, averageSteps, bmi, dayKey, floorFor, FOODS, ideas, mealNow, search, target, weightNow, withOwn, type Food as Item, type Me, type Meal, type Pick } from '../food';
import { MIN_AGE, TOO_YOUNG } from '../age';
import { lasted } from '../engine';
import { CARDIO } from '../health';
import { tick } from '../lib/haptic';
import type { Nav } from '../nav';
import { get, set, setSteps, totals, useApp, saveWeight } from '../store';
import { F, FIELD, useTheme } from '../theme';
import { Bar, Btn, Choice, Icon, Sheet, Stepper, T, Tap, shortDate } from '../ui';
import { Field } from './Edit';
import { Brands, CopyDay, foods, Mine, OwnNumbers, Recipe, TypeIn, Weeks } from './FoodMore';
import { addFood, MEALS, Portion } from './FoodParts';
import { H, IconTap, Roof } from './shared';

const n0 = (n: number) => Math.round(n).toLocaleString('en-CA');
/** Today's target and best-guess weight, kept in step with food, steps and lifting. */
export function useBody() {
  const s = useApp((q) => q);
  return useMemo(() => {
    const eaten = Object.fromEntries(Object.entries(s.food).sort(([a], [b]) => (a < b ? -1 : 1)).slice(-40).map(([k, v]) => [k, v.reduce((a, q) => a + q.kcal, 0)]));
    const weights = s.body.map((b) => ({ t: b.t, lb: b.lb })), did = s.sessions.filter((q) => q.start > Date.now() - 7 * 86400000).reduce((a, q) => a + Math.min(120, lasted(q) / 60000), 0) + s.cardio.filter((q) => q.t > Date.now() - 7 * 86400000).reduce((a, q) => a + Math.min(180, q.min) * CARDIO[q.kind].x, 0);
    // Until there are a few workouts to go by, it counts on the week that was planned.
    const mins = s.about && s.sessions.length < 3 ? Math.max(did, s.about.days * (s.about.minutes || 60)) : did;
    const plan = (lb?: number) => (s.me && lb ? target({ me: s.me, lb, steps: s.steps, usual: s.about?.steps, liftMinutes: mins, eaten, weights }) : null);
    const now = weightNow(weights, eaten, plan(weights[weights.length - 1]?.lb)?.burn ?? null);
    const auto = plan(now?.lb), floor = s.me && now && auto ? floorFor(s.me, now.lb, auto.burn) : 1500;
    return { goal: auto && s.ownGoal ? withOwn(auto, s.ownGoal, floor) : auto, auto, floor, now };
  }, [s.ownGoal, s.me, s.about, s.sessions, s.food, s.steps, s.body, s.cardio]);
}
export { saveWeight };

function Setup({ onDone }: { onDone: () => void }) {
  const t = useTheme(); const me = useApp((s) => s.me), body = useApp((s) => s.body);
  const [step, setStep] = useState(0), [sex, setSex] = useState<Me['sex']>(me?.sex ?? 'm'), [age, setAge] = useState(me?.age ?? 20), [cm, setCm] = useState(me?.cm ?? get().healthCm ?? 178), [lb, setLb] = useState(body[body.length - 1]?.lb ?? 170), [goal, setGoal] = useState<Me['goal']>(me?.goal ?? 'keep');
  const light = bmi(cm, lb) < 18.5, minor = age < 18, young = age < MIN_AGE;
  const save = () => { set({ me: { sex, age, cm, goal: light && goal === 'lose' ? 'keep' : goal } }); if (body[body.length - 1]?.lb !== lb) saveWeight(lb); onDone(); };
  const last = minor ? 1 : 2;
  return (
    <>
      <View style={{ flexDirection: 'row', gap: 6, marginBottom: 18 }}>{Array.from({ length: last + 1 }, (_, i) => <View key={i} style={{ flex: 1 }}><Bar value={i <= step ? 1 : 0} h={6} color={t.ink} bg={t.panel} /></View>)}</View>
      {step === 0 && <>
        <T w="x" size={40} center style={{ marginBottom: 10 }}>What do you weigh right now?</T>
        <WeightDial lb={lb} onChange={setLb} span={60} />
        <T c={t.sub} center style={{ marginTop: 14 }}>A rough number is fine. The app estimates between weigh-ins and asks again about once a week.</T>
      </>}
      {step === 1 && <>
        <T w="x" size={40} center style={{ marginBottom: 14 }}>How tall, and how old?</T>
        <View style={{ flexDirection: 'row', gap: 16 }}><View style={{ flex: 1 }}><T center c={t.sub}>{TU() === 'cm' ? 'Height' : tallText(cm)}</T><HeightStep cm={cm} onChange={setCm} /></View><View style={{ flex: 1 }}><T center c={t.sub}>Age</T><Stepper label="Age" value={age} step={1} min={MIN_AGE} max={100} onChange={setAge} /></View></View>
        <T c={t.sub} style={{ marginTop: 18, marginBottom: 8 }}>The formula differs for</T><Choice value={sex} onChange={setSex} options={[{ v: 'm', t: 'Men' }, { v: 'f', t: 'Women' }]} />
        {young && <T w="b" style={{ marginTop: 16 }}>{TOO_YOUNG}</T>}
        {minor && <T style={{ marginTop: 16 }}>Calorie targets here are for adults. You can still track steps and water. For food, talk to a doctor or dietitian.</T>}
      </>}
      {step === 2 && <>
        <T w="x" size={40} center style={{ marginBottom: 14 }}>Where do you want to go?</T>
        {([['lose', 'Lose slowly', `Up to ${BU() === 'kg' ? 'half a kilo' : 'a pound'} a week, keeping your strength`], ['keep', 'Stay where I am', 'Hold this weight while you get stronger'], ['gain', 'Gain slowly', 'A little extra to build muscle']] as [Me['goal'], string, string][]).map(([v, a, b]) => { const on = goal === v; return <Tap key={v} role="radio" on={on} onPress={() => { tick(); setGoal(v); }} style={{ backgroundColor: on ? t.ink : t.panel, borderRadius: 18, padding: 18, marginBottom: 10 }}><T w="b" size={19} c={on ? t.bg : t.ink}>{a}</T><T size={15} c={on ? t.bg : t.sub}>{b}</T></Tap>; })}
        {light && goal === 'lose' && <T style={{ marginTop: 6 }}>Your weight is already on the low side for your height, so this will aim to hold it steady.</T>}
        <T size={14} c={t.sub} style={{ marginTop: 10 }}>These are estimates for healthy adults. If you are pregnant, have a health condition, or counting food stresses you out, skip this and ask a doctor or dietitian.</T>
      </>}
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>{step > 0 && <Btn title="Back" onPress={() => setStep(step - 1)} />}<Btn title={step === last ? 'Set the table' : 'Next'} style={{ flex: 1 }} bg={t.ink} c={t.bg} disabled={step > 0 && young} onPress={() => (step === last ? save() : setStep(step + 1))} /></View>
    </>
  );
}

export function FoodScreen() {
  const nav = useNavigation<Nav>(); const t = useTheme(); const ins = useSafeAreaInsets(); const win = useWindowDimensions(); const f = FIELD.green;
  const s = useApp((q) => q), { goal, now, floor } = useBody();
  const [back, setBack] = useState(0), [sheet, setSheet] = useState<'add' | 'me' | 'why' | 'steps' | 'weigh' | 'type' | 'guess' | 'own' | 'recipe' | 'copy' | 'mine' | 'weeks' | null>(null), [kind, setKind] = useState<Kind | null>(null), [grams, setGrams] = useState(150), [weighed, setWeighed] = useState(false), [meal, setMeal] = useState<Meal>(mealNow()), [q, setQ] = useState(''), [msg, setMsg] = useState(''), [chosen, setChosen] = useState<Pick | null>(null), [edit, setEdit] = useState<Item | null>(null);
  const [walk, setWalk] = useState(6000), [lb, setLb] = useState(170), [seed, setSeed] = useState(0), [h, setH] = useState(500);
  const W = Math.min(win.width, 600), key = dayKey(Date.now() - back * 86400000), list = s.food[key] ?? NONE, sum = totals(s, key), cups = s.water[key] ?? 0, steps = s.steps[key], avg = averageSteps(s.steps), minor = !!s.me && s.me.age < 18;
  const guess = kind ? estimate(kind, grams, weighed) : null;
  const left = goal ? goal.kcal - sum.kcal : 0;
  const recent = useMemo(() => { const seen = new Map<string, Pick>(); Object.keys(s.food).sort().slice(-14).forEach((k) => s.food[k].forEach(({ id: _i, meal: _m, ...x }) => { seen.delete(x.name); seen.set(x.name, x); })); return [...seen.values()].reverse().slice(0, 9); }, [s.food]);
  const found = useMemo(() => (q.trim() ? search(q, [...s.myFoods, ...Object.values(s.scanned), ...FOODS], foods()) : []), [q, s.myFoods, s.scanned]);
  const fit = useMemo(() => (goal && back === 0 ? ideas(left, Math.max(0, goal.protein[0] - sum.p), seed) : []), [goal, left, sum.p, seed, back]);
  const openAdd = (m: Meal) => { setMeal(m); setQ(''); setSheet('add'); };
  const due = back === 0 && now && now.days >= 7;
  const drop = (id: string) => set((o) => ({ food: { ...o.food, [key]: (o.food[key] ?? []).filter((x) => x.id !== id) } }));
  const pickOff = (x: Pick) => { setSheet(null); setTimeout(() => setChosen(x), 320); };
  const dayText = back === 0 ? 'Today' : back === 1 ? 'Yesterday' : new Date(Date.now() - back * 86400000).toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' });
  const Card = ({ x }: { x: Pick }) => <Tap label={`${x.name}, ${x.kcal} calories`} onPress={() => setChosen(x)} style={{ width: (W - 60) / 3, backgroundColor: t.panel, borderRadius: 18, alignItems: 'center', paddingVertical: 12, paddingHorizontal: 6, gap: 4 }}><FoodPic name={x.name} size={50} /><T w="s" size={14} center numberOfLines={2} style={{ minHeight: 38 }}>{x.name.replace(/, .*/, '')}</T><T size={13} c={t.sub}>{x.kcal} kcal</T></Tap>;

  return (<>
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
      <View onLayout={(e) => setH(e.nativeEvent.layout.height)} style={{ backgroundColor: f.bg, paddingTop: ins.top + 14, paddingBottom: 22, overflow: 'hidden' }}>
        <Cloth w={win.width} h={h} dark={f.body} />
        <View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          {goal ? <>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
              <View style={{ flex: 1 }}><T w="x" size={76} c={f.ink} accessibilityRole="header" style={{ letterSpacing: -1 }}>{n0(Math.abs(left))}</T><T w="b" size={17} c={f.ink} style={{ marginTop: -4 }}>{left >= 0 ? `calories left ${back ? '' : 'today'}`.trim() : 'over, fine once in a while'}</T></View>
              <Tap onPress={() => setSheet('why')} style={{ paddingLeft: 12 }}><T w="s" size={15} c={f.ink}>{goal.own ? `Your ${n0(goal.kcal)}` : `Why ${n0(goal.kcal)}?`}</T></Tap>
            </View>
            {s.foodList ? <View style={{ marginTop: 14 }}><Bar value={sum.kcal / goal.kcal} h={16} color={f.btn} bg={f.body} /><View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}><T w="b" size={17} c={f.ink}>{n0(sum.kcal)} eaten</T><T w="b" size={17} c={f.ink}>of {n0(goal.kcal)}</T></View></View> : <View style={{ marginTop: 14 }}><DinnerPlate size={Math.min(290, W - 104)} items={list} goal={goal.kcal} onPick={(x) => setEdit(x as Item)} />{!list.length && <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}><T w="x" size={30} c="#5A5E66">Empty plate</T><T size={15} c="#5A5E66">What did you have?</T></View>}</View>}
          </> : <>
            <T w="x" size={64} c={f.ink} accessibilityRole="header">{minor ? 'Move and drink' : 'Set the table'}</T>
            <T size={17} c={f.ink} style={{ marginTop: 6, marginBottom: 16, maxWidth: 330 }}>{minor ? 'Calorie targets are for adults, so this page keeps to steps and water.' : 'Three quick questions, then your plate fills up as you eat.'}</T>
            {!minor && <DinnerPlate size={230} items={TASTER} goal={1500} />}
          </>}
          {!minor && <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>{goal ? <><Btn title="Add food" icon="plus" bg={f.btn} c={f.btnInk} h={60} style={{ flex: 1.4 }} onPress={() => openAdd(mealNow())} /><Btn title="Scan" icon="scan" bg="#101114" c="#FFFFFF" h={60} style={{ flex: 1 }} onPress={() => nav.navigate('Scan', { day: key, meal: mealNow() })} /></> : <Btn title="Start" bg={f.btn} c={f.btnInk} h={60} style={{ flex: 1 }} onPress={() => setSheet('me')} />}</View>}
          {goal && <Choice style={{ marginTop: 12 }} value={s.foodList ? 1 : 0} onChange={(v) => set({ foodList: !!v })} bg={f.body} ink={f.ink} fill={f.btn} fillInk={f.btnInk} options={[{ v: 0, t: 'Plate' }, { v: 1, t: 'Just numbers' }]} />}
        </View>
      </View>
      <View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
        {goal && <>
          <View style={{ flexDirection: 'row', gap: 14, marginTop: 20 }}>{([['Protein', sum.p, goal.protein[0] === goal.protein[1] ? `of ${goal.protein[0]}` : `${goal.protein[0]} to ${goal.protein[1]}`, goal.protein[0], MACRO.p], ['Carbs', sum.c, `about ${goal.carbs}`, goal.carbs, MACRO.c], ['Fat', sum.f, `about ${goal.fat}`, goal.fat, MACRO.f]] as [string, number, string, number, string][]).map(([k, v, of, to, c]) => <View key={k} style={{ flex: 1 }}><T w="b" size={15}>{k}</T><T w="x" size={42}>{v}<T w="s" size={15} c={t.sub}> g</T></T><Bar value={v / to} h={8} color={c} bg={t.panel} /><T size={13} c={t.sub} style={{ marginTop: 4 }}>{of}</T></View>)}</View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 24 }}>{Array.from({ length: 7 }, (_, i) => 6 - i).map((d) => { const at = new Date(Date.now() - d * 86400000), k = totals(s, dayKey(at.getTime())).kcal, on = d === back; return <Tap key={d} role="radio" on={on} label={`${at.toLocaleDateString('en-CA', { weekday: 'long' })}, ${k} calories`} onPress={() => setBack(d)} style={{ alignItems: 'center', gap: 4 }}><MiniPlate size={42} share={k / goal.kcal} ink={t.green} track={t.line} fill={on ? t.ink : t.bg} /><T size={14} w={on ? 'b' : 'r'} c={on ? t.ink : t.sub}>{d ? at.toLocaleDateString('en-CA', { weekday: 'short' }).slice(0, 3) : 'Today'}</T></Tap>; })}</View>
        </>}

        {goal && <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 18, backgroundColor: t.panel, borderRadius: 16 }}><Tap label="The day before" onPress={() => setBack(back + 1)} style={{ width: 56, height: 52, alignItems: 'center' }}><Icon name="back" /></Tap><Tap label={`${dayText}. See your weeks`} onPress={() => setSheet('weeks')} style={{ flex: 1, height: 52, alignItems: 'center' }}><T w="b" size={17}>{dayText}</T></Tap><Tap label="The day after" disabled={!back} onPress={() => setBack(Math.max(0, back - 1))} style={{ width: 56, height: 52, alignItems: 'center' }}><Icon name="next" /></Tap></View>}
        {goal && <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}><Btn title="Your weeks" icon="chart" h={50} style={{ flex: 1 }} onPress={() => setSheet('weeks')} /><Btn title="Copy a day" icon="repeat" h={50} style={{ flex: 1 }} onPress={() => setSheet('copy')} /></View>}

        {now && !minor && (
          <Tap label="Weigh in" onPress={() => { setLb(now.lb); setSheet('weigh'); }} style={{ backgroundColor: due ? '#FFC400' : t.panel, borderRadius: 22, padding: 18, marginTop: 22, flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}><T w="b" size={17} c={due ? '#101114' : t.ink}>{due ? 'What do you weigh now?' : now.guess ? 'Your weight, estimated' : 'Your weight today'}</T><T w="x" size={50} c={due ? '#101114' : t.ink}>{inStone() ? bodyText(now.lb) : body(now.lb).toFixed(1)}{!inStone() && <T w="s" size={17} c={due ? '#101114' : t.sub}> {BU()}</T>}</T><T size={14} c={due ? '#101114' : t.sub}>{now.guess ? `A guess since you weighed in on ${shortDate(now.from)}` : 'Weighed in today'}</T></View>
            <View style={{ backgroundColor: due ? '#101114' : t.bg, borderRadius: 14, paddingHorizontal: 16, height: 48, justifyContent: 'center' }}><T w="b" c={due ? '#FFFFFF' : t.ink}>Weigh in</T></View>
          </Tap>
        )}

        {fit.length > 0 && !s.foodList && <>
          <H right={<Tap label="Different ideas" onPress={() => setSeed(seed + 1)} style={{ width: 44, alignItems: 'flex-end' }}><Icon name="repeat" size={22} c={t.sub} /></Tap>}>What would fit</H>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 12, paddingHorizontal: 20 }}>
            {fit.map((x) => { const nm = x.items.map((i) => i.name.replace(/^2 large /, '').replace(/(, .*| breast| thigh| plain| medium)$/, '')).map((v, k) => (k ? v.toLowerCase() : v)).join(', '); return (
              <View key={nm} style={{ width: 216, backgroundColor: t.panel, borderRadius: 22, padding: 16, justifyContent: 'space-between' }}>
                <View><View style={{ flexDirection: 'row', marginBottom: 10 }}>{x.items.map((i, k) => <View key={i.name} style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: '#FFFFFF', borderWidth: 3, borderColor: '#E9EBF0', alignItems: 'center', justifyContent: 'center', marginLeft: k ? -12 : 0 }}><FoodPic name={i.name} size={38} /></View>)}</View><T w="b" size={16}>{nm}</T><T size={14} c={t.sub} style={{ marginBottom: 12 }}>{x.kcal} kcal, {x.p} g protein</T></View>
                <Btn title="Add it" h={44} bg={t.bg} c={t.ink} onPress={() => x.items.forEach((i) => addFood(key, mealNow(), i))} />
              </View>); })}
          </ScrollView>
        </>}

        {goal && MEALS.map((m) => { const l = list.filter((x) => (x.meal ?? 'snack') === m.v), k = l.reduce((a, x) => a + x.kcal, 0); return (
          <View key={m.v}>
            <H right={<Tap label={`Add to ${m.t.toLowerCase()}`} onPress={() => openAdd(m.v)} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.panel, alignItems: 'center' }}><Icon name="plus" size={20} /></Tap>}>{m.t + (k ? `, ${n0(k)}` : '')}</H>
            {l.map((x, i) => <Tap key={x.id} label={`Change ${x.name}`} onPress={() => setEdit(x)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderColor: t.line }}><FoodPic name={x.name} size={46} /><View style={{ flex: 1 }}><T w="b" size={16}>{x.name}</T><T size={14} c={t.sub}>{x.g ? `${x.g} g, ` : ''}{s.foodList ? `P ${x.p}${x.c !== undefined ? `, C ${x.c}` : ''}${x.f !== undefined ? `, F ${x.f}` : ''}` : `${x.p} g protein`}</T></View><T w="x" size={28}>{x.kcal}</T></Tap>)}
            {l.length > 1 && !s.usual.some((u) => u.items.map((i) => i.name).join() === l.map((i) => i.name).join()) && <Tap onPress={() => { tick(); set({ usual: [{ id: `u${Date.now()}`, name: `Usual ${m.t.toLowerCase()}`, items: l.map(({ id: _i, meal: _m, ...x }) => x) }, ...s.usual] }); }}><T w="s" size={15} c={t.blue}>Save as a usual meal</T></Tap>}
          </View>); })}

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 28 }}>
          <Tap label="Steps" onPress={() => { setWalk(steps ?? avg ?? 6000); setMsg(''); setSheet('steps'); }} style={{ flex: 1, backgroundColor: '#FFC400', borderRadius: 22, padding: 16, justifyContent: 'space-between' }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Icon name="steps" size={20} c="#101114" /><T w="b" c="#101114">Steps</T></View><T w="x" size={48} c="#101114" style={{ marginTop: 10 }}>{steps ? n0(steps) : 'Add'}</T><T size={14} c="#101114">{avg ? `${n0(avg)} a day lately. ${activity(avg)}.` : !s.health.on ? 'Connect or type them in' : 'Type them in'}</T></Tap>
          <View style={{ flex: 1, backgroundColor: '#2E6BFF', borderRadius: 22, padding: 16, overflow: 'hidden' }}>
            <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: `${Math.min(100, cups * 12.5)}%`, backgroundColor: '#0B49F5' }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Icon name="drop" size={20} c="#FFFFFF" /><T w="b" c="#FFFFFF">Water</T></View><T w="x" size={48} c="#FFFFFF" style={{ marginTop: 10 }}>{cups}<T size={16} c="#FFFFFF"> {cups === 1 ? 'cup' : 'cups'}</T></T>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>{([-1, 1] as const).map((d) => <Tap key={d} label={d > 0 ? 'One more cup' : 'One less cup'} onPress={() => { tick(); set((o) => ({ water: { ...o.water, [key]: Math.max(0, cups + d) } })); }} style={{ flex: 1, height: 44, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center' }}><Icon name={d > 0 ? 'plus' : 'minus'} size={20} c="#FFFFFF" /></Tap>)}</View>
          </View>
        </View>
        {s.me && <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}><Btn title="My details" h={50} style={{ flex: 1 }} onPress={() => setSheet('me')} />{goal && <Btn title={goal.own ? 'My numbers' : 'Set my own'} h={50} style={{ flex: 1 }} onPress={() => setSheet('own')} />}</View>}
      </View>

      <Sheet open={sheet === 'me'} onClose={() => setSheet(null)} title="About you"><Setup onDone={() => setSheet(null)} /></Sheet>
      <Sheet open={sheet === 'weigh'} onClose={() => setSheet(null)} title="Weigh in"><WeightDial key={sheet ?? ''} lb={lb} onChange={setLb} /><T c={t.sub} center style={{ marginTop: 14 }}>Mornings, before eating, give the steadiest numbers. {BU() === 'kg' ? 'A kilo' : 'A pound or two'} of wobble is only water.</T><Btn title="Save" bg={t.ink} c={t.bg} style={{ marginTop: 18 }} onPress={() => { saveWeight(lb); setSheet(null); }} /></Sheet>
      <Sheet open={sheet === 'add'} onClose={() => setSheet(null)} title="Add food">
        <Choice value={meal} onChange={setMeal} options={MEALS} />
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}><View style={{ flex: 1 }}><Field label="Search food" value={q} onChangeText={setQ} placeholder={`Search 4,791 foods`} /></View><Tap label="Scan a barcode" onPress={() => { setSheet(null); nav.navigate('Scan', { day: key, meal }); }} style={{ width: 52, height: 52, borderRadius: 12, backgroundColor: t.ink, alignItems: 'center' }}><Icon name="scan" c={t.bg} /></Tap></View>
        <Tap label="No label? Estimate it" onPress={() => { setKind(null); setSheet('guess'); }} style={{ backgroundColor: '#FFC400', borderRadius: 18, paddingVertical: 12, paddingLeft: 12, paddingRight: 16, marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}><View style={{ flexDirection: 'row' }}><FoodPic name="curry" size={42} /><View style={{ marginLeft: -12 }}><FoodPic name="rice" size={42} /></View></View><View style={{ flex: 1 }}><T w="b" size={17} c="#101114">No label? Estimate it</T><T size={14} c="#101114">By weight, or by eye</T></View><Icon name="next" c="#101114" /></Tap>
        {q.trim() ? <View style={{ marginTop: 10 }}>{found.map((x, i) => <Tap key={x.name + i} label={`${x.name}, ${x.kcal} calories`} onPress={() => setChosen(x)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 7, borderTopWidth: i ? 1 : 0, borderColor: t.line }}><FoodPic name={x.name} size={42} /><View style={{ flex: 1 }}><T w="s" size={16}>{x.name}</T><T size={14} c={t.sub}>{x.g ? `${x.g} g, ` : ''}{x.p} g protein</T></View><T w="x" size={26}>{x.kcal}</T></Tap>)}{!found.length && <T c={t.sub} style={{ marginVertical: 14 }}>Nothing on the phone matches.</T>}<Brands q={q.trim()} onPick={setChosen} /></View> : <>
          {s.usual.length > 0 && <><T w="b" size={18} style={{ marginTop: 20, marginBottom: 8 }}>Your usuals</T>{s.usual.map((u) => <View key={u.id} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: t.panel, borderRadius: 18, paddingLeft: 12, marginBottom: 8 }}><Tap label={`Add ${u.name}`} onPress={() => { u.items.forEach((i) => addFood(key, meal, i)); setSheet(null); }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 66 }}><View style={{ flexDirection: 'row' }}>{u.items.slice(0, 3).map((i, k) => <View key={k} style={{ marginLeft: k ? -10 : 0 }}><FoodPic name={i.name} size={36} /></View>)}</View><View style={{ flex: 1 }}><T w="b">{u.name}</T><T size={14} c={t.sub}>{u.items.reduce((a, i) => a + i.kcal, 0)} kcal, {u.items.length} foods</T></View></Tap><IconTap name="close" c={t.sub} label={`Forget ${u.name}`} onPress={() => set({ usual: s.usual.filter((k) => k !== u) })} /></View>)}</>}
          {recent.length > 0 && <><T w="b" size={18} style={{ marginTop: 20, marginBottom: 8 }}>Lately</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{recent.map((x) => <Card key={x.name} x={x} />)}</View></>}
          <T w="b" size={18} style={{ marginTop: 20, marginBottom: 8 }}>Everyday food</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{[...s.myFoods, ...FOODS].map((x) => <Card key={x.name} x={x} />)}</View>
        </>}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}><Btn title="Type it in" icon="pencil" style={{ flex: 1 }} onPress={() => setSheet('type')} /><Btn title="Recipe" icon="food" style={{ flex: 1 }} onPress={() => setSheet('recipe')} /></View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}><Btn title="My foods" h={50} style={{ flex: 1 }} onPress={() => setSheet('mine')} /><Btn title="Copy a day" h={50} style={{ flex: 1 }} onPress={() => setSheet('copy')} /></View>
        <T size={14} c={t.sub} style={{ marginTop: 12 }}>Typical values, rounded. Go with the label when you have it.</T>
      </Sheet>
      <Sheet open={sheet === 'guess'} onClose={() => (kind ? setKind(null) : setSheet(null))} title={kind ? kind.name : 'What does it look most like?'}>
        {!kind ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{KINDS.map((x) => <Tap key={x.name} label={x.name} onPress={() => { tick(); setKind(x); setGrams(x.sizes[1]); }} style={{ width: (W - 60) / 3, backgroundColor: t.panel, borderRadius: 18, alignItems: 'center', paddingVertical: 12, paddingHorizontal: 6, gap: 4 }}><Pic icon={x.icon} size={54} /><T w="s" size={14} center numberOfLines={2} style={{ minHeight: 38 }}>{x.name}</T></Tap>)}</View> : guess && <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}><View style={{ width: 112, height: 112, borderRadius: 56, backgroundColor: '#FFFFFF', borderWidth: 7, borderColor: '#E9EBF0', alignItems: 'center', justifyContent: 'center' }}><Pic icon={kind.icon} size={68} /></View><View style={{ flex: 1 }}><T size={15} c={t.sub}>About</T><T w="x" size={72}>{n0(guess.kcal >= 50 ? Math.round(guess.kcal / 10) * 10 : guess.kcal)}</T><T w="b" size={15}>Likely {n0(guess.low)} to {n0(guess.high)}</T></View></View>
          <T size={15} c={t.sub} style={{ marginTop: 10 }}>{guess.p} g protein, {guess.c} g carbs, {guess.f} g fat</T>
          <Choice style={{ marginTop: 16 }} value={weighed ? 1 : 0} onChange={(v) => setWeighed(!!v)} options={[{ v: 0, t: 'By eye' }, { v: 1, t: 'I weighed it' }]} />
          {weighed ? <View style={{ marginTop: 14 }}><View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', backgroundColor: t.panel, borderRadius: 18, height: 92 }}><TextInput accessibilityLabel="Weight in grams" keyboardType="number-pad" selectTextOnFocus maxLength={4} value={grams ? String(grams) : ''} onChangeText={(v) => setGrams(Math.min(2000, Number(v.replace(/\D/g, '')) || 0))} style={{ fontFamily: F.x, fontSize: 68, color: t.ink, width: 150, textAlign: 'right', padding: 0 }} /><T w="s" size={22} c={t.sub} style={{ width: 60, marginLeft: 6 }}>g</T></View><T size={14} c={t.sub} center style={{ marginTop: 8 }}>Weigh it cooked, without the plate.</T></View>
            : <View style={{ gap: 8, marginTop: 12 }}>{kind.sizes.map((g, i) => { const on = g === grams; return <Tap key={g} role="radio" on={on} onPress={() => { tick(); setGrams(g); }} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: on ? t.ink : t.panel, borderRadius: 16, paddingHorizontal: 14, minHeight: 60, gap: 12 }}><View style={{ width: 46, alignItems: 'center' }}><Pic icon={kind.icon} size={24 + i * 11} /></View><T w="b" size={17} c={on ? t.bg : t.ink} style={{ flex: 1 }}>{kind.look[i]}</T><T size={14} c={on ? t.bg : t.sub}>about {g} g</T></Tap>; })}</View>}
          <Btn title="Put it on the plate" bg={t.ink} c={t.bg} h={60} style={{ marginTop: 16 }} onPress={() => { if (!grams) return; addFood(key, meal, { name: kind.name, g: grams, kcal: guess.kcal >= 50 ? Math.round(guess.kcal / 10) * 10 : guess.kcal, p: guess.p, c: guess.c, f: guess.f, per: kind.per }); setSheet(null); setKind(null); }} />
          <T size={14} c={t.sub} style={{ marginTop: 12 }}>{weighed ? 'The range is there because recipes differ, mostly in oil.' : 'Eyeballing is usually off by a bit. A cheap kitchen scale tightens the range.'}</T>
        </>}
      </Sheet>
      <Sheet open={sheet === 'type'} onClose={() => setSheet(null)} title="Type it in"><TypeIn day={key} meal={meal} onDone={() => setSheet(null)} /></Sheet>
      <Sheet open={sheet === 'recipe'} onClose={() => setSheet(null)} title="Your recipe"><Recipe day={key} meal={meal} onDone={() => setSheet(null)} /></Sheet>
      <Sheet open={sheet === 'copy'} onClose={() => setSheet(null)} title={`Copy to ${back ? dayText : 'today'}`}><CopyDay day={key} onDone={() => setSheet(null)} /></Sheet>
      <Sheet open={sheet === 'mine'} onClose={() => setSheet(null)} title="My foods"><Mine onPick={pickOff} /></Sheet>
      <Sheet open={sheet === 'own'} onClose={() => setSheet(null)} title="My own numbers">{goal && <OwnNumbers goal={goal} floor={floor} onDone={() => setSheet(null)} />}</Sheet>
      <Sheet open={sheet === 'weeks'} onClose={() => setSheet(null)} title="Your weeks">{goal && <Weeks goal={goal} onDay={(d) => { setBack(d); setSheet(null); }} />}</Sheet>
      <Portion food={chosen} meal={meal} onClose={() => setChosen(null)} onAdd={(x, m) => { addFood(key, m, x); setChosen(null); setSheet(null); }} />
      <Portion food={edit} meal={edit?.meal ?? 'snack'} verb="Save" onClose={() => setEdit(null)} onAdd={(x, m) => { const id = edit!.id; set((o) => ({ food: { ...o.food, [key]: o.food[key].map((k) => (k.id === id ? { ...x, id, meal: m } : k)) } })); setEdit(null); }} extra={<Btn title="Take it off the plate" c={t.red} h={50} style={{ marginTop: 10 }} onPress={() => { drop(edit!.id); setEdit(null); }} />} />
      <Sheet open={sheet === 'why'} onClose={() => setSheet(null)} title="Where the number comes from">
        {goal && <>{goal.own && <T w="b" style={{ marginBottom: 10 }}>You set {n0(goal.kcal)} yourself. For comparison, this is what the app thinks you burn.</T>}
          {([['Resting, all day', goal.rest], ['Everyday moving', Math.round(goal.rest * 0.2)], [`Walking, ${n0(goal.steps)} steps a day`, goal.fromSteps], ['Lifting, averaged over the week', goal.fromLifting]] as [string, number][]).map(([a, b], i) => <View key={a} style={{ paddingVertical: 9, borderTopWidth: i ? 1 : 0, borderColor: t.line }}><View style={{ flexDirection: 'row', marginBottom: 6 }}><T style={{ flex: 1 }}>{a}</T><T w="b">{n0(b)}</T></View><Bar value={b / goal.burn} h={8} color={t.green} bg={t.panel} /></View>)}
          <View style={{ flexDirection: 'row', paddingVertical: 13, borderTopWidth: 2, borderColor: t.ink }}><T w="b" style={{ flex: 1 }}>You burn about</T><T w="b">{n0(goal.burn)}</T></View>
          <View style={{ flexDirection: 'row', paddingBottom: 13 }}><T w="b" style={{ flex: 1 }}>{goal.own ? 'Your own target' : goal.goal === 'lose' ? 'Target to lose slowly' : goal.goal === 'gain' ? 'Target to gain slowly' : 'Target to stay the same'}</T><T w="b" c={t.green}>{n0(goal.kcal)}</T></View>
          {Math.abs(goal.pace) > 0.05 && <T>That is roughly {bodyDiff(goal.pace)} a week {goal.pace < 0 ? 'down' : 'up'}.</T>}{!!goal.note && <T style={{ marginTop: 8 }}>{goal.note}</T>}
          <T style={{ marginTop: 10 }}>{goal.learned ? 'Your own food and weight log has been mixed in, so this is tuned to you.' : 'Log food for two weeks and weigh in a few times, and it starts learning from what actually happens to your weight.'}</T>
          {!goal.stepsKnown && <T style={{ marginTop: 8 }}>{s.about?.steps ? `No steps yet, so it uses the ${n0(s.about.steps)} a day you told it.` : 'No steps yet, so it assumes 6,000 a day.'}</T>}
          <T size={14} c={t.sub} style={{ marginTop: 14 }}>Estimates can be off by a few hundred calories. If you feel run down, eat more.</T><Btn title={goal.own ? 'Change my numbers' : 'Use my own numbers'} h={50} style={{ marginTop: 14 }} onPress={() => setSheet('own')} />
        </>}
      </Sheet>
      <Sheet open={sheet === 'steps'} onClose={() => setSheet(null)} title="Steps">
        <T style={{ marginBottom: 12 }}>{s.health.on ? 'Your steps come in from Health Connect by themselves.' : 'Connect Google Fit, Fitbit, Samsung Health or a watch and your steps fill in by themselves.'}</T><Btn title={s.health.on ? 'Health settings' : 'Connect health data'} bg={t.ink} c={t.bg} icon="heart" onPress={() => { setSheet(null); nav.navigate('Health'); }} />
        <T c={t.sub} center style={{ marginTop: 20 }}>Or set them by hand</T><Stepper label="Steps" value={walk} step={250} max={80000} big={54} onChange={setWalk} /><Btn title="Save steps" style={{ marginTop: 14 }} onPress={() => { setSteps({ [key]: walk }); setSheet(null); }} />
      </Sheet>
    </ScrollView>
    <Roof bg={f.bg} c={f.ink} />
  </>);
}
const NONE: Item[] = [];
const TASTER: Item[] = ['Chicken breast, cooked', 'White rice, cooked, 1 cup', 'Mixed vegetables, 1 cup', '2 large eggs', 'Banana'].map((n, i) => ({ ...FOODS.find((f) => f.name === n)!, id: `t${i}` }));
