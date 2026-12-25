import { useNavigation } from '@react-navigation/native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { gymSplit } from '../gym';
import { MUSCLE_LABEL, TEMPLATES, TRACKED, type Muscle, type Workout } from '../data/exercises';
import { advise, buildDay, matchWeek, relay, setsPerMuscle, startOfWeek, type Advice, type Split } from '../engine';
import { shareWords } from '../lib/files';
import type { Nav } from '../nav';
import { serverOn } from '../net';
import { shareCode } from '../online';
import { makeShare, shareText } from '../pack';
import { addSplit, aimNow, planSplit, dropSplit, flipMobDay, get, letterOf, nameSplit, nextWorkout, pickSplit, set, setSplit, useApp, weekKeys, type AppState } from '../store';
import { FIELD, MOB, PLATE, useTheme } from '../theme';
import { BodyMap, Btn, Choice, Icon, Sheet, Stepper, T, Tap } from '../ui';
import { useRoutines } from './Mobility';
import { Field } from './Edit';
import { canRemind } from '../lib/remind';
import { ActiveBar, H, Switch, TopBar, useTop } from './shared';

const DAY = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const adviceFor = (s: AppState): Advice | null => {
  if (!s.split) return null;
  const a = advise(s.split, s.sessions, s.workouts, nextWorkout(s).id);
  // On the very first day nothing has been missed yet.
  return s.sessions.length || !a.late ? a : { ...a, late: false, why: 'Your first one. Start light and see how it feels.' };
};
export const PRESETS: { name: string; days: string; names: (string | null)[] }[] = [
  { name: 'Full body', days: '3 days. Your workouts take turns.', names: ['*', null, '*', null, '*', null, null] }, { name: 'Push, pull, legs', days: '3 days', names: ['Push', null, 'Pull', null, 'Legs', null, null] },
  { name: 'Upper, lower', days: '4 days', names: ['Upper', 'Lower', null, 'Upper', 'Lower', null, null] }, { name: 'Five day mix', days: '5 days. Push, pull, legs, upper, lower.', names: ['Push', 'Pull', 'Legs', null, 'Upper', 'Lower', null] },
  { name: 'Push, pull, legs twice', days: '6 days', names: ['Push', 'Pull', 'Legs', 'Push', 'Pull', 'Legs', null] },
];
/** Uses a workout you already have by that name, or adds the ready-made one for your gym. */
export function fill(p: (typeof PRESETS)[number]): Split {
  if (p.names.includes('*')) return p.names;
  const q = get(), r = gymSplit(p.name, { gear: q.settings.gear, floor: !!q.settings.floor, easy: q.about?.level === 'new' }), low = (n: string) => n.trim().toLowerCase().replace(/ day$/, '');
  const swap = new Map(r.workouts.map((w) => [w.id, q.workouts.find((k) => low(k.name) === low(w.name))?.id ?? w.id])), made = r.workouts.filter((w) => swap.get(w.id) === w.id);
  if (made.length) set((s) => ({ workouts: [...s.workouts, ...made] }));
  return r.days.map((d) => (d ? swap.get(d)! : d));
}
export function SplitScreen() {
  const nav = useNavigation<Nav>(); const t = useTheme(); const ins = useSafeAreaInsets(); const s = useApp((q) => q), [pick, setPick] = useState<number | null>(null), split = s.split, f = FIELD.blue, top = useTop(), cur = s.splits.find((q) => q.id === s.splitId), [fresh, setFresh] = useState(false), [ask, setAsk] = useState(false), [note, setNote] = useState('');
  const [switchTo, setSwitchTo] = useState<string | null>(null), coming = s.nextSplit ? s.splits.find((q) => q.id === s.nextSplit!.id) : undefined, weekStart = startOfWeek(), target = s.splits.find((q) => q.id === switchTo);
  const [sending, setSending] = useState(false);
  const mobs = useRoutines().filter((r) => r.moves.length), keys = weekKeys();
  const now = (new Date().getDay() + 6) % 7, tip = adviceFor(s), done = split ? matchWeek(split, s.sessions).done : [];
  const week = useMemo(() => { if (!split) return {}; let r = 0; const l = split.flatMap((v) => { const w = v === '*' ? s.workouts[r++ % s.workouts.length] : s.workouts.find((k) => k.id === v); return w ? buildDay(w.slots, s.settings, 'gym', false).map((q) => ({ ex: q.ex, n: q.sets })) : []; }); return setsPerMuscle(l); }, [split, s.workouts, s.settings]);
  const goal = s.settings.weeklySets, light = TRACKED.filter((m) => (week[m] ?? 0) < goal * 0.6), fills = Object.fromEntries((Object.keys(week) as Muscle[]).map((m) => [m, (week[m] ?? 0) >= goal ? f.worked : f.helped]));
  const put = (i: number, v: string | null) => { setNote(''); full.current = null; setSplit((split ?? Array<null>(7).fill(null)).map((q, k) => (k === i ? v : q))); setPick(null); };
  // The days before resizing, so going from 3 to 2 and back loses nothing.
  const full = useRef<Split | null>(null);
  useEffect(() => { full.current = null; }, [s.splitId]);
  const nameOf = (v: string) => (v === '*' ? 'Next in turn' : s.workouts.find((w) => w.id === v)?.name ?? 'Workout');
  const resize = (n: number) => { if (!split) return; const from = full.current ?? split; full.current = from; const to = relay(from, n), gone = [...new Set(from.filter((v): v is string => !!v && !to.includes(v)))]; setSplit(to); setNote(gone.length ? `${gone.map(nameOf).join(' and ')} no longer ${gone.length > 1 ? 'fit' : 'fits'} in the week. Tap a day to swap it in.` : ''); };
  const start = (name: string, days: Split) => { addSplit(name, days); setFresh(false); setNote(''); };
  const presets = <>{s.place === 'gym' && <Btn title="Get one made for your gym" icon="star" bg={t.ink} c={t.bg} style={{ marginBottom: 10 }} onPress={() => { setFresh(false); nav.navigate('Gym'); }} />}{PRESETS.map((p) => <Tap key={p.name} onPress={() => start(p.name, fill(p))} label={p.name} style={{ backgroundColor: t.panel, borderRadius: 20, padding: 16, marginBottom: 10 }}><T w="b" size={18}>{p.name}</T><T size={15} c={t.sub} style={{ marginBottom: 10 }}>{p.days}</T><View style={{ flexDirection: 'row', gap: 6 }}>{p.names.map((n, i) => { const q = n && n !== '*' ? FIELD[TEMPLATES.find((k) => k.name === n)!.color] : null; return <View key={i} style={{ flex: 1, height: 34, borderRadius: 9, backgroundColor: q?.bg ?? (n ? t.ink : t.line), alignItems: 'center', justifyContent: 'center' }}>{!!n && <T w="x" size={19} c={q?.ink ?? t.bg}>{n === '*' ? '' : letterOf(n)}</T>}</View>; })}</View></Tap>)}
    <Btn title="Use a friend's code, or bring one over" icon="down" style={{ marginBottom: 10 }} onPress={() => { setFresh(false); nav.navigate('Bring', { split: true }); }} />
    <Btn title="Build it day by day" onPress={() => { start('My split', Array<null>(7).fill(null)); setTimeout(() => setPick(0), 350); }} /></>;
  const count = split?.filter(Boolean).length ?? 0;
  const share = async () => {
    const q = cur && makeShare(s, cur.id); if (!q) return; setSending(true); let code: string | null = null;
    // A short code when there is an account, the whole split as text when there is not.
    if (serverOn && s.online) try { code = await shareCode(q); } catch { /* The long version always works. */ }
    try { const r = await shareWords(code ? `My split "${q.name}" on Topset. The code is ${code}\n\nIn the app: Split, Use a code.` : `My split "${q.name}" on Topset. Copy this whole message, then in the app: Split, Use a code, Paste.\n\n${shareText(q)}`); setNote(r === 'copied' ? 'Copied. Paste it to a friend.' : ''); } catch { /* Closed the share menu. */ }
    setSending(false);
  };
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <TopBar bg={f.bg} c={f.ink} title={top.down ? cur?.name ?? 'Your split' : undefined} />
      <ScrollView {...top.scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: ins.bottom + 40 }}>
        <View style={{ backgroundColor: f.bg, paddingBottom: 20 }}>
          {s.splits.length > 0 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingBottom: 12 }}>
            {s.splits.map((q) => { const on = q.id === s.splitId; return <Tap key={q.id} role="radio" on={on} label={`${q.name}, ${q.days.filter(Boolean).length} days`} onPress={() => { if (on) return; if (split && s.sessions.some((k) => k.start >= weekStart)) setSwitchTo(q.id); else { pickSplit(q.id); setNote(''); } }} style={{ paddingHorizontal: 16, borderRadius: 22, backgroundColor: on ? f.btn : f.body }}><T w="s" size={16} c={on ? f.btnInk : f.ink}>{q.name.trim() || 'My split'} ({q.days.filter(Boolean).length})</T></Tap>; })}
            <Tap label="New split" onPress={() => setFresh(true)} style={{ width: 44, borderRadius: 22, backgroundColor: f.body, alignItems: 'center' }}><Icon name="plus" c={f.ink} /></Tap>
          </ScrollView>}
          <View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          <View style={{ flexDirection: 'row' }}><View style={{ flex: 1, justifyContent: 'space-between' }}><T w="x" size={(cur?.name.length ?? 10) > 14 ? 40 : 54} c={f.ink} accessibilityRole="header">{cur ? cur.name.trim() || 'My split' : 'Your split'}</T><View><T w="b" size={19} c={f.ink}>{split ? `${count} ${count === 1 ? 'day' : 'days'} a week` : 'Not using one'}</T><T size={15} c={f.ink}>{split ? (count ? (light.length ? `Light on ${light.slice(0, 3).map((m) => MUSCLE_LABEL[m].toLowerCase()).join(', ')}` : 'Every muscle gets enough work') : 'Tap a day to fill it') : 'Pick one below'}</T></View></View><BodyMap side="front" height={176} fills={fills} base={f.body} /><View style={{ marginLeft: -18 }}><BodyMap side="back" height={176} fills={fills} base={f.body} /></View></View>
        </View></View>
        <View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          {split && <>
            {tip && <View style={{ backgroundColor: t.panel, borderRadius: 18, padding: 16, marginTop: 18 }}><T w="b" size={17}>{tip.why}</T></View>}
            <T w="b" size={18} style={{ marginTop: 20, marginBottom: 8 }}>Days a week</T>
            <Choice value={count} onChange={resize} options={[1, 2, 3, 4, 5, 6, 7].map((v) => ({ v, t: String(v) }))} />
            {!!note && <T size={15} style={{ marginTop: 10 }}>{note}</T>}
            {coming && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: t.panel, borderRadius: 18, padding: 14, marginTop: 14 }}><Icon name="clock" /><T w="s" size={16} style={{ flex: 1 }}>{coming.name.trim() || 'My split'} starts {new Date(s.nextSplit!.from).toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' })}</T><Btn title="Cancel" h={44} onPress={() => planSplit(null)} /></View>}
            <View style={{ gap: 8, marginTop: 16 }}>{split.map((v, i) => { const w = v === '*' ? null : s.workouts.find((k) => k.id === v), c = v === '*' ? { bg: t.ink, ink: t.bg } : w ? FIELD[w.color] : null, ok = !!done[i], missed = !!v && !ok && i < now, mob = mobs.filter((r) => s.mobPlan[i].includes(r.id)); return (
              <View key={i}><Tap label={`${DAY[i]}, ${v === '*' ? 'next in turn' : w?.name ?? 'rest'}${ok ? ', done' : ''}`} onPress={() => setPick(i)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60 }}>
                <View style={{ width: 52 }}><T w={i === now ? 'b' : 'r'} size={17} c={i === now ? t.ink : t.sub}>{DAY[i].slice(0, 3)}</T>{i === now && <View style={{ width: 26, height: 4, borderRadius: 2, backgroundColor: PLATE.red, marginTop: 2 }} />}</View>
                <View style={{ flex: 1, height: 60, borderRadius: 16, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', backgroundColor: c?.bg ?? t.panel }}><T w={c ? 'x' : 's'} size={c ? 28 : 16} c={c?.ink ?? t.sub} style={{ flex: 1 }} numberOfLines={1}>{v === '*' ? 'Next in turn' : w?.name ?? 'Rest'}</T>{ok ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><T w="b" size={15} c={c?.ink}>Done</T><Icon name="check" c={c?.ink} w={3.4} /></View> : missed ? <T w="b" size={15} c={c?.ink}>Still open</T> : null}</View>
              </Tap>
              {mob.length > 0 && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginLeft: 64, marginTop: 6 }}>{mob.map((r) => { const ok = s.mobLog[keys[i]]?.includes(r.id); return <Tap key={r.id} label={`${r.name} mobility${ok ? ', done' : ''}`} onPress={() => nav.navigate('Routine', { id: r.id })} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: MOB.bg, borderRadius: 22, paddingHorizontal: 16 }}><T w="b" size={15} c={MOB.ink}>{r.name}</T>{ok && <Icon name="check" size={16} c={MOB.ink} w={3.4} />}</Tap>; })}</View>}</View>); })}</View>
            <T size={15} c={t.sub} style={{ marginTop: 14 }}>Days are a plan, not a rule. Miss Monday and it stays open all week. Do them in any order and each one gets ticked off by what you did, not when.</T>
          </>}
          {(split || s.mobPlan.some((l) => l.length)) && <>
            <H>Reminders</H>
            <Switch first label="Remind me on training days" on={s.remind.on} onPress={() => set({ remind: { ...s.remind, on: !s.remind.on } })} />
            {s.remind.on && <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}><Stepper label="Hour" value={((s.remind.hour + 11) % 12) + 1} unit={s.remind.hour < 12 ? 'am' : 'pm'} step={1} min={-99} max={99} big={44} onChange={(v) => set({ remind: { ...s.remind, hour: (s.remind.hour + (v > ((s.remind.hour + 11) % 12) + 1 ? 1 : 23)) % 24 } })} /><Stepper label="Minutes" value={s.remind.minute} step={15} min={0} max={45} big={44} onChange={(minute) => set({ remind: { ...s.remind, minute } })} /></View>}
            {s.remind.on && !canRemind && <T size={15} c={t.sub} style={{ marginTop: 10 }}>These go off in the installed app, not in a browser.</T>}
          </>}
          {split && cur && <>
            <H>This split</H>
            <Field label="Split name" value={cur.name} maxLength={24} onChangeText={(v) => nameSplit(cur.id, v)} onBlur={() => { if (!cur.name.trim()) nameSplit(cur.id, 'My split'); }} placeholder="Name it" />
            <Btn title={sending ? 'One moment' : 'Share this split'} icon="out" disabled={sending || !count} bg={t.ink} c={t.bg} style={{ marginTop: 14 }} onPress={share} />
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}><Btn title="New split" icon="plus" style={{ flex: 1 }} onPress={() => setFresh(true)} /><Btn title="Use a code" style={{ flex: 1 }} onPress={() => nav.navigate('Bring', { split: true })} /></View>
            <Btn title="Stop using it" h={50} style={{ marginTop: 10 }} onPress={() => pickSplit(null)} />
            <Btn title="Delete split" icon="trash" h={50} c={t.red} style={{ marginTop: 10 }} onPress={() => setAsk(true)} />
          </>}
          {!split && <><H>{s.splits.length ? 'Or start a new one' : 'Pick a starting point'}</H>{presets}<H>No split, just a number</H><T c={t.sub} style={{ marginBottom: 10 }}>How many workouts a week you want to hit, on any days.</T><Choice value={s.weekGoal} onChange={(v) => set((o) => aimNow(v, o))} options={[1, 2, 3, 4, 5, 6, 7].map((v) => ({ v, t: String(v) }))} /></>}
        </View>
      </ScrollView>
      <ActiveBar inset={ins.bottom} />
      <Sheet open={fresh} onClose={() => setFresh(false)} title="New split">{presets}</Sheet>
      <Sheet open={!!target} onClose={() => setSwitchTo(null)} title={`Switch to ${target?.name.trim() || 'this split'}?`}><T style={{ marginBottom: 16 }}>You have already trained this week. Your workouts, bests, rank and streak stay either way.</T><Btn title="Switch now" bg={t.ink} c={t.bg} onPress={() => { pickSplit(switchTo); setNote(''); setSwitchTo(null); }} /><Btn title="Start Monday" style={{ marginTop: 10 }} onPress={() => { planSplit(switchTo); setSwitchTo(null); }} /></Sheet>
      <Sheet open={ask} onClose={() => setAsk(false)} title={`Delete ${cur?.name ?? 'this split'}?`}><T style={{ marginBottom: 16 }}>Your workouts and history stay.</T><Btn title="Delete split" bg={PLATE.red} onPress={() => { setAsk(false); if (cur) dropSplit(cur.id); }} /></Sheet>
      <Sheet open={pick !== null} onClose={() => setPick(null)} title={pick === null ? '' : DAY[pick]}>
        {pick !== null && <View style={{ gap: 8 }}>
          {s.workouts.map((w) => { const c = FIELD[w.color]; return <Tap key={w.id} label={w.name} onPress={() => put(pick, w.id)} style={{ height: 62, borderRadius: 16, paddingHorizontal: 18, backgroundColor: c.bg }}><T w="x" size={30} c={c.ink}>{w.name}</T></Tap>; })}
          {s.workouts.length > 1 && <Tap label="Next in turn" onPress={() => put(pick, '*')} style={{ minHeight: 62, borderRadius: 16, paddingHorizontal: 18, backgroundColor: t.ink }}><T w="b" size={18} c={t.bg}>Next in turn</T><T size={14} c={t.bg}>Whichever workout comes after your last one</T></Tap>}
          <Tap label="Rest" onPress={() => put(pick, null)} style={{ height: 62, borderRadius: 16, paddingHorizontal: 18, backgroundColor: t.panel }}><T w="b" size={18}>Rest</T></Tap>
          <T w="b" size={18} style={{ marginTop: 14 }}>Mobility that day</T><T size={15} c={t.sub}>Optional. Works on rest days too.</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{mobs.map((r) => { const on = s.mobPlan[pick].includes(r.id); return <Tap key={r.id} role="checkbox" on={on} label={r.name} onPress={() => flipMobDay(r.id, pick)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, borderRadius: 22, backgroundColor: on ? MOB.bg : t.panel }}><T w="s" size={15} c={on ? MOB.ink : t.ink}>{r.name}</T>{on && <Icon name="check" size={15} c={MOB.ink} w={3.4} />}</Tap>; })}</View>
          <Btn title="Make a new workout" icon="plus" style={{ marginTop: 8 }} onPress={() => { setPick(null); nav.navigate('New'); }} />
        </View>}
      </Sheet>
    </View>
  );
}
