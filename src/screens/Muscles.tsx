import { useNavigation } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { BY_ID, MUSCLE_LABEL, type Muscle } from '../data/exercises';
import { BodyMap } from '../ui';
import { Badge, lookOf } from '../form/Form';
import type { Nav } from '../nav';
import { balance, muscleRanks, OTHERS, RATED, type MuscleRank } from '../rank/muscle';
import { MARK, rankName } from '../rank/rank';
import { useApp } from '../store';
import { useTheme } from '../theme';
import { Bar, Icon, Sheet, T, Tap, amount, shortDate } from '../ui';
import { Line } from './Chart';
import { useWho } from './Ranks';
import { ExRow, H } from './shared';

const MANY: Muscle[] = ['deltoids', 'biceps', 'triceps', 'quadriceps', 'hamstring', 'gluteal', 'trapezius', 'forearm', 'calves', 'abs', 'obliques', 'adductors'];
const is = (m: Muscle) => (MANY.includes(m) ? 'are' : 'is');
const moved = (q: MuscleRank) => (q.change === null ? null : Math.abs(q.change) < 2 ? 'Steady' : `${q.change > 0 ? 'Up' : 'Down'} ${Math.abs(q.change)}%`);
/** A rank for each muscle, and whether it is getting stronger. */
export function MuscleRanks() {
  const t = useTheme(), sessions = useApp((s) => s.sessions), goal = useApp((s) => s.settings.weeklySets), who = useWho(), nav = useNavigation<Nav>(), [open, setOpen] = useState<Muscle | null>(null);
  const list = useMemo(() => muscleRanks(sessions, who), [sessions, who]), b = useMemo(() => balance(list), [list]), by = (m: Muscle) => list.find((q) => q.m === m)!;
  const rated = RATED.map(by), rest = OTHERS.map(by).filter((q) => q.trend.length > 1), any = rated.some((q) => q.step !== null), q = open ? by(open) : null;
  const fills = useMemo(() => Object.fromEntries(list.filter((k) => k.step !== null).map((k) => [k.m, lookOf(k.step!).bg])) as Partial<Record<Muscle, string>>, [list]);
  const Move = ({ q: k }: { q: MuscleRank }) => { const w = moved(k); return w ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>{w !== 'Steady' && <Icon name={k.change! > 0 ? 'up' : 'down'} size={16} w={3} c={k.change! > 0 ? t.green : t.red} />}<T w="b" size={15} c={w === 'Steady' ? t.sub : k.change! > 0 ? t.green : t.red}>{w === 'Steady' ? w : `${Math.abs(k.change!)}%`}</T></View> : null; };
  const Row = ({ k, first }: { k: MuscleRank; first: boolean }) => <Tap label={`${MUSCLE_LABEL[k.m]}, ${k.step === null ? 'no rank yet' : rankName(k.step)}${moved(k) ? `, ${moved(k)}` : ''}`} onPress={() => setOpen(k.m)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 12, borderTopWidth: first ? 0 : 1, borderColor: t.line, paddingVertical: 7, minHeight: 66 }}>
    {k.step === null ? RATED.includes(k.m) && <View style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: t.panel }} /> : <View style={{ backgroundColor: lookOf(k.step).bg, borderRadius: 14 }}><Badge step={k.step} size={52} /></View>}
    <View style={{ flex: 1 }}><T w="b" size={18}>{MUSCLE_LABEL[k.m]}</T><T size={15} c={t.sub}>{k.step === null ? (RATED.includes(k.m) ? 'No lift to go by yet' : `${k.sets} sets a week`) : k.old ? `${rankName(k.step)}, a while ago` : rankName(k.step)}</T></View><Move q={k} /><Icon name="next" size={18} c={t.sub} />
  </Tap>;
  return (
    <View>
      <H>Muscle ranks</H>
      {!any ? <T c={t.sub}>Log a few lifts and every muscle gets its own rank here.</T> : <>
        {b && <T w="b" size={18} style={{ marginBottom: 12 }}>{MUSCLE_LABEL[b.top]} {is(b.top)} your strongest. {b.low ? `${MUSCLE_LABEL[b.low]} ${is(b.low)} falling behind.` : 'Nothing is falling behind.'}</T>}
        <View style={{ flexDirection: 'row', justifyContent: 'center', marginBottom: 8 }}><BodyMap side="front" height={230} fills={fills} base={t.body} onPress={(m) => (by(m)?.step !== null ? setOpen(m) : undefined)} /><BodyMap side="back" height={230} fills={fills} base={t.body} onPress={(m) => (by(m)?.step !== null ? setOpen(m) : undefined)} /></View>
        {rated.map((k, i) => <Row key={k.m} k={k} first={!i} />)}
        {rest.length > 0 && <><T w="b" size={17} style={{ marginTop: 18 }}>Progress only</T><T size={15} c={t.sub} style={{ marginBottom: 4 }}>There are no fair numbers to rank these against.</T>{rest.map((k, i) => <Row key={k.m} k={k} first={!i} />)}</>}
        <T size={14} c={t.sub} style={{ marginTop: 10 }}>From your best lifts for each muscle in the last four months, against lifters your size. The percent is the last twelve weeks.</T></>}
      <Sheet open={!!q} onClose={() => setOpen(null)} title={q ? MUSCLE_LABEL[q.m] : ''}>{q && <View style={{ paddingBottom: 8 }}>
        {q.step !== null && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: lookOf(q.step).bg, borderRadius: 22, padding: 14, marginBottom: 16 }}><Badge step={q.step} size={92} /><View style={{ flex: 1 }}><T w="x" size={34} c={lookOf(q.step).ink}>{rankName(q.step)}</T>{q.step < 39 && <><T size={15} c={lookOf(q.step).ink} style={{ marginBottom: 6 }}>{Math.round(progress(q) * 100)}% to {rankName(q.step + 1)}</T><Bar value={progress(q)} h={9} color={lookOf(q.step).ink} bg="rgba(0,0,0,0.2)" /></>}</View></View>}
        {q.trend.length > 1 ? <Line key={q.m} points={q.trend} unit="%" label={`Strength since ${shortDate(q.trend[0].t)}`} plain say={(v) => `${v > 0 ? '+' : ''}${Math.round(v)}%`} h={180} /> : <T c={t.sub}>Train it for a few more weeks and its trend shows up here.</T>}
        <T w="b" size={17} style={{ marginTop: 14 }}>{q.sets ? `About ${q.sets} hard sets a week` : 'No sets in the last four weeks'}</T><T c={t.sub}>{q.sets >= goal * 0.8 ? 'That is plenty. Sleep, food and adding weight do the rest.' : `Around ${goal} is a good target. Another exercise for it, once a week, gets you closer.`}</T>
        {q.lifts.length > 0 && <><T w="b" size={17} style={{ marginTop: 18, marginBottom: 2 }}>What it is based on</T>{q.lifts.map((l, i) => <ExRow key={l.ex} id={l.ex} first={!i} sub={amount(BY_ID[l.ex].kind, l.w, l.r)} onPress={() => { setOpen(null); nav.navigate('Exercise', { id: l.ex }); }} />)}</>}
      </View>}</Sheet>
    </View>
  );
}
const progress = (q: MuscleRank) => (q.step === null || q.step >= 39 ? 1 : Math.max(0, Math.min(1, (q.score - MARK[q.step]) / (MARK[q.step + 1] - MARK[q.step]))));
