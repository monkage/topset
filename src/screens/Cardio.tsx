import { far, FU, unfar } from '../units';
import React, { useState } from 'react';
import { View } from 'react-native';
import { CARDIO, type Cardio, type CardioKind } from '../health';
import { MoveFigure } from '../Figure';
import { cheer } from '../lib/haptic';
import { set } from '../store';
import { syncHealth } from '../sync';
import { useTheme } from '../theme';
import { Btn, Icon, Sheet, Stepper, T, Tap, shortDate } from '../ui';

const KINDS = Object.keys(CARDIO) as CardioKind[];
/** Log a walk, run or ride after the fact. */
export function CardioSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTheme(), [kind, setKind] = useState<CardioKind>('walk'), [min, setMin] = useState(20), [km, setKm] = useState(0), k = CARDIO[kind];
  const save = () => { const at = Date.now(); set((s) => ({ cardio: [...s.cardio, { id: `c${at}`, t: at, kind, min, km: k.dist && km ? unfar(km) : undefined }] })); cheer(); onClose(); setKm(0); setTimeout(() => syncHealth(true), 400); };
  return (
    <Sheet open={open} onClose={onClose} title="Log cardio">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{KINDS.map((q) => { const on = q === kind; return <Tap key={q} role="radio" on={on} label={CARDIO[q].name} onPress={() => setKind(q)} style={{ flexBasis: '22%', flexGrow: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 16, backgroundColor: on ? t.ink : t.panel }}><MoveFigure id={CARDIO[q].pic} size={58} ink={on ? t.bg : t.ink} bg={on ? t.ink : t.panel} soft={on ? t.sub : t.line} play={on && open} /><T w="s" size={14} c={on ? t.bg : t.ink}>{CARDIO[q].name}</T></Tap>; })}</View>
      <View style={{ flexDirection: 'row', gap: 16, marginTop: 18 }}>
        <Stepper type label="Minutes" unit="min" value={min} step={5} min={1} max={600} big={54} onChange={setMin} />
        {k.dist && <Stepper type label="Distance" unit={FU()} value={km} step={0.5} min={0} max={300} big={54} onChange={setKm} />}
      </View>
      {k.dist && km > 0 && <T c={t.sub} center style={{ marginTop: 10 }}>{kind === 'bike' ? `${(km / (min / 60)).toFixed(1)} ${FU() === 'mi' ? 'mph' : 'km/h'}` : `${Math.floor(min / km)}:${String(Math.round(((min / km) % 1) * 60) % 60).padStart(2, '0')} per ${FU() === 'mi' ? 'mile' : 'km'}`}</T>}
      <Btn title="Save" bg={t.ink} c={t.bg} h={60} style={{ marginTop: 18 }} onPress={save} />
    </Sheet>
  );
}
export function CardioRow({ q, first }: { q: Cardio; first: boolean }) {
  const t = useTheme(), k = CARDIO[q.kind], [ask, setAsk] = useState(false);
  return (
    <>
      <Tap label={`${k.name}, ${q.min} minutes`} onPress={() => setAsk(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10, borderTopWidth: first ? 0 : 1, borderColor: t.line }}>
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.panel, alignItems: 'center', justifyContent: 'center' }}><Icon name="heart" size={22} /></View>
        <View style={{ flex: 1 }}><T w="b" size={17}>{k.name}</T><T size={15} c={t.sub}>{shortDate(q.t)}, {q.min} min{q.km ? `, ${far(q.km)} ${FU()}` : ''}</T></View>
      </Tap>
      <Sheet open={ask} onClose={() => setAsk(false)} title={`${k.name}, ${shortDate(q.t)}`}><Btn title="Delete it" icon="trash" c={t.red} onPress={() => { setAsk(false); set((s) => ({ cardio: s.cardio.filter((c) => c.id !== q.id) })); }} /></Sheet>
    </>
  );
}
