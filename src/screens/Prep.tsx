import { liftText } from '../units';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useKeepAwake } from 'expo-keep-awake';
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BY_ID, type Slot } from '../data/exercises';
import { MOVE, WARM, WARM_ALL, warmupFor, type WarmStyle } from '../data/moves';
import { buildDay, suggest, tuned, warmups, type Place } from '../engine';
import { cheer } from '../lib/haptic';
import type { Nav, Routes } from '../nav';
import { logMob, prepDone, set, tickPrep, useApp } from '../store';
import { FIELD, MOB, useTheme } from '../theme';
import { Crew } from '../crew/Crew';
import { noise } from '../sound';
import { MoveFigure } from '../Figure';
import { Bar, Btn, Icon, Sheet, T, Tap, Thumb, clock, useNow } from '../ui';
import { useRoutines } from './Mobility';
import { ActiveBar, TopBar } from './shared';

const STYLES = Object.keys(WARM) as WarmStyle[];
/** One move at a time with a timer that carries you to the next. */
export function Prep() {
  useKeepAwake();
  const nav = useNavigation<Nav>(); const t = useTheme(); const ins = useSafeAreaInsets(), win = useWindowDimensions(); const { kind, id } = useRoute<RouteProp<Routes, 'Prep'>>().params;
  const wk = useApp((s) => s.workouts.find((w) => w.id === id)), done = useApp(prepDone), style = useApp((s) => s.warmStyle), own = useApp((s) => s.warmOwn), place = useApp((s) => s.active?.place ?? s.place);
  const plan = useRoutines().find((r) => r.id === id), warm = kind === 'warm', [choose, setChoose] = useState(false);
  const ids = useMemo(() => (kind === 'mob' ? plan?.moves ?? [] : kind === 'move' ? [id] : warmupFor(wk?.slots ?? [], style, place, own)), [kind, wk, plan, id, style, place, own]);
  const first = (l: string[]) => Math.max(0, l.findIndex((q) => !done.includes(q)));
  const [at, setAt] = useState(() => first(ids)), [end, setEnd] = useState(0), [kept, setKept] = useState(0), [play, setPlay] = useState(true);
  const m = MOVE[ids[Math.min(at, ids.length - 1)] ?? 'w-squat'], f = warm ? FIELD[wk?.color ?? 'blue'] : MOB, now = useNow(end > 0, 200), left = end ? Math.max(0, Math.ceil((end - now) / 1000)) : kept || m.sec;
  const all = ids.length > 0 && ids.every((q) => done.includes(q));
  const next = () => { setKept(0); tickPrep(m.id, true); const n = ids.findIndex((q, i) => i > at && !done.includes(q)); if (n >= 0) { setAt(n); setEnd(end ? Date.now() + MOVE[ids[n]].sec * 1000 : 0); } else setEnd(0); };
  const jump = (i: number) => { setAt(i); setEnd(0); setKept(0); };
  const swap = (v: WarmStyle) => { if (v === 'own' && !own.length) { set({ warmOwn: warmupFor(wk?.slots ?? [], style === 'sets' ? 'stand' : style, place, own) }); setChoose(true); } set({ warmStyle: v }); jump(0); };
  const flip = (q: string) => { set({ warmOwn: own.includes(q) ? own.filter((k) => k !== q) : [...own, q] }); jump(0); };
  useEffect(() => { if (all && kind === 'mob') logMob(id); }, [all, kind, id]);
  useEffect(() => { if (end && now >= end) { cheer(); noise('bell'); next(); } }, [now, end]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <TopBar bg={f.bg} c={f.ink} title={kind === 'mob' ? plan?.name : kind === 'move' ? 'Mobility' : 'Warm-up'} />
      {ids.length > 1 && <View style={{ backgroundColor: f.bg }}><View style={{ flexDirection: 'row', gap: 4, paddingHorizontal: 14, width: '100%', maxWidth: 600, alignSelf: 'center' }}>{ids.map((q, i) => <Tap key={q} label={`Go to ${MOVE[q].name}`} onPress={() => jump(i)} style={{ flex: 1, minHeight: 30 }}><Bar value={done.includes(q) ? 1 : i === at && (end || kept) ? 1 - left / m.sec : 0} h={i === at ? 10 : 6} color={f.worked} bg={f.body} /></Tap>)}</View></View>}
      <ScrollView contentContainerStyle={{ paddingBottom: 20 }}>
        <View style={{ backgroundColor: f.bg, paddingBottom: 10 }}>
          {warm && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingTop: 6 }}>{STYLES.map((v) => { const on = v === style; return <Tap key={v} role="radio" on={on} label={`${WARM[v].name}. ${WARM[v].hint}`} onPress={() => swap(v)} style={{ paddingHorizontal: 16, borderRadius: 22, backgroundColor: on ? f.btn : f.body }}><T w="s" size={16} c={on ? f.btnInk : f.ink}>{WARM[v].name}</T></Tap>; })}</ScrollView>}
          {warm && <T size={15} c={f.ink} style={{ paddingHorizontal: 20, marginTop: 8 }}>{WARM[style].hint}</T>}
          {all ? <View style={{ alignItems: 'center', paddingTop: 6 }}><Crew who="bell" mood={warm ? 'jack' : 'breathe'} on={f.ink === '#FFFFFF' ? 'dark' : 'light'} size={190} /><T w="x" size={44} c={f.ink}>{warm ? 'Warm and ready' : 'Nicely done'}</T><T size={16} c={f.ink} style={{ marginBottom: 8 }}>{warm ? 'Go get your first set.' : 'A few minutes well spent.'}</T></View> : ids.length > 0 && <Tap label={play ? 'Pause the animation' : 'Play the animation'} onPress={() => setPlay(!play)} style={{ alignItems: 'center', paddingTop: 6 }}><MoveFigure key={m.id} id={m.id} size={Math.max(170, Math.min(250, win.height * 0.3))} ink={f.ink} bg={f.bg} soft={f.body} play={play} /></Tap>}
        </View>
        <View style={{ paddingHorizontal: 20, paddingTop: 16, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          {warm && style === 'sets' && <LightSets slots={wk?.slots ?? []} place={place} />}
          {warm && style === 'own' && <Btn title={ids.length ? 'Change the moves' : 'Pick your moves'} icon="pencil" h={50} style={{ marginBottom: 16 }} onPress={() => setChoose(true)} />}
          {ids.length > 0 && <>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}><View style={{ flex: 1 }}><T w="x" size={38} accessibilityRole="header">{m.name}</T><T c={t.sub}>{m.dose}</T></View><T w="x" size={54}>{clock(left)}</T></View>
            <T size={17} style={{ marginTop: 10, marginBottom: 18 }}>{m.cue}</T>
            {ids.map((q, i) => <Row key={q} id={q} bold={i === at} onPress={() => jump(i)} on={done.includes(q)} mark={`${MOVE[q].name} done`} onMark={() => tickPrep(q, !done.includes(q))} />)}
          </>}
          {all && <Btn title="Start over" h={48} style={{ marginTop: 12 }} onPress={() => { ids.forEach((q) => tickPrep(q, false)); jump(0); }} />}
        </View>
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 10, borderTopWidth: 1, borderColor: t.line, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
        {all || !ids.length ? <Btn title={all ? 'All done' : 'Got it'} style={{ flex: 1 }} bg={f.bg} c={f.ink} onPress={() => nav.goBack()} /> : <><Btn title={end ? 'Pause' : kept ? 'Carry on' : 'Start timer'} icon={end ? 'pause' : 'play'} onPress={() => { if (end) { setKept(left); setEnd(0); } else { setEnd(Date.now() + left * 1000); setKept(0); } }} /><Btn title={ids.length > 1 ? 'Done, next' : 'Done'} style={{ flex: 1 }} bg={f.bg} c={f.ink} onPress={next} /></>}
      </View>
      <ActiveBar inset={ins.bottom} />
      <Sheet open={choose} onClose={() => setChoose(false)} title="Your warm-up">
        <T c={t.sub} style={{ marginBottom: 8 }}>Pick as few as you like. It stays this way for every workout.</T>
        {WARM_ALL.map((q) => <Row key={q} id={q} onPress={() => flip(q)} on={own.includes(q)} mark={`Use ${MOVE[q].name}`} onMark={() => flip(q)} />)}
        <Btn title="Done" bg={t.ink} c={t.bg} style={{ marginTop: 14 }} onPress={() => setChoose(false)} />
      </Sheet>
    </View>
  );
}
function Row({ id, bold, on, onPress, mark, onMark }: { id: string; bold?: boolean; on: boolean; onPress: () => void; mark: string; onMark: () => void }) {
  const t = useTheme(), m = MOVE[id];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderColor: t.line }}>
      <Tap onPress={onPress} label={m.name} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8, justifyContent: 'flex-start' }}>
        <View style={{ width: 60, height: 60, borderRadius: 12, backgroundColor: t.panel, alignItems: 'center', justifyContent: 'center' }}><MoveFigure id={id} size={56} ink={t.ink} bg={t.panel} soft={t.line} play={false} /></View>
        <View style={{ flex: 1 }}><T w={bold ? 'b' : 's'} size={17}>{m.name}</T><T size={15} c={t.sub}>{m.dose}</T></View>
      </Tap>
      <Tap role="checkbox" on={on} label={mark} onPress={onMark} style={{ width: 48, height: 48, alignItems: 'center' }}><View style={{ width: 30, height: 30, borderRadius: 15, borderWidth: on ? 0 : 2.5, borderColor: t.sub, backgroundColor: on ? t.green : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on && <Icon name="check" size={18} c={t.bg} w={3.4} />}</View></Tap>
    </View>
  );
}
/** Easy sets of the first two main lifts, worked out from today's weights. */
function LightSets({ slots, place }: { slots: Slot[]; place: Place }) {
  const t = useTheme(), settings = useApp((s) => s.settings), sessions = useApp((s) => s.sessions);
  const list = buildDay(slots, settings, place, false).map((q) => BY_ID[q.ex]).filter((x) => x.kind === 'weight' && x.size === 'big').slice(0, 2);
  if (!list.length) return <T size={17}>Nothing heavy today. Do the first set of each move slowly and stop halfway.</T>;
  return <>{list.map((x) => { const g = suggest(x, sessions, settings, place), l = warmups(tuned(x, settings, place), g.w); return (
    <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: t.panel, borderRadius: 20, padding: 14, marginBottom: 10 }}>
      <Thumb id={x.id} size={84} /><View style={{ flex: 1 }}><T w="b" size={18}>{x.name}</T>{l.length ? l.map((q) => <T key={q.w} w="x" size={28}>{liftText(q.w)} × {q.r}</T>) : <T>One easy set of 10, as light as it goes.</T>}<T size={15} c={t.sub}>Then your {liftText(g.w)} sets</T></View>
    </View>); })}</>;
}
