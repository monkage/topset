import { MuscleRanks } from './Muscles';
import { barNow, body as bodyNow, bodyText, BU, heap, inStone, lift, liftText, LU, luWord, tape, TU, unbody, untape } from '../units';
import { WeightDial } from './Weigh';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { startWorkout } from '../actions';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BY_ID, MUSCLE_LABEL, TRACKED, type Muscle } from '../data/exercises';
import { historyOf, isStalled, oneRepMax, platesPerSide, records, recovery, setsPerMuscle, startOfWeek, suggest, total, type Medal, type Session } from '../engine';
import type { Nav, Routes } from '../nav';
import { AdviceTop } from './Advice';
import { set, tagOf, useApp, type Part } from '../store';
import { FIELD, PLATE, useTheme } from '../theme';
import { Bar, plateLook, BodyMap, Btn, Burst, Choice, Icon, Sheet, Pop, T, Tap, Thumb, amount, shortDate } from '../ui';
import { Line } from './Chart';
import { MedalSheet, useMedals } from './Rack';
import { FriendsRow } from './Friends';
import { LiftChip, RankRow, RankUpShow, useRank } from './Ranks';
import { Crew } from '../crew/Crew';
import { noise } from '../sound';
import { afterWorkout } from '../words';
import { PlateMedal, SpinMedal } from '../Medal';
import { Ruler } from '../Ruler';
import { useBody } from './Food';
import { CardioRow } from './Cardio';
import { Field } from './Edit';
import { GoalCard } from './Goal';
import { ShareSheet } from './Share';
import { syncHealth } from '../sync';
import { ExRow, H, IconTap, Page, SessionRow, minutes, shade, Roof } from './shared';

const itemsOf = (ss: Session[]) => ss.flatMap((q) => q.items.map((i) => ({ ex: i.ex, n: i.sets.length })));

const PARTS: { v: 'weight' | Part; t: string; from: number }[] = [{ v: 'weight', t: 'Weight', from: 188 }, { v: 'waist', t: 'Waist', from: 34 }, { v: 'chest', t: 'Chest', from: 40 }, { v: 'arm', t: 'Arm', from: 13 }, { v: 'thigh', t: 'Thigh', from: 22 }, { v: 'hips', t: 'Hips', from: 38 }];

/** The whole bar, loaded to match your total. Plates slide on one by one. */
function LoadedBar({ side, w }: { side: number[]; w: number }) {
  const h = 132, pw = side.length > 7 ? 11 : 15;
  const Half = ({ right }: { right?: boolean }) => (
    <View style={{ position: 'absolute', top: 0, height: h, [right ? 'left' : 'right']: w / 2 + 44, flexDirection: right ? 'row' : 'row-reverse', alignItems: 'center' }}>
      <View style={{ width: 9, height: 34, borderRadius: 3, backgroundColor: '#C9CED8' }} />
      {side.map((p, i) => { const [c, k] = plateLook(p); return <Pop key={`${i}-${p}`} by={right ? 'right' : 'left'} wait={180 + i * 110} style={{ width: pw, height: h * k, borderRadius: 5, backgroundColor: c, marginHorizontal: 1.5, overflow: 'hidden' }}><View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, backgroundColor: 'rgba(255,255,255,0.35)' }} /><View style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 4, backgroundColor: 'rgba(0,0,0,0.25)' }} /></Pop>; })}
    </View>
  );
  return (
    <View style={{ height: h, width: w, alignSelf: 'center', marginTop: 10, overflow: 'hidden' }} accessible accessibilityLabel={`Bar loaded with ${side.join(', ')} on each side`}>
      <View style={{ position: 'absolute', left: 14, right: 14, top: h / 2 - 5, height: 10, borderRadius: 5, backgroundColor: '#8A909C', overflow: 'hidden' }}><View style={{ height: 3, backgroundColor: '#D7DBE3' }} /></View>
      <Half /><Half right />
    </View>
  );
}
/** Every training day of the last few months, in that workout's colour. */
function Grid({ sessions, w }: { sessions: Session[]; w: number }) {
  const t = useTheme(); const list = useApp((s) => s.workouts), cols = 17, gap = 4, c = (w - gap * (cols - 1)) / cols;
  const d0 = new Date(startOfWeek()); d0.setDate(d0.getDate() - (cols - 1) * 7);
  const hit = new Map(sessions.map((s) => [new Date(s.start).toDateString(), FIELD[tagOf(s, list).color].bg])), now = Date.now();
  return (
    <Svg width={w} height={7 * (c + gap)} accessibilityLabel={`${hit.size} training days`}>
      {Array.from({ length: cols * 7 }, (_, i) => { const d = new Date(d0); d.setDate(d.getDate() + i); if (d.getTime() > now) return null; const col = hit.get(d.toDateString()); return <Rect key={i} x={Math.floor(i / 7) * (c + gap)} y={(i % 7) * (c + gap)} width={c} height={c} rx={4} fill={col === FIELD.black.bg && t.dark ? '#8A909C' : col ?? t.panel} />; })}
    </Svg>
  );
}

export function Progress() {
  const nav = useNavigation<Nav>(); const t = useTheme(); const ins = useSafeAreaInsets();
  const sessions = useApp((s) => s.sessions), body = useApp((s) => s.body), measures = useApp((s) => s.measures), goal = useApp((s) => s.settings.weeklySets), goals = useApp((s) => s.goals);
  const [liftId, setLift] = useState<string | null>(null), [open, setOpen] = useState(false), [view, setView] = useState<'sets' | 'rest'>('sets'), [part, setPart] = useState<'weight' | Part>('weight'), [more, setMore] = useState(false);
  const spec = PARTS.find((p) => p.v === part)!, unit = part === 'weight' ? BU() : TU();
  const series = part === 'weight' ? body.map((b) => ({ t: b.t, v: bodyNow(b.lb) })) : (measures[part] ?? []).map((q) => ({ t: q.t, v: tape(q.v) }));
  const [val, setVal] = useState(0);
  const week = useMemo(() => setsPerMuscle(itemsOf(sessions.filter((q) => q.start >= Date.now() - 7 * 86400000))), [sessions]);
  const ready = useMemo(() => recovery(sessions), [sessions]);
  const heat = t.dark ? ['#2D3F78', '#5674D6', '#A9BEFF'] : ['#C2D0FF', '#6E91FF', PLATE.blue];
  const fresh = t.dark ? ['#FF7A72', '#FFC400', '#4BD08B'] : ['#DB2A24', '#F0A800', '#0B8A49'];
  const tone = (m: Muscle) => { if (view === 'rest') { const r = ready[m] ?? 1; return fresh[r >= 0.9 ? 2 : r >= 0.5 ? 1 : 0]; } const n = week[m] ?? 0; return n === 0 ? t.body : heat[n >= goal ? 2 : n >= goal / 2 ? 1 : 0]; };
  const fills = useMemo(() => Object.fromEntries((Object.keys(MUSCLE_LABEL) as Muscle[]).map((m) => [m, tone(m)])) as Partial<Record<Muscle, string>>, [week, ready, view, goal, t.dark]); // eslint-disable-line react-hooks/exhaustive-deps
  const lifts = useMemo(() => {
    const ids = [...new Set(sessions.flatMap((q) => q.items.map((i) => i.ex)))].filter((id) => BY_ID[id]?.size === 'big' && BY_ID[id].kind === 'weight');
    return ids.map((id) => ({ id, h: historyOf(id, sessions) })).filter((q) => q.h.length > 1).sort((a, b) => b.h.length - a.h.length);
  }, [sessions]);
  const cur = lifts.find((q) => q.id === liftId) ?? lifts[0];
  const best = useMemo(() => records(sessions), [sessions]);
  const under = TRACKED.filter((m) => (week[m] ?? 0) < goal * 0.6), tired = TRACKED.filter((m) => (ready[m] ?? 1) < 0.9);
  const names = (l: Muscle[]) => l.map((m) => MUSCLE_LABEL[m].toLowerCase()).join(', ');
  const save = () => {
    const day = new Date().toDateString();
    if (part === 'weight') set({ body: [...body.filter((b) => new Date(b.t).toDateString() !== day), { t: Date.now(), lb: unbody(val) }] });
    else set({ measures: { ...measures, [part]: [...(measures[part] ?? []).filter((b) => new Date(b.t).toDateString() !== day), { t: Date.now(), v: untape(val) }] } });
    setOpen(false);
  };
  const sum = useMemo(() => total(sessions), [sessions]), before = useMemo(() => { const first = sessions[0]?.start ?? 0; return total(sessions, Math.max(first + 6 * 86400000, Date.now() - 30 * 86400000)); }, [sessions]);
  const f = FIELD.black, gain = heap(sum.lb) - heap(before.lb), plates = useMemo(() => { const kg = LU() === 'kg', d = kg ? 2.5 : 5; return platesPerSide(Math.min(kg ? 520 : 945, Math.floor(heap(sum.lb) / d) * d), barNow()); }, [sum.lb]), rack = useMedals(), won = rack.filter((m) => m.at).sort((a, b) => b.at! - a.at!), [medal, setMedal] = useState<Medal | null>(null);
  const win = Math.min(useWindowDimensions().width, 600), body0 = useBody().now;
  return (<>
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={{ backgroundColor: f.bg, paddingTop: ins.top + 16, paddingBottom: 26 }}>
        <View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          <T w="b" size={18} c={f.ink} accessibilityRole="header">{sum.lb ? 'Your total' : 'Progress'}</T>
          {sum.lb ? <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}><T w="x" size={112} c={f.ink} style={{ letterSpacing: -2 }}>{heap(sum.lb)}</T><View style={{ marginBottom: 18 }}><T w="b" size={20} c={f.ink}>{LU()}</T>{gain > 0 && <T w="b" size={16} c="#6FE0A4">Up {gain} this month</T>}</View></View> : <T w="x" size={52} c={f.ink} style={{ marginVertical: 8 }}>Load the first plate</T>}
        </View>
        <LoadedBar side={plates} w={win} />
        <View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          {sum.lb ? <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>{sum.parts.map((q) => <Tap key={q.ex} label={`${BY_ID[q.ex].name}, ${heap(q.lb)} ${luWord()}`} onPress={() => nav.navigate('Exercise', { id: q.ex })} style={{ flex: 1, backgroundColor: f.body, borderRadius: 16, paddingVertical: 10, alignItems: 'center' }}><Thumb id={q.ex} size={48} bg="transparent" c={f.ink} /><T w="x" size={26} c={f.ink}>{heap(q.lb)}</T></Tap>)}</View> : null}
          <T size={15} c={f.ink} style={{ marginTop: 12 }}>{sum.lb ? 'Your best squat, hinge, press and pull, as estimated one-rep maxes, added up.' : 'Finish a workout and your strength, muscles and records start building here.'}</T>
        </View>
      </View>
      <View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
      <AdviceTop />
      <H right={<Tap onPress={() => nav.navigate('Ranks')} style={{ paddingHorizontal: 4 }}><T w="s" c={t.blue}>All ranks</T></Tap>}>Your rank</H><RankRow /><FriendsRow />
      <H right={<Tap onPress={() => nav.navigate('Rack')} style={{ paddingHorizontal: 4 }}><T w="s" c={t.blue}>See the rack</T></Tap>}>Medals</H>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 6, paddingHorizontal: 16 }}>{[...won.slice(0, 5), ...rack.filter((m) => !m.at).sort((a, b) => b.got / b.need - a.got / a.need).slice(0, 3)].map((m) => <Tap key={m.id} label={m.name} onPress={() => setMedal(m)} style={{ width: 104, alignItems: 'center' }}><PlateMedal m={m} size={98} /><T w={m.at ? 'b' : 'r'} size={14} center c={m.at ? t.ink : t.sub} style={{ marginTop: 4 }}>{m.name}</T></Tap>)}</ScrollView>
      {goals.length > 0 && <><H>Goals</H>{goals.map((g) => <GoalCard key={g.ex} g={g} pic onPress={() => nav.navigate('Exercise', { id: g.ex })} />)}</>}
      <H right={<Tap onPress={() => nav.navigate('Month')} style={{ paddingHorizontal: 4 }}><T w="s" c={t.blue}>In review</T></Tap>}>Training days</H>
      <Grid sessions={sessions} w={win - 40} />
      <MuscleRanks />
      <H>This week</H>
      <Choice value={view} onChange={setView} options={[{ v: 'sets', t: 'Sets this week' }, { v: 'rest', t: 'Recovery' }]} />
      <T c={t.sub} style={{ marginTop: 12, marginBottom: 10 }}>{view === 'rest'
        ? tired.length ? `Still recovering: ${names(tired)}.` : 'Everything is fresh.'
        : under.length === 0 ? `Everything is near ${goal} hard sets.` : under.length > 5 ? `Aim for about ${goal} hard sets per muscle.` : `Light on ${names(under)}.`}</T>
      <View style={{ flexDirection: 'row', justifyContent: 'center' }}><BodyMap side="front" height={250} fills={fills} base={t.body} /><BodyMap side="back" height={250} fills={fills} base={t.body} /></View>
      <View style={{ gap: 9, marginTop: 14 }}>
        {TRACKED.map((m) => { const n = week[m] ?? 0, r = ready[m] ?? 1; return (
          <View key={m} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} accessible accessibilityLabel={view === 'rest' ? `${MUSCLE_LABEL[m]}, ${Math.round(r * 100)} percent recovered` : `${MUSCLE_LABEL[m]}, ${n} of ${goal} sets`}>
            <T size={15} style={{ width: 88 }}>{MUSCLE_LABEL[m]}</T>
            <View style={{ flex: 1 }}><Bar value={view === 'rest' ? r : n / goal} h={12} color={tone(m)} bg={t.panel} /></View>
            <T w="b" size={15} style={{ width: 46, textAlign: 'right' }}>{view === 'rest' ? `${Math.round(r * 100)}%` : n}</T>
          </View>); })}
      </View>
      <T size={14} c={t.sub} style={{ marginTop: 10 }}>{view === 'rest' ? 'A rough guess from how many sets you did and how long ago. Go by how you feel first.' : 'A muscle that only helps counts as half a set.'}</T>
      {cur && (
        <>
          <H>Strength</H>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingBottom: 14 }}>
            {lifts.map((q) => { const on = q.id === cur.id; return <Tap key={q.id} role="radio" on={on} label={BY_ID[q.id].name} onPress={() => setLift(q.id)}><Thumb id={q.id} size={68} bg={on ? t.ink : t.panel} c={on ? t.bg : t.ink} /></Tap>; })}
          </ScrollView>
          <T w="b" size={18} style={{ marginBottom: 2 }}>{BY_ID[cur.id].name}</T>
          <Line key={cur.id} points={cur.h.map((p) => ({ t: p.t, v: heap(Math.max(...p.sets.map(oneRepMax))) }))} unit={LU()} label="Estimated one-rep max" />
          {isStalled(cur.h) && <T c={t.red}>No progress in three sessions. Try a swap or an easier week.</T>}
        </>
      )}
      {best.length > 0 && (
        <>
          <H>Records</H>
          {best.slice(0, more ? undefined : 4).map((b, i) => <ExRow key={b.ex} id={b.ex} first={i === 0} sub={shortDate(b.t)} onPress={() => nav.navigate('Exercise', { id: b.ex })} right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><T w="x" size={28}>{lift(b.w)} × {b.r}</T><LiftChip ex={b.ex} size={48} /></View>} />)}
          {best.length > 4 && <Btn title={more ? 'Show fewer' : `Show all ${best.length}`} h={48} style={{ marginTop: 6 }} onPress={() => setMore(!more)} />}
        </>
      )}
      <H right={<Btn title="Add" h={44} icon="plus" onPress={() => { setVal(part === 'weight' ? bodyNow(body0?.lb ?? body[body.length - 1]?.lb ?? spec.from) : series[series.length - 1]?.v ?? tape(spec.from)); setOpen(true); }} />}>Measurements</H>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingBottom: 12 }}>
        {PARTS.map((p) => { const on = p.v === part; return <Tap key={p.v} role="radio" on={on} onPress={() => setPart(p.v)} style={{ paddingHorizontal: 16, borderRadius: 22, backgroundColor: on ? t.ink : t.panel }}><T w="s" size={16} c={on ? t.bg : t.ink}>{p.t}</T></Tap>; })}
      </ScrollView>
      {series.length > 1 ? <Line key={part} points={series} unit={unit} label={spec.t} say={part === 'weight' && inStone() ? (v) => bodyText(unbody(v)) : undefined} /> : <T c={t.sub}>{series.length ? `${part === 'weight' ? bodyText(body[0].lb) : `${series[0].v} ${unit}`} on ${shortDate(series[0].t)}. Add another to see the trend.` : part === 'weight' ? 'Weigh in once or twice a week, in the morning.' : 'Once every two weeks or so is plenty.'}</T>}
      <Tap label="Health" onPress={() => nav.navigate('Health')} style={{ marginTop: 28, backgroundColor: FIELD.red.bg, borderRadius: 22, padding: 20, flexDirection: 'row', alignItems: 'center' }}><View style={{ flex: 1 }}><T w="x" size={36} c="#FFFFFF">Health</T><T size={15} c="#FFFFFF">Sleep, heart rate, steps and weight from your watch</T></View><Icon name="heart" size={44} c="#FFFFFF" /></Tap>
      <Tap label="Progress photos" onPress={() => nav.navigate('Photos')} style={{ marginTop: 10, backgroundColor: '#FF9CC2', borderRadius: 22, padding: 20, flexDirection: 'row', alignItems: 'center' }}><View style={{ flex: 1 }}><T w="x" size={36} c="#101114">Progress photos</T><T size={15} c="#101114">First and latest, side by side</T></View><Icon name="camera" size={44} c="#101114" /></Tap>
      <H right={sessions.length > 0 ? <Tap onPress={() => nav.navigate('History')} style={{ paddingHorizontal: 4 }}><T w="s" c={t.blue}>See all</T></Tap> : undefined}>Past workouts</H>
      {sessions.slice(-4).reverse().map((q, i) => <SessionRow key={q.id} s={q} first={i === 0} />)}
      {!sessions.length && <T c={t.sub}>None yet.</T>}
      <Sheet open={open} onClose={() => setOpen(false)} title={`${spec.t} today`}>
        {part === 'weight' ? <WeightDial key={`w${open}`} lb={unbody(val)} onChange={(lb) => setVal(bodyNow(lb))} /> : <Ruler key={`${part}${open}`} label={spec.t} unit={unit} value={val} step={0.5} span={TU() === 'cm' ? 30 : 12} onChange={setVal} />}
        <Btn title="Save" bg={t.ink} c={t.bg} style={{ marginTop: 18 }} onPress={save} />
      </Sheet>
      <MedalSheet m={medal} onClose={() => setMedal(null)} />
      </View>
    </ScrollView>
    <Roof bg={f.bg} c={f.ink} />
  </>);
}

export function History() {
  const nav = useNavigation<Nav>(); const t = useTheme(); const sessions = useApp((s) => s.sessions), list = useApp((s) => s.workouts);
  const [back, setBack] = useState(0);
  const m0 = new Date(); m0.setDate(1); m0.setHours(0, 0, 0, 0); m0.setMonth(m0.getMonth() - back);
  const m1 = new Date(m0); m1.setMonth(m1.getMonth() + 1);
  const lead = (m0.getDay() + 6) % 7, n = new Date(m1.getTime() - 43200000).getDate();
  const here = sessions.filter((q) => q.start >= m0.getTime() && q.start < m1.getTime()), runs = useApp((q) => q.cardio).filter((q) => q.t >= m0.getTime() && q.t < m1.getTime());
  const cells = [...Array<null>(lead).fill(null), ...Array.from({ length: n }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  return (
    <Page title="Past workouts" onBack={() => nav.goBack()}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><T w="b" size={21} style={{ flex: 1 }}>{m0.toLocaleDateString('en-CA', { month: 'long', year: 'numeric' })}</T><IconTap name="back" label="Month before" onPress={() => setBack(back + 1)} />{back > 0 && <IconTap name="next" label="Month after" onPress={() => setBack(back - 1)} />}</View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <T key={d} size={14} c={t.sub} center style={{ width: `${100 / 7}%`, marginBottom: 4 }}>{d}</T>)}
        {cells.map((d, i) => {
          const hit = d ? here.find((q) => new Date(q.start).getDate() === d) : undefined, f = hit ? FIELD[tagOf(hit, list).color] : undefined, now = back === 0 && d === new Date().getDate();
          return <View key={i} style={{ width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 2 }}>{d ? <Tap disabled={!hit} keep label={`${d}${hit ? `, ${tagOf(hit, list).name}` : ''}`} onPress={hit ? () => nav.navigate('Log', { id: hit.id }) : undefined} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', backgroundColor: f?.bg, borderWidth: now ? 2.5 : 0, borderColor: t.ink }}><T w={hit ? 'b' : 'r'} size={16} c={f?.ink ?? t.ink}>{d}</T></Tap> : <View style={{ height: 44 }} />}</View>;
        })}
      </View>
      <H>{here.length === 1 ? '1 workout' : `${here.length} workouts`}</H>
      {[...here].reverse().map((q, i) => <SessionRow key={q.id} s={q} first={i === 0} />)}
      {!here.length && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><Crew who="bumper" mood="sleep" color="black" size={120} /><T c={t.sub} style={{ flex: 1 }}>Nothing logged this month.</T></View>}
      {runs.length > 0 && <><H>Cardio</H>{[...runs].reverse().map((q, i) => <CardioRow key={q.id} q={q} first={i === 0} />)}</>}
    </Page>
  );
}

function Summary({ s, next }: { s: Session; next: boolean }) {
  const t = useTheme(); const all = useApp((q) => q.sessions), settings = useApp((q) => q.settings), place = useApp((q) => q.place);
  return <>{s.items.map((q, i) => {
    const x = BY_ID[q.ex], g = suggest(x, all, settings, place);
    return <ExRow key={i} id={q.ex} first={i === 0} sub={q.sets.map((k) => amount(x.kind, k.w, k.r)).join(', ')} right={next ? <View style={{ alignItems: 'flex-end' }}><T size={14} c={t.sub}>Next time</T><View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>{g.dir === 'up' && <Icon name="up" size={16} w={3} c={t.green} />}<T w="x" size={26}>{x.kind === 'weight' ? liftText(g.w) : `${g.aim} ${x.kind === 'time' ? 'sec' : 'reps'}`}</T></View>{x.kind === 'weight' && g.dir === 'same' && <T size={14} c={t.sub}>Aim for {g.aim}</T>}</View> : undefined} />;
  })}</>;
}
/** What the crew makes of it. The face and the words follow how you say it went. */
function Reaction({ s }: { s: Session }) {
  const t = useTheme(), all = useApp((q) => q.sessions), goal = useApp((q) => q.weekGoal), list = useApp((q) => q.workouts), aims = useApp((q) => q.aims), say = useMemo(() => afterWorkout(s, all, goal, aims), [s, all, goal, aims]), wide = say.who === 'bumper' && (say.mood === 'strong' || say.mood === 'stress'), size = wide ? 176 : 146;
  return (
    <View style={{ backgroundColor: t.panel, borderRadius: 26, padding: 14, marginTop: 18 }}>
      <Pop key={`${say.mood}${say.h}`} by="up" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {say.who === 'bumper' ? <Crew who="bumper" mood={say.mood} color={tagOf(s, list).color} size={size} /> : say.who === 'hundo' ? <Crew who="hundo" mood={say.mood} size={size} /> : <Crew who="bell" mood={say.mood} size={size} />}
        <View style={{ flex: 1 }}><T w="x" size={32}>{say.h}</T><T size={16} style={{ marginTop: 4 }}>{say.p}</T></View>
      </Pop>
      <T w="s" size={15} style={{ marginTop: 10, marginBottom: 6 }}>How did it go?</T>
      <FeelPick s={s} bg={t.bg} />
    </View>
  );
}
function FeelPick({ s, bg }: { s: Session; bg?: string }) { return <Choice bg={bg} value={s.feel ?? 0} onChange={(v) => set((q) => ({ sessions: q.sessions.map((k) => (k.id === s.id ? { ...k, feel: v === s.feel ? undefined : (v as 1 | 2 | 3) } : k)) }))} options={[{ v: 1, t: 'Easy' }, { v: 2, t: 'Good' }, { v: 3, t: 'Hard' }]} />; }
/** How it went, in your own words. */
function Feel({ s, asked }: { s: Session; asked?: boolean }) {
  const put = (p: Partial<Session>) => set((q) => ({ sessions: q.sessions.map((k) => (k.id === s.id ? { ...k, ...p } : k)) }));
  return <>{asked ? <H>Notes</H> : <><H>How did it go?</H><FeelPick s={s} /><View style={{ height: 10 }} /></>}<Field label="Workout note" multiline value={s.note ?? ''} onChangeText={(note) => put({ note })} placeholder="Anything worth remembering" /></>;
}
export function Done() {
  const ins = useSafeAreaInsets();
  const nav = useNavigation<Nav>(); const t = useTheme(); const { id } = useRoute<RouteProp<Routes, 'Done'>>().params;
  const all = useApp((q) => q.sessions), s = all.find((q) => q.id === id);
  const list = useApp((q) => q.workouts), tag = s ? tagOf(s, list) : null, f = FIELD[tag?.color ?? 'blue'];
  const goals = useApp((q) => q.goals), [poster, setPoster] = useState(false), hitGoals = goals.filter((g) => s?.items.some((i) => i.ex === g.ex));
  useEffect(() => { syncHealth(true); noise('win'); }, []);
  const [lit, setLit] = useState(0), fresh = useMedals().filter((m) => m.at === s?.start);
  const full = useMemo(() => Object.entries(shade(s?.items.map((q) => q.ex) ?? [], f.worked, f.helped)), [s, f]);
  // Muscles light up one after the other.
  useEffect(() => { if (lit >= full.length) return; const k = setTimeout(() => setLit(lit + 1), lit ? 85 : 350); return () => clearTimeout(k); }, [lit, full.length]);
  const fills = useMemo(() => Object.fromEntries(full.slice(0, lit)), [full, lit]);
  const rank = useRank(), up = rank.ups.find((q) => q.id === s?.id), [show, setShow] = useState(false), after = lit >= full.length;
  // The rank comes last, once the muscles have lit up.
  useEffect(() => { if (!up || !after) return; const k = setTimeout(() => setShow(true), 900); return () => clearTimeout(k); }, [!!up, after]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!s) return null;
  const sets = s.items.reduce((n, q) => n + q.sets.length, 0), first = all.length === 1;
  return (<>
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={{ backgroundColor: f.bg, paddingTop: ins.top + 24, paddingBottom: 20 }}><View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}><T w="x" size={66} c={f.ink} accessibilityRole="header" style={{ letterSpacing: -0.5 }}>{tag!.name} done</T></View><View style={{ paddingHorizontal: 20, flexDirection: 'row', width: '100%', maxWidth: 600, alignSelf: 'center' }}>
        <View style={{ flex: 1, paddingTop: 10 }}><View><T w="b" size={18} c={f.ink}>{sets} {sets === 1 ? 'set' : 'sets'}</T><T c={f.ink}>{minutes(s)}</T></View></View>
        <View style={{ flexDirection: 'row', marginRight: -10 }}><Burst fire={lit >= full.length ? 1 : 0} /><BodyMap side="front" height={210} fills={fills} base={f.body} /><View style={{ marginLeft: -20 }}><BodyMap side="back" height={210} fills={fills} base={f.body} /></View></View>
      </View></View>
      <View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}><Reaction s={s} /><Btn title={first ? 'Put your first workout on your story' : 'Put it on your story'} icon="out" bg={t.ink} c={t.bg} style={{ marginTop: 12 }} onPress={() => setPoster(true)} />{fresh.length > 0 && <><H>{fresh.length === 1 ? 'New plate for the rack' : 'New plates for the rack'}</H><View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 16 }}>{fresh.map((m, i) => <View key={m.id} style={{ alignItems: 'center' }}><SpinMedal m={m} size={fresh.length > 1 ? 130 : 190} wait={900 + i * 350} /><T w="b" size={17} style={{ marginTop: 6 }}>{m.name}</T></View>)}</View></>}<H>Your rank</H><RankRow /><H>What you did</H>{hitGoals.map((g) => <View key={g.ex} style={{ marginTop: 10 }}><GoalCard g={g} pic onPress={() => nav.navigate('Exercise', { id: g.ex })} /></View>)}<Summary s={s} next /><Feel s={s} asked /><ShareSheet s={s} open={poster} onClose={() => setPoster(false)} /><Btn title="Back to Today" style={{ marginTop: 20 }} onPress={() => nav.popToTop()} /></View>
    </ScrollView>
    <Roof bg={f.bg} c={f.ink} />
    {show && up && <RankUpShow up={up} onClose={() => setShow(false)} />}
  </>);
}
export function Log() {
  const nav = useNavigation<Nav>(); const t = useTheme(); const { id } = useRoute<RouteProp<Routes, 'Log'>>().params;
  const s = useApp((q) => q.sessions).find((q) => q.id === id), list = useApp((q) => q.workouts), busy = useApp((q) => !!q.active); const [ask, setAsk] = useState(false), [poster, setPoster] = useState(false);
  if (!s) return null;
  const tag = tagOf(s, list);
  const again = () => { startWorkout({ id: s.day, name: tag.name, color: tag.color }, s.items.filter((q) => BY_ID[q.ex]).map((q) => ({ ex: q.ex, sets: Math.max(1, q.target), pair: q.pair }))); nav.navigate('Workout'); };
  return (
    <Page title={tag.name} onBack={() => nav.goBack()}>
      <T c={t.sub} style={{ marginBottom: 10 }}>{new Date(s.start).toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' })}, {minutes(s)}</T>{(s.split || s.from) && <T w="b" style={{ marginTop: -6, marginBottom: 10 }}>{s.split ? `From ${s.split}` : `Brought in from ${s.from}`}</T>}
      <Summary s={s} next={false} />
      <Feel s={s} />
      <Btn title="Put it on your story" icon="out" style={{ marginTop: 20 }} onPress={() => setPoster(true)} />
      <ShareSheet s={s} open={poster} onClose={() => setPoster(false)} />
      {!busy && <Btn title="Do this one again" icon="repeat" bg={FIELD[tag.color].bg} c={FIELD[tag.color].ink} style={{ marginTop: 10 }} onPress={again} />}
      <Btn title="Delete from history" icon="trash" c={t.red} style={{ marginTop: 10 }} onPress={() => setAsk(true)} />
      <Sheet open={ask} onClose={() => setAsk(false)} title="Delete this session?"><T style={{ marginBottom: 16 }}>Its sets stop counting toward your suggestions. This cannot be undone.</T><Btn title="Delete from history" bg={PLATE.red} onPress={() => { setAsk(false); nav.goBack(); set((q) => ({ sessions: q.sessions.filter((k) => k.id !== id) })); }} /></Sheet>
    </Page>
  );
}
