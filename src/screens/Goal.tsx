import { lift, liftText, LU, luWord, unlift } from '../units';
import React, { useState } from 'react';
import { View } from 'react-native';
import { BY_ID } from '../data/exercises';
import { goalState, historyOf, perHand, stepOf, type Goal } from '../engine';
import { set, useApp } from '../store';
import { Crew } from '../crew/Crew';
import { PLATE, useTheme } from '../theme';
import { Bar, Btn, Sheet, Stepper, T, Tap, Thumb } from '../ui';

const when = (t: number) => new Date(t).toLocaleDateString('en-CA', { month: 'long', day: 'numeric' });
/** A target weight, how far along you are, and roughly when you should get there. */
export function GoalCard({ g, pic, onPress }: { g: Goal; pic?: boolean; onPress: () => void }) {
  const t = useTheme(), sessions = useApp((s) => s.sessions), q = goalState(g, sessions), x = BY_ID[g.ex];
  return (
    <Tap label={`Goal: ${x.name}, ${lift(g.lb)} ${luWord()} for ${g.reps}. ${Math.round(q.pct * 100)} percent`} onPress={onPress} style={{ backgroundColor: q.done ? PLATE.green : t.panel, borderRadius: 20, padding: 16, marginBottom: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        {pic && <Thumb id={g.ex} size={64} bg="transparent" c={q.done ? '#FFFFFF' : t.ink} />}
        <View style={{ flex: 1 }}>{pic && <T w="b" size={16} c={q.done ? '#FFFFFF' : t.ink}>{x.name}</T>}<T w="x" size={38} c={q.done ? '#FFFFFF' : t.ink}>{liftText(g.lb)}{perHand(x) ? ' each' : ''} × {g.reps}</T></View>
        {q.done ? <Crew who="hundo" mood="flag" on="dark" size={86} style={{ marginVertical: -8 }} /> : <T w="x" size={32} c={t.ink}>{Math.round(q.pct * 100)}%</T>}
      </View>
      <View style={{ marginTop: 10 }}><Bar value={q.pct} h={14} color={q.done ? '#FFFFFF' : t.dark ? '#7FA0FF' : PLATE.blue} bg={q.done ? '#0A6B39' : t.line} /></View>
      <T w={q.eta || q.done ? 'b' : 'r'} size={15} c={q.done ? '#FFFFFF' : q.eta ? t.ink : t.sub} style={{ marginTop: 8 }}>{q.eta ? `At this pace, around ${when(q.eta)}.` : q.why}</T>
    </Tap>
  );
}
export function GoalSheet({ id, open, onClose }: { id: string; open: boolean; onClose: () => void }) {
  const t = useTheme(), s = useApp((q) => q), x = BY_ID[id], old = s.goals.find((g) => g.ex === id), h = historyOf(id, s.sessions), top = Math.max(0, ...h.slice(-6).flatMap((p) => p.sets.map((q) => q.w))), step = stepOf(x, s.settings, s.place);
  const [lb, setLb] = useState(() => { if (old) return old.lb; const k = LU() === 'kg' ? Math.max(1, step) : 5; return unlift(Math.max(k, Math.round((lift(top || x.start) * 1.2) / k) * k)); }), [reps, setReps] = useState(old?.reps ?? 8);
  const save = () => { const best = Math.max(0, ...h.slice(-6).flatMap((p) => p.sets.map((q) => q.w * (1 + q.r / 30)))); set({ goals: [...s.goals.filter((g) => g.ex !== id), { ex: id, lb, reps, t: Date.now(), from: best }] }); onClose(); };
  return (
    <Sheet open={open} onClose={onClose} title={`Goal for ${x.name.toLowerCase()}`}>
      {top > 0 && <T c={t.sub} style={{ marginBottom: 12 }}>Your heaviest lately is {liftText(top)}.</T>}
      <View style={{ flexDirection: 'row', gap: 16 }}><Stepper type signs label="Goal weight" unit={perHand(x) ? `${LU()} each` : LU()} value={lift(lb)} step={LU() === 'kg' ? step : Math.max(step, 2.5)} min={1} max={1500} big={54} onChange={(n) => setLb(unlift(n))} /><Stepper type label="Goal reps" unit="reps" value={reps} step={1} min={1} max={30} big={54} onChange={setReps} /></View>
      <Btn title={old ? 'Update goal' : 'Set goal'} bg={t.ink} c={t.bg} h={60} style={{ marginTop: 18 }} onPress={save} />
      {old && <Btn title="Remove goal" c={t.red} h={50} style={{ marginTop: 10 }} onPress={() => { set({ goals: s.goals.filter((g) => g.ex !== id) }); onClose(); }} />}
    </Sheet>
  );
}
