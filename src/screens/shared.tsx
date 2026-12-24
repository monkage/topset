import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { setStatusBarStyle } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BY_ID, GEAR_LABEL, MUSCLE_LABEL, type Muscle } from '../data/exercises';
import { ROUTINES } from '../data/mobility';
import { MOVE, WARM, warmupFor } from '../data/moves';
import { lasted, type Session } from '../engine';
import type { Nav } from '../nav';
import { elapsed, pauseWorkout, resumeWorkout } from '../actions';
import { prepDone, routinesOf, tagOf, useApp, weekday } from '../store';
import { MoveFigure } from '../Figure';
import { FIELD, MOB, useTheme } from '../theme';
import { Icon, T, Tap, Thumb, clock, fillFor, useNow, type IconName } from '../ui';

export const mainMuscles = (id: string) => BY_ID[id].main.map((m) => MUSCLE_LABEL[m]).join(', ');
export const minutes = (s: Session) => { const n = Math.max(1, Math.round(lasted(s) / 60000)); return `${n} ${n === 1 ? 'minute' : 'minutes'}`; };

/** Muscles a list of exercises covers, coloured for a workout's field. */
export function shade(ids: string[], hi: string, lo: string): Partial<Record<Muscle, string>> {
  const xs = ids.map((id) => BY_ID[id]).filter(Boolean);
  return fillFor([...new Set(xs.flatMap((x) => x.main))], [...new Set(xs.flatMap((x) => x.also))], hi, lo);
}

/** Draws the top of a long list at once and the rest a few rows at a time, so opening it never stutters. */
export function useGrow(n: number, first = 10): number {
  const [k, setK] = useState(first);
  useEffect(() => { if (k >= n) return; const h = setTimeout(() => setK(k + 8), 40); return () => clearTimeout(h); }, [k, n]);
  return k;
}

/** One exercise in a list, with its picture. */
export function ExRow({ id, sub, right, onPress, first }: { id: string; sub?: string; right?: React.ReactNode; onPress?: () => void; first?: boolean }) {
  const t = useTheme(); const x = BY_ID[id];
  const row = { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10, borderTopWidth: first ? 0 : 1, borderColor: t.line } as const;
  const inner = (
    <>
      <Thumb id={id} />
      <View style={{ flex: 1 }}><T w="b" size={17}>{x.name}</T><T size={15} c={t.sub}>{sub ?? `${mainMuscles(id)}, ${GEAR_LABEL[x.gear].toLowerCase()}`}</T></View>
      {right}
    </>
  );
  return onPress ? <Tap onPress={onPress} label={`${x.name}. ${sub ?? mainMuscles(id)}`} style={row}>{inner}</Tap> : <View style={row}>{inner}</View>;
}

/** Follows you around the app while a workout is running. */
export function ActiveBar({ inset = 0 }: { inset?: number }) {
  const nav = useNavigation<Nav>(); const a = useApp((s) => s.active), list = useApp((s) => s.workouts), show = useApp((s) => s.showClock); const now = useNow(!!a, 500);
  if (!a) return null;
  const g = tagOf(a, list), f = FIELD[g.color], rest = a.restEnd ? Math.ceil((a.restEnd - now) / 1000) : 0, off = !!a.pausedAt;
  return (
    <View style={{ backgroundColor: f.bg, paddingBottom: inset, flexDirection: 'row' }}>
      <Tap label={`Back to ${g.name}`} onPress={() => nav.navigate('Workout', undefined, { pop: true })} style={{ flex: 1, height: 58, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 20 }}>
        <View style={{ flex: 1 }}><T w="b" size={16} c={f.ink} numberOfLines={1}>{g.name} is {off ? 'paused' : 'running'}</T><T size={14} c={f.ink} numberOfLines={1}>{BY_ID[a.items[Math.min(a.at, a.items.length - 1)].ex].name}</T></View>
        {(rest > 0 || show) && <T w="x" size={28} c={f.ink}>{rest > 0 ? `Rest ${clock(rest)}` : clock(elapsed(a, now))}</T>}
      </Tap>
      <Tap label={off ? 'Carry on with the workout' : 'Pause the workout'} onPress={() => (off ? resumeWorkout() : pauseWorkout())} style={{ width: 64, height: 58, alignItems: 'center' }}><Icon name={off ? 'play' : 'pause'} c={f.ink} w={3.4} /></Tap>
    </View>
  );
}

/** Straight back to Today from anywhere. */
export const goHome = (nav: Nav) => nav.navigate('Tabs', { screen: 'Today' }, { pop: true });
/** Turns true once a page has scrolled past its big title. */
export function useTop(past = 70) { const [down, setDown] = useState(false); return { down, scroll: { scrollEventThrottle: 32, onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => { const d = e.nativeEvent.contentOffset.y > past; if (d !== down) setDown(d); } } }; }
/** Colours the strip behind the clock and battery, and picks icons that can be read on it. */
export function Roof({ bg, c }: { bg: string; c: string }) {
  const top = useSafeAreaInsets().top, light = c.toUpperCase() === '#FFFFFF';
  useFocusEffect(useCallback(() => { setStatusBarStyle(light ? 'light' : 'dark'); }, [light]));
  return <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: top, backgroundColor: bg, zIndex: 3 }} />;
}
/** Back and home. It stays put while the page scrolls under it. */
export function TopBar({ title, bg, c, onBack, right, line }: { title?: string; bg: string; c: string; onBack?: () => void; right?: React.ReactNode; line?: string }) {
  const nav = useNavigation<Nav>(), ins = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: bg, paddingTop: ins.top, borderBottomWidth: line ? 1 : 0, borderColor: line, zIndex: 2 }}>
      <Roof bg={bg} c={c} />
      <View style={{ flexDirection: 'row', alignItems: 'center', height: 52, paddingHorizontal: 6, width: '100%', maxWidth: 612, alignSelf: 'center' }}>
        <IconTap name="back" label="Back" c={c} onPress={onBack ?? (() => nav.goBack())} />
        <T w="b" size={17} c={c} center numberOfLines={1} style={{ flex: 1 }}>{title ?? ''}</T>
        {right}<IconTap name="home" label="Go to Today" c={c} onPress={() => goHome(nav)} />
      </View>
    </View>
  );
}
export function Page({ children, title, onBack, right }: { children: React.ReactNode; title: string; onBack?: () => void; right?: React.ReactNode }) {
  const t = useTheme(); const i = useSafeAreaInsets(), top = useTop();
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      {onBack && <TopBar bg={t.bg} c={t.ink} onBack={onBack} right={right} title={top.down ? title : undefined} line={top.down ? t.line : undefined} />}
      <ScrollView {...top.scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: onBack ? 0 : i.top + 10, paddingBottom: i.bottom + 40, paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
        <T w="x" size={46} accessibilityRole="header" style={{ marginBottom: 14, marginTop: onBack ? 0 : 8 }}>{title}</T>
        {children}
      </ScrollView>
      {onBack ? <ActiveBar inset={i.bottom} /> : <Roof bg={t.bg} c={t.dark ? '#FFFFFF' : '#000000'} />}
    </View>
  );
}
export const IconTap = ({ name, label, onPress, c }: { name: IconName; label: string; onPress: () => void; c?: string }) => (
  <Tap label={label} onPress={onPress} style={{ width: 48, height: 48, alignItems: 'center' }}><Icon name={name} c={c} size={24} /></Tap>
);
export const H = ({ children, right }: { children: string; right?: React.ReactNode }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 30, marginBottom: 6, minHeight: 44 }}><T w="b" size={21} style={{ flex: 1 }} accessibilityRole="header">{children}</T>{right}</View>
);
export const Badge = ({ s, size = 44 }: { s: Session; size?: number }) => {
  const g = tagOf(s, useApp((q) => q.workouts)), f = FIELD[g.color];
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: f.bg, alignItems: 'center', justifyContent: 'center' }}><T w="x" size={size * 0.54} c={f.ink}>{g.letter}</T></View>;
};
export function SessionRow({ s, first }: { s: Session; first: boolean }) {
  const nav = useNavigation<Nav>(); const t = useTheme(); const g = tagOf(s, useApp((q) => q.workouts));
  return (
    <Tap onPress={() => nav.navigate('Log', { id: s.id })} label={`${g.name}, ${new Date(s.start).toDateString()}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10, borderTopWidth: first ? 0 : 1, borderColor: t.line }}>
      <Badge s={s} />
      <View style={{ flex: 1 }}><T w="b" size={17}>{g.name}</T><T size={15} c={t.sub}>{new Date(s.start).toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric' })}, {s.items.reduce((n, k) => n + k.sets.length, 0)} sets, {minutes(s)}</T>{(s.split || s.from) && <T size={14} c={t.sub} numberOfLines={1}>{s.split || `From ${s.from}`}</T>}</View>
      <Icon name="next" size={20} c={t.sub} />
    </Tap>
  );
}
export const Switch = ({ on, label, onPress, first }: { on: boolean; label: string; onPress: () => void; first?: boolean }) => {
  const t = useTheme();
  return (
    <Tap role="switch" on={on} label={label} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 54, borderTopWidth: first ? 0 : 1, borderColor: t.line }}>
      <T size={17} style={{ flex: 1 }}>{label}</T>
      <View style={{ width: 52, height: 32, borderRadius: 16, padding: 3, backgroundColor: on ? t.green : t.line, alignItems: on ? 'flex-end' : 'flex-start' }}><View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: '#FFFFFF' }} /></View>
    </Tap>
  );
};

/** The warm-up, plus any mobility picked for this workout or for today. */
export function PrepRow({ id, offer }: { id: string; offer?: boolean }) {
  const nav = useNavigation<Nav>(); const t = useTheme(); const w = useApp((s) => s.workouts.find((q) => q.id === id)), done = useApp(prepDone), plan = useApp((s) => s.mobPlan), mine = useApp((s) => s.routines), show = useApp((s) => s.showMob), style = useApp((s) => s.warmStyle), own = useApp((s) => s.warmOwn), place = useApp((s) => s.active?.place ?? s.place);
  if (!w) return null;
  const picked = [...new Set([...(w.mob ? [w.mob] : []), ...plan[weekday()]])], mobs = routinesOf(mine).filter((r) => picked.includes(r.id) && r.moves.length);
  const tile = (key: string, name: string, ids: string[], pic: string, go: () => void, sub?: string) => {
    const n = ids.filter((q) => done.includes(q)).length, all = !sub && n >= ids.length;
    return (
      <Tap key={key} label={sub ? `${name}. ${sub}` : `${name}, ${n} of ${ids.length} done today`} onPress={go} style={{ flexGrow: 1, flexBasis: '46%', backgroundColor: key === 'warm' || sub ? t.panel : MOB.bg, borderRadius: 16, paddingLeft: 6, paddingRight: 10, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {(() => { const c = key === 'warm' || sub ? t : null; return <><MoveFigure id={pic} size={54} ink={c?.ink ?? MOB.ink} bg={c?.panel ?? MOB.bg} soft={c?.line ?? MOB.body} play={false} />
          <View style={{ flex: 1 }}><T w="b" size={15} c={c?.ink ?? MOB.ink} numberOfLines={1}>{name}</T><T size={14} c={c ? (all ? t.green : t.sub) : MOB.ink} w={all ? 'b' : 'r'}>{sub ?? (all ? 'Done' : n ? `${n} of ${ids.length}` : `${Math.max(1, Math.round(ids.reduce((a, q) => a + MOVE[q].sec, 0) / 60))} minutes`)}</T></View>
          {all && <Icon name="check" size={20} c={c ? t.green : MOB.ink} w={3.2} />}</>; })()}
      </Tap>
    );
  };
  const warm = warmupFor(w.slots, style, place, own), ask = offer && show && !mobs.length;
  if (w.warm === false && !mobs.length && !ask) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {w.warm !== false && tile('warm', 'Warm-up', warm, warm[warm.length - 1] ?? 'w-squat', () => nav.navigate('Prep', { kind: 'warm', id }), warm.length ? undefined : style === 'sets' ? WARM.sets.name : 'Pick your moves')}
      {mobs.map((r) => tile(r.id, r.name, r.moves, r.moves[Math.min(1, r.moves.length - 1)], () => nav.navigate('Prep', { kind: 'mob', id: r.id })))}
      {ask && tile('ask', 'Mobility', [], ROUTINES[0].moves[1], () => nav.navigate('Mobility'), 'Optional')}
    </View>
  );
}
