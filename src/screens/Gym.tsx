import { useNavigation } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { BY_ID } from '../data/exercises';
import { startOfWeek } from '../engine';
import { callIt, gymCalled, GYMS, gymSplit, kindAbout, KIND_NAMES, kindDays, kindFor, type Gym } from '../gym';
import { tick } from '../lib/haptic';
import type { Nav } from '../nav';
import { fitTime } from '../plan';
import { addWeek, get, letterOf, set, setSettings, useApp } from '../store';
import { FIELD, useTheme } from '../theme';
import { Btn, Choice, Icon, T, Tap } from '../ui';
import { H, Page, Switch } from './shared';

const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/** Pick your gym, check what it has, and add a split made for it. Nothing you already have changes. */
export function GymScreen() {
  const nav = useNavigation<Nav>(), t = useTheme(), s0 = useMemo(() => get(), []), about = useApp((q) => q.about);
  const start = gymCalled(s0.gymName), gear = s0.settings.gear;
  const [gym, setGym] = useState<Gym | undefined>(start), [rack, setRack] = useState(!!(start?.rack || gear.barbell)), [smith, setSmith] = useState(start ? !!start.smith : !!gear.smith), [floor, setFloor] = useState(s0.settings.floor ?? !!start?.floor), [easy, setEasy] = useState(about?.level === 'new');
  const [kind, setKind] = useState(() => kindFor(s0.split?.filter(Boolean).length ?? 3, s0.workouts.filter((w) => s0.split?.includes(w.id)).map((w) => w.name))), [done, setDone] = useState<'now' | 'monday' | null>(null);
  const choose = (g: Gym) => { tick(); setGym(g); if (g.id === 'other') return; setRack(!!g.rack); setSmith(!!g.smith); setFloor(!!g.floor); };
  const week = useMemo(() => { const r = gymSplit(kind, { gear: { ...gear, barbell: rack, smith }, floor: rack && floor, easy: rack && easy }, undefined, s0.workouts.map((w) => w.name)); return { ...r, workouts: r.workouts.map((w) => ({ ...w, slots: fitTime(w.slots, about?.minutes ?? 0, s0.settings.rest) })) }; }, [kind, rack, smith, floor, easy, gear, s0, about]);
  // Someone who already trained this week can finish it first.
  const mid = !!s0.split && s0.sessions.some((k) => k.start >= startOfWeek());
  const add = (monday: boolean) => {
    setSettings({ gear: { ...get().settings.gear, barbell: rack, smith }, floor: rack && floor, ...(gym?.max ? { gymMax: gym.max } : {}) });
    set({ gymAsked: true, ...(gym && gym.id !== 'other' ? { gymName: callIt(gym) } : {}) });
    addWeek(week, monday); setDone(monday ? 'monday' : 'now');
  };
  const Chip = ({ on, name, press }: { on: boolean; name: string; press: () => void }) => <Tap role="radio" on={on} label={name} onPress={press} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48, paddingHorizontal: 16, borderRadius: 24, backgroundColor: on ? t.ink : t.panel }}>{on && <Icon name="check" size={18} w={3.4} c={t.bg} />}<T w="s" c={on ? t.bg : t.ink}>{name}</T></Tap>;
  if (done) return (
    <Page title={done === 'now' ? 'Your new split is on' : 'It starts Monday'} onBack={() => nav.goBack()}>
      <T size={18}>{done === 'now' ? 'Today already uses it.' : 'This week stays as it is.'} {s0.split ? 'Your old split is still there. Tap its name on the Split page to go back to it.' : 'Your old workouts are still there, and you can change any day on the Split page.'}</T>
      <T size={17} c={t.sub} style={{ marginTop: 12 }}>Lifts you have not done yet start light on purpose. Log one set and the next weight adjusts.</T>
      <Btn title="Go to Today" h={58} bg={t.ink} c={t.bg} style={{ marginTop: 24 }} onPress={() => nav.popToTop()} /><Btn title="See the split" h={54} style={{ marginTop: 10 }} onPress={() => { nav.goBack(); nav.navigate('Split'); }} />
    </Page>
  );
  return (
    <Page title="Where do you train?" onBack={() => nav.goBack()}>
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{GYMS.map((g) => <Chip key={g.id} on={g === gym} name={g.name} press={() => choose(g)} />)}</View>
      {!!gym?.note && <T c={t.sub} style={{ marginTop: 12 }}>{gym.note}</T>}
      {gym && <>
        <H>Check what yours has</H>
        <T c={t.sub} style={{ marginBottom: 6 }}>Clubs differ, so fix anything that is wrong.</T>
        <Switch first label="A rack and a loose barbell" on={rack} onPress={() => setRack(!rack)} />
        {rack && <Switch label="A place to deadlift from the floor" on={floor} onPress={() => setFloor(!floor)} />}
        <Switch label="A Smith machine" on={smith} onPress={() => setSmith(!smith)} />
        {rack && <><T w="b" size={18} style={{ marginTop: 18, marginBottom: 10 }}>Do your big lifts with</T><Choice<string> value={easy ? 'db' : 'bb'} onChange={(v) => setEasy(v === 'db')} options={[{ v: 'bb', t: 'Barbell' }, { v: 'db', t: 'Dumbbells' }]} /></>}
        <H>Your new split</H>
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{KIND_NAMES.map((k) => <Chip key={k} on={k === kind} name={`${k}, ${kindDays(k)} days`} press={() => { tick(); setKind(k); }} />)}</View>
        <T c={t.sub} style={{ marginTop: 12 }}>{kindAbout(kind)}</T>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 14 }}>{week.days.map((id, i) => { const w = week.workouts.find((q) => q.id === id), f = w ? FIELD[w.color] : null; return <View key={i} accessible accessibilityLabel={`${DAY[i]}, ${w?.name ?? 'rest'}`} style={{ flex: 1, alignItems: 'center', gap: 4 }}><View style={{ width: '100%', height: 46, borderRadius: 10, backgroundColor: f?.bg ?? t.panel, alignItems: 'center', justifyContent: 'center' }}>{w && <T w="x" size={24} c={f!.ink}>{letterOf(w.name)}</T>}</View><T size={13} c={t.sub}>{DAY[i]}</T></View>; })}</View>
        {week.workouts.map((w) => <View key={w.id} style={{ marginTop: 22 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 }}><View style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: FIELD[w.color].bg }} /><T w="b" size={20} accessibilityRole="header">{w.name}</T></View>{w.slots.map((q) => { const big = BY_ID[q.ex].size === 'big'; return <View key={q.ex} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 5 }}><T size={17} w={big ? 's' : 'r'} style={{ flex: 1 }}>{BY_ID[q.ex].name}</T><T size={17} c={t.sub}>{q.sets} sets</T></View>; })}</View>)}
        <Btn title={mid ? 'Start it Monday' : 'Use this split'} h={60} bg={t.ink} c={t.bg} style={{ marginTop: 28 }} onPress={() => add(mid)} />
        {mid && <Btn title="Start it today" h={54} style={{ marginTop: 10 }} onPress={() => add(false)} />}
        <T c={t.sub} center style={{ marginTop: 12 }}>{s0.split ? 'Your old split and workouts stay.' : 'Your old workouts stay.'}</T>
      </>}
    </Page>
  );
}
