import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AREA_LABEL, AREA_OF, ROUTINES, type Area, type Routine } from '../data/mobility';
import { MOVE } from '../data/moves';
import { MoveFigure } from '../Figure';
import type { Nav, Routes } from '../nav';
import { dropRoutine, flipMobDay, patchWorkout, routinesOf, saveRoutine, useApp, weekday } from '../store';
import { FIELD, MOB, useTheme } from '../theme';
import { Btn, Icon, Sheet, T, Tap } from '../ui';
import { Field } from './Edit';
import { ActiveBar, H, TopBar, useGrow, useTop, Roof } from './shared';

const ALL = Object.keys(AREA_OF), DAY = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const minsOf = (ids: string[]) => Math.max(1, Math.round(ids.reduce((a, q) => a + MOVE[q].sec, 0) / 60));
export const sizeOf = (r: Routine) => `${r.moves.length} ${r.moves.length === 1 ? 'move' : 'moves'}, ${minsOf(r.moves)} min`;
export const useRoutines = () => { const mine = useApp((s) => s.routines); return useMemo(() => routinesOf(mine), [mine]); };

function MoveRow({ id, first, onPress, right }: { id: string; first: boolean; onPress: () => void; right?: React.ReactNode }) {
  const t = useTheme(), m = MOVE[id];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', borderTopWidth: first ? 0 : 1, borderColor: t.line }}>
      <Tap onPress={onPress} label={`${m.name}, ${m.dose}`} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 14, paddingVertical: 10 }}>
        <View style={{ width: 64, height: 64, borderRadius: 12, backgroundColor: t.panel, alignItems: 'center', justifyContent: 'center' }}><MoveFigure id={id} size={60} ink={t.ink} bg={t.panel} soft={t.line} play={false} /></View>
        <View style={{ flex: 1 }}><T w="b" size={17}>{m.name}</T><T size={15} c={t.sub}>{m.dose}</T></View>
      </Tap>{right}
    </View>
  );
}
/** Area buttons over a list of moves. */
function MoveList({ onPick, picked }: { onPick: (id: string) => void; picked?: string[] }) {
  const t = useTheme(), [area, setArea] = useState<Area | null>(null), list = ALL.filter((q) => !area || AREA_OF[q] === area), shown = useGrow(list.length, 6);
  return (
    <>
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>{([null, ...Object.keys(AREA_LABEL)] as (Area | null)[]).map((a) => { const on = a === area; return <Tap key={a ?? 'all'} role="radio" on={on} onPress={() => setArea(a)} style={{ paddingHorizontal: 14, borderRadius: 22, backgroundColor: on ? t.ink : t.panel }}><T w="s" size={15} c={on ? t.bg : t.ink}>{a ? AREA_LABEL[a] : 'All'}</T></Tap>; })}</View>
      {list.slice(0, shown).map((q, i) => { const on = picked?.includes(q); return <MoveRow key={q} id={q} first={i === 0} onPress={() => onPick(q)} right={picked ? <View style={{ width: 30, height: 30, borderRadius: 15, borderWidth: on ? 0 : 2.5, borderColor: t.sub, backgroundColor: on ? t.green : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on && <Icon name="check" size={18} c={t.bg} w={3.4} />}</View> : <Icon name="next" size={20} c={t.sub} />} />; })}
    </>
  );
}
/** One figure at a time, moving on every few seconds. */
function Parade({ ids, size }: { ids: string[]; size: number }) {
  const [i, setI] = useState(0), id = ids[i % ids.length];
  useEffect(() => { const k = setInterval(() => setI((n) => n + 1), 6500); return () => clearInterval(k); }, []);
  return <View style={{ alignItems: 'center' }}><MoveFigure key={id} id={id} size={size} ink={MOB.ink} bg={MOB.bg} soft={MOB.body} play /><T w="s" size={15} c={MOB.ink}>{MOVE[id].name}</T></View>;
}

export function MobilityHub({ top, onScroll }: { top?: React.ReactNode; onScroll?: ReturnType<typeof useTop>['scroll'] }) {
  const nav = useNavigation<Nav>(), t = useTheme(), ins = useSafeAreaInsets(), list = useRoutines(), plan = useApp((s) => s.mobPlan);
  const now = plan[weekday()], today = list.filter((r) => now.includes(r.id) && r.moves.length), show = useMemo(() => (today.length ? today.flatMap((r) => r.moves) : ['m-dog', 'm-rotate', 'm-lunge', 'm-bird', 'm-slides', 'm-twist']), [today.map((r) => r.id).join()]); // eslint-disable-line react-hooks/exhaustive-deps
  return (<>
    <ScrollView {...onScroll} style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingBottom: ins.bottom + 40 }}>
      <View style={{ backgroundColor: MOB.bg, paddingTop: top ? ins.top + 10 : 0, paddingBottom: 18 }}><View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
        {top}
        <T w="x" size={64} c={MOB.ink} accessibilityRole="header" style={{ marginTop: 6 }}>Mobility</T>
        <T w="b" size={17} c={MOB.ink}>{today.length ? `${today.map((r) => r.name).join(' and ')} today` : 'Only when you want it'}</T>
        <Parade ids={show} size={210} />
        {today.map((r) => <Btn key={r.id} title={`Start ${r.name.toLowerCase()}`} icon="play" bg={MOB.btn} c={MOB.btnInk} style={{ marginTop: 12 }} onPress={() => nav.navigate('Prep', { kind: 'mob', id: r.id })} />)}
      </View></View>
      <View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
        <H>Routines</H>
        {list.map((r) => { const on = plan.flatMap((l, i) => (l.includes(r.id) ? [DAY[i].slice(0, 3)] : [])); return (
          <Tap key={r.id} label={`${r.name}, ${sizeOf(r)}`} onPress={() => nav.navigate('Routine', { id: r.id })} style={{ backgroundColor: t.panel, borderRadius: 20, paddingVertical: 14, paddingLeft: 18, paddingRight: 12, marginBottom: 10, flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}><T w="x" size={32}>{r.name}</T><T size={15} c={t.sub}>{r.moves.length ? sizeOf(r) : 'Nothing in it yet'}</T>{on.length > 0 && <T w="b" size={15} style={{ marginTop: 2 }}>{on.length === 7 ? 'Every day' : on.join(', ')}</T>}</View>
            <View style={{ flexDirection: 'row' }}>{r.moves.slice(0, 2).map((q) => <MoveFigure key={q} id={q} size={66} ink={t.ink} bg={t.panel} soft={t.line} play={false} />)}</View>
          </Tap>); })}
        <Btn title="Build your own" icon="plus" onPress={() => { const id = `r${Date.now().toString(36)}`; saveRoutine({ id, name: 'My routine', moves: [] }); nav.navigate('Routine', { id }); }} />
        <H>Every move</H>
        <MoveList onPick={(id) => nav.navigate('Prep', { kind: 'move', id })} />
        <T size={14} c={t.sub} style={{ marginTop: 20 }}>A stretch should feel mild, never sharp. If something hurts, tingles or goes numb, stop and see a doctor or physiotherapist.</T>
      </View>
    </ScrollView>
    {top && <Roof bg={MOB.bg} c={MOB.ink} />}
  </>);
}
export function MobilityScreen() {
  const ins = useSafeAreaInsets(), top = useTop();
  return <View style={{ flex: 1 }}><TopBar bg={MOB.bg} c={MOB.ink} title={top.down ? 'Mobility' : undefined} /><MobilityHub onScroll={top.scroll} /><ActiveBar inset={ins.bottom} /></View>;
}

export function RoutineScreen() {
  const nav = useNavigation<Nav>(), t = useTheme(), ins = useSafeAreaInsets(), { id } = useRoute<RouteProp<Routes, 'Routine'>>().params;
  const list = useRoutines(), plan = useApp((s) => s.mobPlan), mine = useApp((s) => s.routines), workouts = useApp((s) => s.workouts), [add, setAdd] = useState(false), [edit, setEdit] = useState(false), top = useTop();
  const r = list.find((q) => q.id === id); if (!r) return null;
  const own = !ROUTINES.some((q) => q.id === id), changed = !own && mine.some((q) => q.id === id), put = (p: Partial<Routine>) => saveRoutine({ ...r, ...p });
  const move = (i: number, d: number) => { const l = [...r.moves]; [l[i], l[i + d]] = [l[i + d], l[i]]; put({ moves: l }); };
  const flip = (q: string) => put({ moves: r.moves.includes(q) ? r.moves.filter((k) => k !== q) : [...r.moves, q] });
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <TopBar bg={MOB.bg} c={MOB.ink} title={top.down ? r.name : undefined} />
      <ScrollView {...top.scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: ins.bottom + 40 }}>
        <View style={{ backgroundColor: MOB.bg, paddingBottom: 20 }}><View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}><View style={{ flex: 1, paddingBottom: 6 }}><T w="x" size={r.name.length > 12 ? 44 : 60} c={MOB.ink} accessibilityRole="header">{r.name}</T><T w="b" size={17} c={MOB.ink}>{r.moves.length ? sizeOf(r) : 'Add a few moves to start'}</T></View>{r.moves.length > 0 && <MoveFigure key={r.moves[0]} id={r.moves[0]} size={140} ink={MOB.ink} bg={MOB.bg} soft={MOB.body} play />}</View>
          <Btn title={r.moves.length ? 'Start' : 'Add moves'} icon={r.moves.length ? 'play' : 'plus'} h={62} bg={MOB.btn} c={MOB.btnInk} style={{ marginTop: 14 }} onPress={() => (r.moves.length ? nav.navigate('Prep', { kind: 'mob', id }) : setAdd(true))} />
        </View></View>
        <View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          {own && <View style={{ marginTop: 18 }}><Field label="Routine name" value={r.name} maxLength={24} onChangeText={(name) => put({ name })} onBlur={() => { if (!r.name.trim()) put({ name: 'My routine' }); }} placeholder="Morning, before football, anything" /></View>}
          <H>Days</H>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>{DAY.map((d, i) => { const on = plan[i].includes(id); return <Tap key={d} role="checkbox" on={on} label={d} onPress={() => flipMobDay(id, i)} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', backgroundColor: on ? MOB.bg : t.panel }}><T w="b" size={15} c={on ? MOB.ink : t.ink}>{d.slice(0, 2)}</T></Tap>; })}</View>
          <T size={15} c={t.sub} style={{ marginTop: 10 }}>It shows up on Today and in your split on those days. Rest days are fine.</T>
          <T w="b" size={17} style={{ marginTop: 20, marginBottom: 8 }}>Or do it with a workout</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{workouts.map((w) => { const on = w.mob === id, c = FIELD[w.color]; return <Tap key={w.id} role="checkbox" on={on} label={w.name} onPress={() => patchWorkout(w.id, { mob: on ? undefined : id })} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, borderRadius: 22, backgroundColor: on ? c.bg : t.panel }}><T w="s" size={15} c={on ? c.ink : t.ink}>{w.name}</T>{on && <Icon name="check" size={15} c={c.ink} w={3.4} />}</Tap>; })}</View>
          <H right={r.moves.length ? <Tap onPress={() => setEdit(!edit)}><T w="s" c={t.blue}>{edit ? 'Done' : 'Edit'}</T></Tap> : undefined}>Moves</H>
          {r.moves.map((q, i) => <MoveRow key={q} id={q} first={i === 0} onPress={() => nav.navigate('Prep', { kind: 'move', id: q })} right={edit ? <View style={{ flexDirection: 'row' }}><Tap label={`Move ${MOVE[q].name} up`} disabled={i === 0} onPress={() => move(i, -1)} style={{ width: 40, alignItems: 'center' }}><Icon name="up" size={20} /></Tap><Tap label={`Move ${MOVE[q].name} down`} disabled={i === r.moves.length - 1} onPress={() => move(i, 1)} style={{ width: 40, alignItems: 'center' }}><Icon name="down" size={20} /></Tap><Tap label={`Remove ${MOVE[q].name}`} onPress={() => flip(q)} style={{ width: 40, alignItems: 'center' }}><Icon name="close" size={20} c={t.red} /></Tap></View> : <Icon name="next" size={20} c={t.sub} />} />)}
          <Btn title="Add or remove moves" icon="plus" style={{ marginTop: 12 }} onPress={() => setAdd(true)} />
          {changed && <Btn title="Put back the original" icon="repeat" h={50} style={{ marginTop: 10 }} onPress={() => dropRoutine(id)} />}
          {own && <Btn title="Delete routine" icon="trash" h={50} c={t.red} style={{ marginTop: 10 }} onPress={() => { nav.goBack(); dropRoutine(id); }} />}
        </View>
      </ScrollView>
      <ActiveBar inset={ins.bottom} />
      <Sheet open={add} onClose={() => setAdd(false)} title={`${r.moves.length} in ${r.name}`}><MoveList picked={r.moves} onPick={flip} /><Btn title="Done" bg={t.ink} c={t.bg} style={{ marginTop: 14 }} onPress={() => setAdd(false)} /></Sheet>
    </View>
  );
}
