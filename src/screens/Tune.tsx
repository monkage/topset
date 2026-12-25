import { LU } from '../units';
import React, { useState } from 'react';
import { View } from 'react-native';
import { BY_ID } from '../data/exercises';
import { rangeFor, type Range } from '../engine';
import { get, setSettings, useApp } from '../store';
import { useTheme } from '../theme';
import { Btn, Choice, Sheet, Stepper, T } from '../ui';

const key = (r: Range) => `${r.lo}-${r.hi}`;
/** A few common ranges, or your own numbers. */
export function RangePick({ value, onChange, presets, time }: { value: Range; onChange: (r: Range) => void; presets: string[]; time?: boolean }) {
  const t = useTheme(), hit = presets.includes(key(value)), [own, setOwn] = useState(!hit), d = time ? 5 : 1, unit = time ? 'sec' : 'reps';
  return (
    <View>
      <Choice value={own || !hit ? 'own' : key(value)} onChange={(v) => { if (v === 'own') setOwn(true); else { const [lo, hi] = v.split('-').map(Number); setOwn(false); onChange({ lo, hi }); } }} options={[...presets.map((v) => ({ v, t: v.replace('-', ' to ') })), { v: 'own', t: 'My own' }]} />
      {(own || !hit) && <View style={{ marginTop: 14 }}>
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <View style={{ flex: 1 }}><T c={t.sub} center size={15}>From</T><Stepper label={`Lowest ${unit}`} unit={unit} value={value.lo} step={d} min={d} max={time ? 300 : 50} big={44} onChange={(lo) => onChange({ lo, hi: Math.max(lo, value.hi) })} /></View>
          <View style={{ flex: 1 }}><T c={t.sub} center size={15}>To</T><Stepper label={`Highest ${unit}`} unit={unit} value={value.hi} step={d} min={d} max={time ? 300 : 50} big={44} onChange={(hi) => onChange({ lo: Math.min(value.lo, hi), hi })} /></View>
        </View>
      </View>}
    </View>
  );
}
const JUMPS = { lb: [1, 1.5, 2.5, 5, 10], kg: [1, 1.25, 2, 2.5, 5] };
/** How much each tap changes the weight. It remembers the last pick for this exercise, at this place. */
export function JumpRow({ id, value }: { id: string; value: number }) {
  const t = useTheme(), place = useApp((q) => q.active?.place ?? q.place), kg = LU() === 'kg', all = JUMPS[LU()], list = all.includes(value) ? all : [...all, value].sort((a, b) => a - b);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 }}>
      <T size={15} c={t.sub}>Go by</T>
      <Choice style={{ flex: 1 }} value={value} onChange={(n) => patchPer(id, place === 'home' ? (kg ? { kgHome: n } : { stepHome: n }) : kg ? { kg: n } : { step: n })} options={list.map((v) => ({ v, t: String(v) }))} />
      <T size={15} c={t.sub}>{LU()}</T>
    </View>
  );
}

export const patchPer = (id: string, p: { lo?: number; hi?: number; step?: number; stepHome?: number; kg?: number; kgHome?: number }) => setSettings({ per: { ...get().settings.per, [id]: { ...get().settings.per[id], ...p } } });
/** Reps for one exercise. */
export function TuneSheet({ id, open, onClose }: { id: string; open: boolean; onClose: () => void }) {
  const t = useTheme(), s = useApp((q) => q.settings), x = BY_ID[id], own = !!s.per[id]?.lo;
  return (
    <Sheet open={open} onClose={onClose} title={x.name}>
      <T w="b" style={{ marginBottom: 8 }}>{x.kind === 'time' ? 'Seconds per set' : 'Reps per set'}</T>
      <RangePick key={id + (own ? 1 : 0)} time={x.kind === 'time'} value={rangeFor(x, s)} onChange={(r) => patchPer(id, r)} presets={x.kind === 'time' ? ['20-45', '30-60'] : x.kind === 'reps' ? ['8-10', '10-15', '12-20'] : ['6-10', '8-10', '8-12']} />
      <T size={15} c={t.sub} style={{ marginTop: 18 }}>This changes {x.name.toLowerCase()} only. The rest follow Settings.</T>
      {own && <Btn title="Use my usual again" h={50} style={{ marginTop: 12 }} onPress={() => patchPer(id, { lo: undefined, hi: undefined })} />}
      <Btn title="Done" bg={t.ink} c={t.bg} style={{ marginTop: 12 }} onPress={onClose} />
    </Sheet>
  );
}
