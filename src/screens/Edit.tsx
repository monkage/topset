import { kiloStep, lift, LU, unlift } from '../units';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';
import { BY_ID, GEAR_LABEL, MUSCLE_LABEL, racked, TEMPLATES, type Color, type Exercise, type Gear, type Muscle, type Pattern, type Slot } from '../data/exercises';
import type { Nav, Routes } from '../nav';
import { get, nextWorkout, patchWorkout, routinesOf, saveCustom, set, setSettings, useApp } from '../store';
import { F, FIELD, MOB, PLATE, useTheme } from '../theme';
import { BodyMap, Btn, Choice, Icon, Sheet, Stepper, T, Tap, Thumb, fillFor } from '../ui';
import { H, IconTap, Page, Switch, shade } from './shared';

export function Field({ label, ...p }: TextInputProps & { label: string }) {
  const t = useTheme();
  return <TextInput {...p} accessibilityLabel={label} placeholderTextColor={t.sub} style={[{ backgroundColor: t.panel, borderRadius: 12, paddingHorizontal: 14, height: 52, fontFamily: F.s, fontSize: 18, color: t.ink }, p.multiline && { height: 92, paddingTop: 12, textAlignVertical: 'top', fontFamily: F.r, fontSize: 17 }, p.style]} />;
}
const newId = (p: string) => `${p}${Date.now().toString(36)}`;

const SPLITS: { name: string; days: string; names: string[] }[] = [{ name: 'Push, pull, legs', days: '3 or 6 days a week', names: ['Push', 'Pull', 'Legs'] }, { name: 'Upper and lower', days: '2 or 4 days a week', names: ['Upper', 'Lower'] }];
/** Every workout you have, in the order they come round. */
export function WorkoutList() {
  const nav = useNavigation<Nav>(); const t = useTheme(); const list = useApp((s) => s.workouts), sessions = useApp((s) => s.sessions), next = useApp((s) => nextWorkout(s).id);
  const move = (i: number, d: number) => { const l = [...list]; [l[i], l[i + d]] = [l[i + d], l[i]]; set({ workouts: l }); };
  return (
    <Page title="Your workouts" onBack={() => nav.goBack()}>
      <T style={{ marginBottom: 14 }}>They come up in this order, then start again. A split puts them on days instead.</T>
      <Btn title="Plan your split" icon="grid" style={{ marginBottom: 14 }} onPress={() => nav.navigate('Split')} />
      <View style={{ gap: 12 }}>{list.map((w, i) => { const f = FIELD[w.color], n = sessions.filter((q) => q.day === w.id).length, sh = shade(w.slots.map((q) => q.ex), f.worked, f.helped); return (
        <View key={w.id} style={{ backgroundColor: f.bg, borderRadius: 24, overflow: 'hidden' }}>
          <Tap label={`Open ${w.name}`} onPress={() => nav.navigate('Edit', { id: w.id })} style={{ flexDirection: 'row', paddingLeft: 18, paddingRight: 8, paddingTop: 14 }}>
            <View style={{ flex: 1 }}><T w="x" size={w.name.length > 11 ? 34 : 48} c={f.ink}>{w.name}</T><T w="b" size={16} c={f.ink}>{w.slots.length} exercises</T><T size={15} c={f.ink}>{w.id === next ? 'Up next' : n ? `Done ${n} ${n === 1 ? 'time' : 'times'}` : 'Not done yet'}</T></View>
            <BodyMap side="front" height={136} fills={sh} base={f.body} /><View style={{ marginLeft: -14 }}><BodyMap side="back" height={136} fills={sh} base={f.body} /></View>
          </Tap>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingBottom: 6 }}>
            <Tap onPress={() => nav.navigate('Edit', { id: w.id })} label={`Edit ${w.name}`} style={{ paddingHorizontal: 10 }}><T w="b" c={f.ink}>Edit</T></Tap><View style={{ flex: 1 }} />
            <Tap label={`Move ${w.name} up`} disabled={i === 0} onPress={() => move(i, -1)} style={{ width: 44, alignItems: 'center' }}><Icon name="up" c={f.ink} /></Tap><Tap label={`Move ${w.name} down`} disabled={i === list.length - 1} onPress={() => move(i, 1)} style={{ width: 44, alignItems: 'center' }}><Icon name="down" c={f.ink} /></Tap>
          </View>
        </View>); })}</View>
      <Btn title="New workout" icon="plus" bg={t.ink} c={t.bg} h={60} style={{ marginTop: 14 }} onPress={() => nav.navigate('New')} />
    </Page>
  );
}

export function NewWorkout() {
  const nav = useNavigation<Nav>(); const t = useTheme(); const list = useApp((s) => s.workouts);
  const make = (name: string, color: Color, slots: Slot[]) => {
    const id = newId('k'); set({ workouts: [...get().workouts, { id, name, color, slots: slots.map((q) => ({ ...q })) }] }); nav.replace('Edit', { id });
  };
  const [pick, setPick] = useState<number | null>(null), [keep, setKeep] = useState<string[]>([]);
  const made = (i: number) => (get().settings.gear.barbell ? { ...TEMPLATES[i], slots: racked(TEMPLATES[i].slots) } : TEMPLATES[i]), tpl = pick === null ? null : made(pick), pf = FIELD[tpl?.color ?? 'blue'];
  const free = (Object.keys(FIELD) as Color[]).find((c) => !list.some((w) => w.color === c)) ?? 'blue';
  return (
    <Page title="New workout" onBack={() => nav.goBack()}>
      <T w="b" size={21} style={{ marginBottom: 8 }}>A whole split</T>
      {SPLITS.map((p) => <Tap key={p.name} label={`Add ${p.name}`} onPress={() => { const now = get().workouts; set({ workouts: [...now, ...p.names.map((n, i) => { const q = TEMPLATES.find((k) => k.name === n)!; return { id: `${newId('k')}${i}`, name: q.name, color: q.color, slots: (get().settings.gear.barbell ? racked(q.slots) : q.slots).map((k) => ({ ...k })) }; })] }); nav.popTo('Workouts'); }} style={{ backgroundColor: t.panel, borderRadius: 20, padding: 16, marginBottom: 10, flexDirection: 'row', alignItems: 'center' }}><View style={{ flex: 1 }}><T w="b" size={18}>{p.name}</T><T size={15} c={t.sub}>{p.days}</T></View><View style={{ flexDirection: 'row' }}>{p.names.map((n, i) => <View key={n} style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 3, borderColor: t.panel, marginLeft: i ? -10 : 0, backgroundColor: FIELD[TEMPLATES.find((k) => k.name === n)!.color].bg }} />)}</View></Tap>)}
      <T w="b" size={21} style={{ marginTop: 16, marginBottom: 8 }}>Just one</T>
      <View style={{ gap: 12 }}>
        {TEMPLATES.map((q, i) => { const f = FIELD[q.color]; return (
          <Tap key={q.name} label={`${q.name}, ${q.slots.length} exercises`} onPress={() => { setKeep(made(i).slots.map((k) => k.ex)); setPick(i); }} style={{ backgroundColor: f.bg, borderRadius: 20, paddingLeft: 18, paddingRight: 6, height: 124, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' }}>
            <View style={{ flex: 1 }}><T w="x" size={40} c={f.ink}>{q.name}</T><T size={15} c={f.ink} numberOfLines={2}>{q.slots.slice(0, 3).map((k) => BY_ID[k.ex].name).join(', ')} and {q.slots.length - 3} more</T></View>
            <BodyMap side="front" height={112} fills={shade(q.slots.map((k) => k.ex), f.worked, f.helped)} base={f.body} /><View style={{ marginLeft: -12 }}><BodyMap side="back" height={112} fills={shade(q.slots.map((k) => k.ex), f.worked, f.helped)} base={f.body} /></View>
          </Tap>); })}
      </View>
      <Btn title="Start empty" icon="plus" style={{ marginTop: 14 }} onPress={() => make('My workout', free, [])} />
      <Sheet open={!!tpl} onClose={() => setPick(null)} title={tpl?.name ?? ''}>{tpl && <>
        <View style={{ backgroundColor: pf.bg, borderRadius: 20, paddingVertical: 10, flexDirection: 'row', justifyContent: 'center' }}><BodyMap side="front" height={150} fills={shade(keep, pf.worked, pf.helped)} base={pf.body} /><BodyMap side="back" height={150} fills={shade(keep, pf.worked, pf.helped)} base={pf.body} /></View>
        <T c={t.sub} style={{ marginTop: 12, marginBottom: 4 }}>Untick what you do not want. You can add your own next.</T>
        {tpl.slots.map((k, i) => { const on = keep.includes(k.ex); return <Tap key={k.ex} role="checkbox" on={on} label={BY_ID[k.ex].name} onPress={() => setKeep(on ? keep.filter((x) => x !== k.ex) : [...keep, k.ex])} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderColor: t.line }}><Thumb id={k.ex} size={54} /><View style={{ flex: 1 }}><T w="b" size={17} c={on ? t.ink : t.sub}>{BY_ID[k.ex].name}</T><T size={15} c={t.sub}>{k.sets} sets</T></View><View style={{ width: 30, height: 30, borderRadius: 15, borderWidth: on ? 0 : 2.5, borderColor: t.sub, backgroundColor: on ? t.green : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on && <Icon name="check" size={18} c={t.bg} w={3.4} />}</View></Tap>; })}
        <Btn title={`Make ${tpl.name} with ${keep.length}`} bg={pf.bg} c={pf.ink} style={{ marginTop: 16 }} onPress={() => { setPick(null); make(tpl.name, tpl.color, tpl.slots.filter((k) => keep.includes(k.ex))); }} />
      </>}</Sheet>
    </Page>
  );
}

export function EditWorkout() {
  const nav = useNavigation<Nav>(); const t = useTheme(); const { id } = useRoute<RouteProp<Routes, 'Edit'>>().params;
  const w = useApp((s) => s.workouts).find((q) => q.id === id), count = useApp((s) => s.workouts.length), mine = useApp((s) => s.routines), routines = useMemo(() => routinesOf(mine), [mine]);
  const [ask, setAsk] = useState(false), gear = useApp((s) => s.settings.gear);
  const fills = useMemo(() => (w ? shade(w.slots.map((q) => q.ex), FIELD[w.color].worked, FIELD[w.color].helped) : {}), [w]);
  if (!w) return null;
  const f = FIELD[w.color], list = w.slots;
  const put = (slots: Slot[]) => patchWorkout(id, { slots });
  const at = (i: number, p: Partial<Slot>) => put(list.map((k, j) => (j === i ? { ...k, ...p } : k)));
  const move = (i: number, d: number) => { const l = [...list]; [l[i], l[i + d]] = [l[i + d], l[i]]; put(l); };
  return (
    <Page title="Edit workout" onBack={() => nav.goBack()}>
      <Field label="Workout name" value={w.name} maxLength={24} onChangeText={(name) => patchWorkout(id, { name })} onBlur={() => { if (!w.name.trim()) patchWorkout(id, { name: 'My workout' }); }} placeholder="Push day, leg day, anything" />
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 }}>
        {(Object.keys(FIELD) as Color[]).map((c) => <Tap key={c} role="radio" on={c === w.color} label={c} onPress={() => patchWorkout(id, { color: c })} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: FIELD[c].bg, alignItems: 'center' }}>{c === w.color && <Icon name="check" c={FIELD[c].ink} w={3.4} size={24} />}</Tap>)}
      </View>
      <View style={{ backgroundColor: f.bg, borderRadius: 20, marginTop: 16, paddingVertical: 12, flexDirection: 'row', justifyContent: 'center' }}><BodyMap side="front" height={190} fills={fills} base={f.body} /><BodyMap side="back" height={190} fills={fills} base={f.body} /></View>
      <T size={15} c={t.sub} style={{ marginTop: 8 }}>The body map fills in from the exercises you pick.</T>
      <H>Exercises</H>
      {list.map((q, i) => { const n = BY_ID[q.ex].name; return (
        <View key={q.ex} style={{ borderTopWidth: i ? 1 : 0, borderColor: t.line, paddingVertical: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Thumb id={q.ex} /><View style={{ flex: 1 }}><T w="b" size={17}>{n}</T><T c={t.sub} size={15}>{q.sets} {q.sets === 1 ? 'set' : 'sets'}</T></View>
            <IconTap name="minus" label={`Fewer sets of ${n}`} onPress={() => at(i, { sets: Math.max(1, q.sets - 1) })} /><IconTap name="plus" label={`More sets of ${n}`} onPress={() => at(i, { sets: Math.min(8, q.sets + 1) })} />
          </View>
          {!gear[BY_ID[q.ex].gear] && !BY_ID[q.ex].homeOnly && <View style={{ marginLeft: 78, marginTop: 4 }}><T size={15} c={t.red}>{`Turned off for your gym: ${GEAR_LABEL[BY_ID[q.ex].gear].toLowerCase()}. Your workout uses something else instead.`}</T><Tap label={`My gym has it, ${n}`} onPress={() => setSettings({ gear: { ...get().settings.gear, [BY_ID[q.ex].gear]: true } })} style={{ alignItems: 'flex-start' }}><T w="s" c={t.blue}>My gym has it</T></Tap></View>}
          <View style={{ flexDirection: 'row', marginLeft: 66 }}>
            <Tap label={`Replace ${n}`} onPress={() => nav.navigate('Add', { id, swap: i })} style={{ paddingHorizontal: 12 }}><T w="s" c={t.blue}>Replace</T></Tap>
            <Tap label={`Remove ${n}`} onPress={() => put(list.filter((_, j) => j !== i))} style={{ paddingHorizontal: 12 }}><T w="s" c={t.red}>Remove</T></Tap>
            <View style={{ flex: 1 }} />
            <Tap label={`Move ${n} up`} disabled={i === 0} onPress={() => move(i, -1)} style={{ width: 44, alignItems: 'center' }}><Icon name="up" size={20} /></Tap>
            <Tap label={`Move ${n} down`} disabled={i === list.length - 1} onPress={() => move(i, 1)} style={{ width: 44, alignItems: 'center' }}><Icon name="down" size={20} /></Tap>
          </View>
          {i < list.length - 1 && (
            <Tap role="switch" on={!!q.pair} label={`Superset ${n} with the next exercise`} onPress={() => at(i, { pair: !q.pair })} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 8, marginLeft: 78 }}>
              <Icon name="link" size={18} c={q.pair ? t.green : t.sub} /><T w={q.pair ? 'b' : 'r'} size={15} c={q.pair ? t.green : t.sub}>{q.pair ? 'Superset with the next one' : 'Pair with the next one'}</T>
            </Tap>
          )}
        </View>); })}
      <Btn title="Add exercise" icon="plus" style={{ marginTop: 10 }} onPress={() => nav.navigate('Add', { id })} />
      <H>Options</H>
      <Switch first label="Suggest a warm-up" on={w.warm !== false} onPress={() => patchWorkout(id, { warm: w.warm === false })} />
      <T size={17} style={{ marginTop: 14, marginBottom: 8 }}>Mobility with this workout</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{[{ id: '', name: 'None' }, ...routines].map((r) => { const on = (w.mob ?? '') === r.id; return <Tap key={r.id} role="radio" on={on} label={r.name} onPress={() => patchWorkout(id, { mob: r.id || undefined })} style={{ paddingHorizontal: 14, borderRadius: 22, backgroundColor: on ? (r.id ? MOB.bg : t.ink) : t.panel }}><T w="s" size={15} c={on ? (r.id ? MOB.ink : t.bg) : t.ink}>{r.name}</T></Tap>; })}</View>
      <Btn title="Make a copy" icon="repeat" h={50} style={{ marginTop: 14 }} onPress={() => { const k = newId('k'); set({ workouts: [...get().workouts, { ...w, id: k, name: `${w.name} 2`.slice(0, 24) }] }); nav.replace('Edit', { id: k }); }} />
      <Btn title="Delete workout" icon="trash" h={50} c={t.red} disabled={count < 2} style={{ marginTop: 10 }} onPress={() => setAsk(true)} />
      <Sheet open={ask} onClose={() => setAsk(false)} title={`Delete ${w.name}?`}><T style={{ marginBottom: 16 }}>Past sessions of it stay in your history.</T><Btn title="Delete workout" bg={PLATE.red} onPress={() => { setAsk(false); nav.goBack(); set((s) => ({ workouts: s.workouts.filter((q) => q.id !== id), split: s.split?.map((v) => (v === id ? null : v)) ?? null, splits: s.splits.map((q) => ({ ...q, days: q.days.map((v) => (v === id ? null : v)) })) })); }} /></Sheet>
    </Page>
  );
}

const HOME: Record<Muscle, Pattern> = { chest: 'press', 'upper-back': 'row', trapezius: 'row', deltoids: 'overhead', biceps: 'biceps', triceps: 'triceps', forearm: 'biceps', quadriceps: 'squat', hamstring: 'hinge', gluteal: 'glutes', calves: 'calves', adductors: 'squat', abs: 'core', obliques: 'core', 'lower-back': 'hinge' };
export function CreateExercise() {
  const nav = useNavigation<Nav>(); const t = useTheme(); const { id } = useRoute<RouteProp<Routes, 'Create'>>().params ?? {};
  const old: Exercise | undefined = id ? BY_ID[id] : undefined;
  const [name, setName] = useState(old?.name ?? ''), [gear, setGear] = useState<Gear>(old?.gear ?? 'machine'), [kind, setKind] = useState<Exercise['kind']>(old?.kind ?? 'weight');
  const [size, setSize] = useState<Exercise['size']>(old?.size ?? 'big'), [start, setStart] = useState(old?.start ?? (LU() === 'kg' ? unlift(10) : 20)), [main, setMain] = useState<Muscle[]>(old?.main ?? []), [also, setAlso] = useState<Muscle[]>(old?.also ?? []), [cues, setCues] = useState(old?.cues.join('\n') ?? '');
  const fills = useMemo(() => fillFor(main, also, t.dark ? '#7FA0FF' : PLATE.blue, t.dark ? '#4C64AD' : '#9DB5FF'), [main, also, t.dark]);
  const tap = (m: Muscle) => { if (main.includes(m)) { setMain(main.filter((q) => q !== m)); setAlso([...also, m]); } else if (also.includes(m)) setAlso(also.filter((q) => q !== m)); else setMain([...main, m]); };
  const step = gear === 'plates' ? 10 : 5;
  const save = () => {
    saveCustom({ id: old?.id ?? newId('my-'), name: name.trim(), gear, kind, size, main, also, step: kind === 'weight' ? step : 1, start: kind === 'weight' ? start : 10, pattern: old?.pattern ?? HOME[main[0]], home: gear === 'dumbbell' || gear === 'bodyweight', cues: cues.split('\n').map((q) => q.trim()).filter(Boolean) });
    nav.goBack();
  };
  const ok = !!name.trim() && main.length > 0;
  const base = t.dark ? '#6B7079' : '#B9BEC7';
  return (
    <Page title={old ? 'Edit exercise' : 'New exercise'} onBack={() => nav.goBack()}>
      <Field label="Exercise name" value={name} onChangeText={setName} maxLength={40} placeholder="Name" />
      <H>Muscles</H>
      <T c={t.sub} style={{ marginBottom: 10 }}>Tap once for a muscle it works, twice for one that helps.</T>
      <View style={{ flexDirection: 'row', justifyContent: 'center', backgroundColor: t.panel, borderRadius: 20, paddingVertical: 14 }}><BodyMap side="front" height={250} base={base} fills={fills} onPress={tap} /><BodyMap side="back" height={250} base={base} fills={fills} onPress={tap} /></View>
      <T style={{ marginTop: 10 }}>{main.length ? `Works ${main.map((m) => MUSCLE_LABEL[m].toLowerCase()).join(', ')}${also.length ? `. Helps ${also.map((m) => MUSCLE_LABEL[m].toLowerCase()).join(', ')}` : ''}.` : 'Nothing picked yet.'}</T>
      <H>What you use</H>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{(Object.keys(GEAR_LABEL) as Gear[]).filter((g) => g !== 'bag' && g !== 'band').map((g) => <Tap key={g} role="radio" on={g === gear} onPress={() => setGear(g)} style={{ paddingHorizontal: 14, borderRadius: 12, backgroundColor: g === gear ? t.ink : t.panel }}><T w="s" size={15} c={g === gear ? t.bg : t.ink}>{GEAR_LABEL[g]}</T></Tap>)}</View>
      <H>What you log</H>
      <Choice value={kind} onChange={setKind} options={[{ v: 'weight', t: 'Weight, reps' }, { v: 'reps', t: 'Reps' }, { v: 'time', t: 'Seconds' }]} />
      {kind === 'weight' && <><T c={t.sub} style={{ marginTop: 16, marginBottom: 8 }}>Rep range</T><Choice value={size} onChange={setSize} options={[{ v: 'big', t: 'Main lift' }, { v: 'small', t: 'Smaller lift' }]} /><T c={t.sub} style={{ marginTop: 16 }} center>Starting weight</T><Stepper label="Starting weight" unit={LU()} value={lift(start)} step={LU() === 'kg' ? kiloStep(gear, step) : step} min={1} max={600} big={48} type onChange={(n) => setStart(unlift(n))} /></>}
      <H>Form notes</H>
      <Field label="Form notes, one per line" multiline value={cues} onChangeText={setCues} placeholder="One tip per line" />
      <Btn title="Save exercise" bg={t.ink} c={t.bg} disabled={!ok} style={{ marginTop: 20 }} onPress={save} />
      {!ok && <T size={15} c={t.sub} style={{ marginTop: 8 }}>Give it a name and at least one muscle.</T>}
      {old && <Btn title="Delete exercise" icon="trash" c={t.red} h={50} style={{ marginTop: 10 }} onPress={() => { saveCustom({ ...old, hidden: true }); set((s) => ({ workouts: s.workouts.map((w) => ({ ...w, slots: w.slots.filter((q) => q.ex !== old.id) })) })); nav.popToTop(); }} />}
    </Page>
  );
}
