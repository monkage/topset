import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import React, { useMemo, useRef, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BY_ID, EXERCISES, GEAR_LABEL, MUSCLE_LABEL, type Muscle } from '../data/exercises';
import { available, swapsFor } from '../engine';
import type { Nav, Routes } from '../nav';
import { patchWorkout, useApp } from '../store';
import { F, FIELD, MOB, PLATE, useTheme } from '../theme';
import { BodyMap, Btn, Choice, Icon, T, Tap } from '../ui';
import { MobilityHub } from './Mobility';
import { ExRow, Page, useGrow, Roof } from './shared';

function Browser({ onPick, only, hero, top }: { onPick: (id: string) => void; only?: string[]; hero?: boolean; top?: React.ReactNode }) {
  const ins = useSafeAreaInsets(), hf = FIELD.pink;
  const t = useTheme(); const nav = useNavigation<Nav>();
  const settings = useApp((s) => s.settings), place = useApp((s) => s.place);
  useApp((s) => s.custom);
  const [m, setM] = useState<Muscle | null>(null), [q, setQ] = useState(''), [all, setAll] = useState(false);
  const fills = useMemo(() => (m ? { [m]: PLATE.blue } : {}), [m]);
  const list = EXERCISES.filter((x) => (!only || only.includes(x.id)) && (all || available(x, settings, place) || available(x, settings, place === 'gym' ? 'home' : 'gym')) && (!m || x.main.includes(m) || x.also.includes(m)) && `${x.name} ${x.pattern} ${x.main.map((k) => MUSCLE_LABEL[k]).join(' ')}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => (m ? Number(b.main.includes(m)) - Number(a.main.includes(m)) : 0) || Number(b.id.startsWith('my-')) - Number(a.id.startsWith('my-')));
  const base = t.dark ? '#6B7079' : '#B9BEC7', shown = useGrow(list.length);
  const rest = (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48 }}>
        <T size={16} style={{ flex: 1 }} c={m ? t.ink : t.sub} w={m ? 'b' : 'r'}>{m ? MUSCLE_LABEL[m] : 'Tap a muscle to see what trains it.'}</T>
        {m && <Tap onPress={() => setM(null)}><T w="s" c={t.blue}>Show all</T></Tap>}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: t.panel, borderRadius: 12, paddingHorizontal: 14, height: 50 }}>
        <Icon name="search" size={20} c={t.sub} />
        <TextInput value={q} onChangeText={setQ} placeholder="Search" placeholderTextColor={t.sub} accessibilityLabel="Search exercises" style={{ flex: 1, fontFamily: F.r, fontSize: 17, color: t.ink, height: 50 }} />
      </View>
      <Tap role="checkbox" on={all} onPress={() => setAll(!all)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, justifyContent: 'flex-start', minHeight: 50 }}>
        <View style={{ width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: all ? t.ink : t.sub, backgroundColor: all ? t.ink : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{all && <Icon name="check" size={16} c={t.bg} w={3.4} />}</View>
        <T size={16}>Include gear I do not have</T>
      </Tap>
      {list.slice(0, shown).map((x, i) => <ExRow key={x.id} id={x.id} first={i === 0} onPress={() => onPick(x.id)} sub={m && !x.main.includes(m) ? `Helps ${MUSCLE_LABEL[m].toLowerCase()}, ${GEAR_LABEL[x.gear].toLowerCase()}` : undefined} right={<Icon name="next" size={20} c={t.sub} />} />)}
      <Btn title="Make your own exercise" icon="plus" style={{ marginTop: 16 }} onPress={() => nav.navigate('Create', {})} />
      {!list.length && <T c={t.sub} style={{ paddingVertical: 24 }}>Nothing matches. Clear the search or include gear you do not have.</T>}
    </>
  );
  if (hero) return (<>
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={{ backgroundColor: hf.bg, paddingTop: ins.top + 10, paddingBottom: 14 }}><View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
        {top}<T w="x" size={64} c={hf.ink} accessibilityRole="header" style={{ marginTop: 6 }}>{m ? MUSCLE_LABEL[m] : 'Pick a muscle'}</T><T w="b" size={17} c={hf.ink}>{list.length} {list.length === 1 ? 'exercise' : 'exercises'}</T>
        <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 8 }}><BodyMap side="front" height={300} base={hf.body} fills={m ? { [m]: hf.worked } : {}} onPress={(x) => setM(m === x ? null : x)} /><BodyMap side="back" height={300} base={hf.body} fills={m ? { [m]: hf.worked } : {}} onPress={(x) => setM(m === x ? null : x)} /></View>
      </View></View>
      <View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>{rest}</View>
    </ScrollView>
    <Roof bg={hf.bg} c={hf.ink} />
  </>);
  return (
    <>
      <View style={{ flexDirection: 'row', justifyContent: 'center', backgroundColor: t.panel, borderRadius: 20, paddingVertical: 14 }}>
        <BodyMap side="front" height={230} base={base} fills={fills} onPress={(x) => setM(m === x ? null : x)} />
        <BodyMap side="back" height={230} base={base} fills={fills} onPress={(x) => setM(m === x ? null : x)} />
      </View>
      {rest}
    </>
  );
}
export function Exercises() {
  const nav = useNavigation<Nav>(), [mob, setMob] = useState(0), f = mob ? MOB : FIELD.pink;
  const top = <Choice value={mob} onChange={setMob} bg={f.body} ink={f.ink} fill={f.btn} fillInk={f.btnInk} options={[{ v: 0, t: 'Lifting' }, { v: 1, t: 'Mobility' }]} />;
  return mob ? <MobilityHub top={top} /> : <Browser hero top={top} onPick={(id) => nav.navigate('Exercise', { id })} />;
}
export function Add() {
  const nav = useNavigation<Nav>(); const { id: wid, swap } = useRoute<RouteProp<Routes, 'Add'>>().params;
  const wk = useApp((s) => s.workouts).find((w) => w.id === wid), settings = useApp((s) => s.settings);
  const [wide, setWide] = useState(false);
  useApp((s) => s.custom);
  if (!wk) return null;
  const old = swap === undefined ? undefined : wk.slots[swap];
  const have = wk.slots.map((q) => q.ex);
  const near = old ? swapsFor(BY_ID[old.ex], settings, 'gym').map((x) => x.id) : undefined;
  // One choice per visit. The page is still there for a moment while it closes, and a second tap would pick something else.
  const picked = useRef(false);
  const pick = (id: string) => {
    if (picked.current) return; picked.current = true;
    if (!have.includes(id)) patchWorkout(wid, { slots: old ? wk.slots.map((q, i) => (i === swap ? { ...q, ex: id } : q)) : [...wk.slots, { ex: id, sets: 3 }] });
    nav.goBack();
  };
  return (
    <Page title={old ? `Replace ${BY_ID[old.ex].name.toLowerCase()}` : `Add to ${wk.name}`} onBack={() => nav.goBack()}>
      {old && !wide
        ? <>{near!.filter((id) => !have.includes(id)).map((id, i) => <ExRow key={id} id={id} first={i === 0} onPress={() => pick(id)} />)}<Btn title="See every exercise" style={{ marginTop: 16 }} onPress={() => setWide(true)} /></>
        : <Browser onPick={pick} only={EXERCISES.map((x) => x.id).filter((id) => !have.includes(id))} />}
    </Page>
  );
}
