import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { FoodPic, MACRO } from '../Plate';
import { portion, type Meal, type Pick } from '../food';
import { tick } from '../lib/haptic';
import { set } from '../store';
import { useTheme } from '../theme';
import { Bar, Btn, Choice, Sheet, Stepper, T, Tap } from '../ui';

export const MEALS: { v: Meal; t: string }[] = [{ v: 'breakfast', t: 'Breakfast' }, { v: 'lunch', t: 'Lunch' }, { v: 'dinner', t: 'Dinner' }, { v: 'snack', t: 'Snack' }];
let n = 0;
export function addFood(day: string, meal: Meal, x: Pick) { tick(); set((s) => ({ food: { ...s.food, [day]: [...(s.food[day] ?? []), { ...x, meal, id: `${Date.now()}-${n++}` }] } })); }

/** How much of it, with the numbers moving as you change it. */
export function Portion({ food, meal, onClose, onAdd, verb = 'Put it on the plate', extra }: { food: Pick | null; meal: Meal; onClose: () => void; onAdd: (x: Pick, m: Meal) => void; verb?: string; extra?: React.ReactNode }) {
  const t = useTheme(); const [g, setG] = useState(100), [m, setM] = useState<Meal>(meal), [held, setHeld] = useState<Pick | null>(food);
  useEffect(() => { if (food) { setHeld(food); setG(food.g ?? 100); setM(meal); } }, [food, meal]);
  const base = held; if (!base) return null;
  const x = base.per ? portion(base, g) : base, all = Math.max(1, x.p * 4 + (x.c ?? 0) * 4 + (x.f ?? 0) * 9), one = base.g ?? 100;
  const quick = [...new Set([0.5, 1, 1.5, 2].map((k) => Math.round(one * k)))];
  return (
    <Sheet open={!!food} onClose={onClose} title={base.name}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 14 }}>
        <View style={{ width: 104, height: 104, borderRadius: 52, backgroundColor: '#FFFFFF', borderWidth: 6, borderColor: '#E9EBF0', alignItems: 'center', justifyContent: 'center' }}><FoodPic name={base.name} size={62} /></View>
        <View style={{ flex: 1 }}><T w="x" size={72}>{x.kcal}</T><T c={t.sub} size={15}>calories{base.per ? ` in ${g} g` : ''}</T></View>
      </View>
      <View style={{ gap: 9, marginBottom: 16 }}>{([['Protein', x.p, 4, MACRO.p], ['Carbs', x.c, 4, MACRO.c], ['Fat', x.f, 9, MACRO.f]] as [string, number | undefined, number, string][]).filter(([, v]) => v !== undefined).map(([k, v, e, c]) => <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><T size={15} style={{ width: 60 }}>{k}</T><View style={{ flex: 1 }}><Bar value={((v ?? 0) * e) / all} h={12} color={c} bg={t.panel} /></View><T w="b" size={15} style={{ width: 44, textAlign: 'right' }}>{v} g</T></View>)}</View>
      {!!base.per && <><View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>{quick.map((q, i) => <Tap key={q} role="radio" on={q === g} label={`${q} grams`} onPress={() => { tick(); setG(q); }} style={{ flex: 1, minHeight: 52, borderRadius: 12, alignItems: 'center', backgroundColor: q === g ? t.ink : t.panel }}><T w="b" size={16} c={q === g ? t.bg : t.ink}>{['Half', 'One', '1.5', 'Two'][i]}</T><T size={13} c={q === g ? t.bg : t.sub}>{q} g</T></Tap>)}</View><Stepper label="Amount" unit="g" value={g} step={5} min={5} max={2000} big={46} onChange={setG} /></>}
      <Choice style={{ marginTop: 16 }} value={m} onChange={setM} options={MEALS} />
      <Btn title={verb} bg={t.ink} c={t.bg} h={60} style={{ marginTop: 16 }} onPress={() => onAdd(x, m)} />
      {extra}
    </Sheet>
  );
}
