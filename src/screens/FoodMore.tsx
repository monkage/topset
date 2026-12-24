import React, { useMemo, useState } from 'react';
import { ActivityIndicator, TextInput, View } from 'react-native';
import { FoodPic, MACRO } from '../Plate';
import { dayKey, FOODS, portion, search, type Food, type Meal, type Pick, type Row, type Target } from '../food';
import { tick } from '../lib/haptic';
import { brands } from '../lib/lookup';
import { set, totals, useApp } from '../store';
import { F, useTheme } from '../theme';
import { Bar, Btn, Choice, Icon, Stepper, T, Tap } from '../ui';
import { Field } from './Edit';
import { addFood, MEALS } from './FoodParts';
import { IconTap, Switch } from './shared';

const n0 = (n: number) => Math.round(n).toLocaleString('en-CA');
let bigList: Row[] | undefined;
/** The big food list is only read the first time someone searches. */
export const foods = (): Row[] => (bigList ??= require('../data/foods.json') as Row[]);
/** A number you type, with its unit. */
export function Num({ label, unit, value, onChange, max = 9999, big }: { label: string; unit?: string; value: number | null; onChange: (n: number | null) => void; max?: number; big?: boolean }) {
  const t = useTheme(), [txt, setTxt] = useState<string | null>(null);
  return <View style={{ flex: 1, minWidth: 0 }}><T size={14} c={t.sub} style={{ marginBottom: 4 }}>{label}</T><View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: t.panel, borderRadius: 14, height: big ? 76 : 56, paddingHorizontal: 12 }}><TextInput accessibilityLabel={label} keyboardType="decimal-pad" selectTextOnFocus maxLength={6} value={txt ?? (value === null ? '' : String(value))} placeholder="0" placeholderTextColor={t.sub} onBlur={() => setTxt(null)} onChangeText={(v) => { const c = v.replace(',', '.').replace(/[^\d.]/g, ''), n = parseFloat(c); setTxt(c); onChange(c && !Number.isNaN(n) ? Math.min(max, n) : null); }} style={{ flex: 1, minWidth: 0, fontFamily: F.x, fontSize: big ? 52 : 32, color: t.ink, padding: 0 }} />{!!unit && <T size={15} c={t.sub}>{unit}</T>}</View></View>;
}

/** Your own calories and macros, for people who already know them. */
export function OwnNumbers({ goal, floor, onDone }: { goal: Target; floor: number; onDone: () => void }) {
  const t = useTheme(), own = useApp((s) => s.ownGoal), [kcal, setK] = useState<number | null>(goal.kcal), [p, setP] = useState<number | null>(goal.protein[0]), [c, setC] = useState<number | null>(goal.carbs), [f, setF] = useState<number | null>(goal.fat);
  const sum = (p ?? 0) * 4 + (c ?? 0) * 4 + (f ?? 0) * 9, low = (kcal ?? 0) < floor, off = Math.abs(sum - (kcal ?? 0)) > Math.max(60, (kcal ?? 0) * 0.05);
  return <View>
    <Num big label="Calories a day" unit="kcal" value={kcal} max={10000} onChange={setK} />
    <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}><Num label="Protein" unit="g" value={p} max={600} onChange={setP} /><Num label="Carbs" unit="g" value={c} max={1500} onChange={setC} /><Num label="Fat" unit="g" value={f} max={500} onChange={setF} /></View>
    <T style={{ marginTop: 12 }}>{off ? `Those three add up to ${n0(sum)} calories.` : 'The three add up to your calories.'}</T>
    {off && <Btn title={`Make the calories ${n0(sum)}`} h={46} style={{ marginTop: 8 }} onPress={() => setK(Math.round(sum))} />}
    {low && <T w="b" style={{ marginTop: 10 }}>Topset does not go under {n0(floor)} for you. Eating less than that costs muscle and energy. If a doctor or dietitian set a lower number, follow them and not an app.</T>}
    <Btn title="Use my numbers" bg={t.ink} c={t.bg} disabled={!kcal || low} style={{ marginTop: 16 }} onPress={() => { set({ ownGoal: { kcal: Math.round(kcal!), p: Math.round(p ?? 0), c: Math.round(c ?? 0), f: Math.round(f ?? 0) } }); onDone(); }} />
    {own && <Btn title="Work it out for me again" h={50} style={{ marginTop: 8 }} onPress={() => { set({ ownGoal: null }); onDone(); }} />}
  </View>;
}

/** Everything typed by hand. */
export function TypeIn({ day, meal, onDone }: { day: string; meal: Meal; onDone: () => void }) {
  const t = useTheme(), [name, setName] = useState(''), [kcal, setK] = useState<number | null>(null), [p, setP] = useState<number | null>(null), [c, setC] = useState<number | null>(null), [f, setF] = useState<number | null>(null), [g, setG] = useState<number | null>(null), [m, setM] = useState<Meal>(meal), [keep, setKeep] = useState(true);
  const sum = Math.round((p ?? 0) * 4 + (c ?? 0) * 4 + (f ?? 0) * 9), all = kcal ?? sum;
  const save = () => {
    const x: Pick = { name: name.trim() || 'Quick add', kcal: Math.round(all), p: Math.round(p ?? 0), ...(c !== null ? { c: Math.round(c) } : {}), ...(f !== null ? { f: Math.round(f) } : {}), ...(g ? { g: Math.round(g), per: [all, p ?? 0, c ?? 0, f ?? 0].map((v) => Math.round((v / g) * 1000) / 10) as [number, number, number, number] } : {}) };
    addFood(day, m, x); if (keep && name.trim()) set((o) => ({ myFoods: [x, ...o.myFoods.filter((k) => k.name !== x.name)] })); onDone();
  };
  return <View>
    <Field label="Food name" value={name} onChangeText={setName} placeholder="What was it?" maxLength={60} />
    <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}><Num label="Calories" unit="kcal" value={kcal} onChange={setK} /><Num label="Protein" unit="g" value={p} max={500} onChange={setP} /></View>
    <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}><Num label="Carbs" unit="g" value={c} max={1000} onChange={setC} /><Num label="Fat" unit="g" value={f} max={500} onChange={setF} /><Num label="Weight" unit="g" value={g} max={5000} onChange={setG} /></View>
    <T size={15} c={t.sub} style={{ marginTop: 8 }}>{kcal === null && sum > 0 ? `No calories typed, so it counts ${sum} from the protein, carbs and fat.` : 'Only fill in what you know. With the weight, you can change the portion later.'}</T>
    <Choice style={{ marginTop: 14 }} value={m} onChange={setM} options={MEALS} />
    {!!name.trim() && <Switch label="Keep it in my foods" on={keep} onPress={() => setKeep(!keep)} />}
    <Btn title="Add it" bg={t.ink} c={t.bg} disabled={!(all > 0)} style={{ marginTop: 14 }} onPress={save} />
  </View>;
}

/** Puts ingredients together into one food, split into portions. */
export function Recipe({ day, meal, onDone }: { day: string; meal: Meal; onDone: () => void }) {
  const t = useTheme(), mine = useApp((s) => s.myFoods), scanned = useApp((s) => s.scanned), [name, setName] = useState(''), [list, setList] = useState<Pick[]>([]), [q, setQ] = useState(''), [n, setN] = useState(4);
  const found = useMemo(() => (q.trim() ? search(q, [...mine, ...Object.values(scanned), ...FOODS], foods(), 12).filter((x) => x.per) : []), [q, mine, scanned]);
  const sum = list.reduce((a, x) => ({ kcal: a.kcal + x.kcal, p: a.p + x.p, c: a.c + (x.c ?? 0), f: a.f + (x.f ?? 0), g: a.g + (x.g ?? 0) }), { kcal: 0, p: 0, c: 0, f: 0, g: 0 }), one = (v: number) => Math.round(v / n);
  const made = (): Pick => ({ name: name.trim(), kcal: one(sum.kcal), p: one(sum.p), c: one(sum.c), f: one(sum.f), g: one(sum.g), per: [sum.kcal, sum.p, sum.c, sum.f].map((v) => Math.round((v / Math.max(1, sum.g)) * 1000) / 10) as [number, number, number, number] });
  const save = (eat: boolean) => { const x = made(); set((o) => ({ myFoods: [x, ...o.myFoods.filter((k) => k.name !== x.name)] })); if (eat) addFood(day, meal, x); onDone(); };
  return <View>
    <Field label="Recipe name" value={name} onChangeText={setName} placeholder="Mom's biryani" maxLength={60} />
    {list.map((x, i) => <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderColor: t.line, marginTop: i ? 0 : 8 }}><FoodPic name={x.name} size={38} /><View style={{ flex: 1 }}><T w="s" numberOfLines={1}>{x.name}</T><T size={14} c={t.sub}>{x.kcal} kcal</T></View><View style={{ width: 104 }}><Num label="Grams" unit="g" value={x.g ?? 0} max={5000} onChange={(g) => setList(list.map((k, j) => (j === i ? portion(k, g ?? 0) : k)))} /></View><IconTap name="close" c={t.sub} label={`Take out ${x.name}`} onPress={() => setList(list.filter((_, j) => j !== i))} /></View>)}
    <View style={{ marginTop: 12 }}><Field label="Find an ingredient" value={q} onChangeText={setQ} placeholder="Add an ingredient" autoCorrect={false} /></View>
    {found.map((x, i) => <Tap key={x.name + i} label={`Add ${x.name}`} onPress={() => { tick(); setList([...list, x]); setQ(''); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 50, borderTopWidth: i ? 1 : 0, borderColor: t.line }}><FoodPic name={x.name} size={34} /><T w="s" style={{ flex: 1 }}>{x.name}</T><Icon name="plus" size={18} /></Tap>)}
    {list.length > 0 && <><View style={{ marginTop: 16 }}><T center c={t.sub}>How many portions does it make?</T><Stepper label="Portions" value={n} step={1} min={1} max={40} big={50} onChange={setN} /></View>
      <View style={{ backgroundColor: t.panel, borderRadius: 18, padding: 14, marginTop: 14 }}><T w="x" size={40}>{one(sum.kcal)}<T w="s" size={16} c={t.sub}> kcal a portion</T></T><T c={t.sub}>{one(sum.p)} g protein, {one(sum.c)} g carbs, {one(sum.f)} g fat. About {one(sum.g)} g before cooking.</T></View>
      <Btn title="Save and add a portion" bg={t.ink} c={t.bg} disabled={!name.trim() || !sum.kcal} style={{ marginTop: 14 }} onPress={() => save(true)} /><Btn title="Only save it" h={50} disabled={!name.trim() || !sum.kcal} style={{ marginTop: 8 }} onPress={() => save(false)} />{!name.trim() && <T size={15} c={t.sub} style={{ marginTop: 8 }}>Give it a name first.</T>}</>}
  </View>;
}

const dayName = (k: string) => { const d = new Date(`${k}T12:00:00`), n = Math.round((new Date(`${dayKey()}T12:00:00`).getTime() - d.getTime()) / 86400000); return n === 0 ? 'Today' : n === 1 ? 'Yesterday' : d.toLocaleDateString('en-CA', { weekday: 'long', month: 'short', day: 'numeric' }); };
/** Everything from another day, or one meal of it, again. */
export function CopyDay({ day, onDone }: { day: string; onDone: () => void }) {
  const t = useTheme(), food = useApp((s) => s.food), [at, setAt] = useState<string | null>(null), days = Object.keys(food).filter((k) => k !== day && food[k].length).sort().reverse().slice(0, 21);
  const put = (l: Food[]) => { l.forEach(({ id: _i, meal, ...x }) => addFood(day, meal ?? 'snack', x)); onDone(); };
  if (!days.length) return <T c={t.sub}>Nothing to copy yet. Days you log show up here.</T>;
  return <View>{days.map((k, i) => { const l = food[k], on = at === k; return <View key={k} style={{ borderTopWidth: i ? 1 : 0, borderColor: t.line }}><Tap label={`${dayName(k)}, ${l.length} foods`} onPress={() => setAt(on ? null : k)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60 }}><View style={{ flex: 1 }}><T w="b" size={17}>{dayName(k)}</T><T size={14} c={t.sub} numberOfLines={1}>{l.map((x) => x.name.replace(/, .*/, '')).join(', ')}</T></View><T w="x" size={26}>{n0(l.reduce((a, x) => a + x.kcal, 0))}</T></Tap>
    {on && <View style={{ gap: 8, paddingBottom: 12 }}><Btn title="Copy the whole day" h={48} bg={t.ink} c={t.bg} onPress={() => put(l)} /><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{MEALS.filter((m) => l.some((x) => (x.meal ?? 'snack') === m.v)).map((m) => <Btn key={m.v} title={m.t} h={46} style={{ flexGrow: 1 }} onPress={() => put(l.filter((x) => (x.meal ?? 'snack') === m.v))} />)}</View></View>}</View>; })}</View>;
}

/** Foods you typed in, scanned or cooked. */
export function Mine({ onPick }: { onPick: (x: Pick) => void }) {
  const t = useTheme(), mine = useApp((s) => s.myFoods), scanned = useApp((s) => s.scanned), all = [...mine.map((x) => ({ x, code: null as string | null })), ...Object.entries(scanned).map(([code, x]) => ({ x, code: code as string | null }))];
  if (!all.length) return <T c={t.sub}>Nothing here yet. Foods you type in, scan or cook are kept here.</T>;
  return <View>{all.map(({ x, code }, i) => <View key={`${code}${x.name}`} style={{ flexDirection: 'row', alignItems: 'center', borderTopWidth: i ? 1 : 0, borderColor: t.line }}><Tap label={`${x.name}, ${x.kcal} calories`} onPress={() => onPick(x)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62 }}><FoodPic name={x.name} size={40} /><View style={{ flex: 1 }}><T w="s">{x.name}</T><T size={14} c={t.sub}>{x.kcal} kcal, {x.p} g protein{x.g ? `, ${x.g} g` : ''}</T></View></Tap><IconTap name="trash" c={t.sub} label={`Forget ${x.name}`} onPress={() => set((o) => (code ? { scanned: Object.fromEntries(Object.entries(o.scanned).filter(([k]) => k !== code)) } : { myFoods: o.myFoods.filter((k) => k !== x) }))} /></View>)}</View>;
}

/** Packaged food by name, from Open Food Facts. Only asked for with a tap. */
export function Brands({ q, onPick }: { q: string; onPick: (x: Pick) => void }) {
  const t = useTheme(), [got, setGot] = useState<{ q: string; list: Pick[] | null } | null>(null), [busy, setBusy] = useState(false);
  const go = async () => { setBusy(true); setGot({ q, list: await brands(q) }); setBusy(false); }, here = got?.q === q ? got : null;
  if (busy) return <ActivityIndicator color={t.ink} style={{ marginVertical: 18 }} />;
  if (!here) return <Btn title="Search packaged food online" icon="search" h={50} style={{ marginTop: 10 }} onPress={go} />;
  if (!here.list) return <><T style={{ marginVertical: 10 }}>The food database did not answer. Try again in a minute.</T><Btn title="Try again" h={48} onPress={go} /></>;
  if (!here.list.length) return <T c={t.sub} style={{ marginVertical: 12 }}>Nothing online with that name. Scan the barcode, or type it in from the label.</T>;
  return <View style={{ marginTop: 12 }}><T w="b" size={17}>Packaged food</T>{here.list.map((x, i) => <Tap key={x.name + i} label={`${x.name}, ${x.kcal} calories`} onPress={() => onPick(x)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 7, borderTopWidth: i ? 1 : 0, borderColor: t.line }}><FoodPic name={x.name} size={40} /><View style={{ flex: 1 }}><T w="s" numberOfLines={2}>{x.name}</T><T size={14} c={t.sub}>{x.g ? `${x.g} g, ` : ''}{x.p} g protein</T></View><T w="x" size={26}>{x.kcal}</T></Tap>)}<T size={13} c={t.sub} style={{ marginTop: 8 }}>From Open Food Facts, filled in by volunteers. Check it against the label.</T></View>;
}

/** The last week or month at a glance. */
export function Weeks({ goal, onDay }: { goal: { kcal: number; protein: [number, number] }; onDay: (back: number) => void }) {
  const t = useTheme(), s = useApp((q) => q), [n, setN] = useState<7 | 30>(7);
  const days = Array.from({ length: n }, (_, i) => { const back = n - 1 - i, at = new Date(); at.setHours(12, 0, 0, 0); at.setDate(at.getDate() - back); return { back, at, ...totals(s, dayKey(at.getTime())) }; }), on = days.filter((d) => d.kcal > 0 && d.back > 0), avg = (k: 'kcal' | 'p' | 'c' | 'f') => (on.length ? on.reduce((a, d) => a + d[k], 0) / on.length : 0), top = Math.max(goal.kcal * 1.25, ...days.map((d) => d.kcal)), near = on.filter((d) => Math.abs(d.kcal - goal.kcal) <= goal.kcal * 0.1).length, prot = on.filter((d) => d.p >= goal.protein[0]).length;
  return <View>
    <Choice value={n} onChange={setN} options={[{ v: 7, t: 'Week' }, { v: 30, t: 'Month' }]} />
    <View style={{ height: 170, marginTop: 20 }}><View style={{ position: 'absolute', left: 0, right: 0, bottom: 22 + (goal.kcal / top) * 140, borderTopWidth: 2, borderColor: t.ink, borderStyle: 'dashed' }} /><View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', gap: n === 7 ? 8 : 2 }}>{days.map((d) => { const h = (k: number) => (d.kcal ? (k / Math.max(1, d.p * 4 + d.c * 4 + d.f * 9)) * (d.kcal / top) * 140 : 0), macros = d.p * 4 + d.c * 4 + d.f * 9 > 0; return <Tap key={d.back} label={`${d.at.toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' })}, ${n0(d.kcal)} calories`} onPress={() => onDay(d.back)} style={{ flex: 1, minHeight: 170, justifyContent: 'flex-end', alignItems: 'stretch' }}><View style={{ borderRadius: n === 7 ? 9 : 3, overflow: 'hidden', backgroundColor: macros ? undefined : t.green, height: Math.max(3, (d.kcal / top) * 140) }}>{macros && ([[d.f * 9, MACRO.f], [d.c * 4, MACRO.c], [d.p * 4, MACRO.p]] as [number, string][]).map(([k, c]) => <View key={c} style={{ height: h(k), backgroundColor: c }} />)}</View><T size={12} c={t.sub} center style={{ height: 18, marginTop: 4 }}>{n === 7 ? d.at.toLocaleDateString('en-CA', { weekday: 'short' }).slice(0, 2) : d.at.getDate() % 7 === 1 ? String(d.at.getDate()) : ''}</T></Tap>; })}</View></View>
    <T size={14} c={t.sub} style={{ marginTop: 6 }}>The line is your target. Tap a day to open it.</T>
    {on.length ? <><View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>{([['Calories', avg('kcal'), goal.kcal, t.green, ''], ['Protein', avg('p'), goal.protein[0], MACRO.p, ' g']] as [string, number, number, string, string][]).map(([k, v, to, c, u]) => <View key={k} style={{ flex: 1, backgroundColor: t.panel, borderRadius: 18, padding: 14 }}><T c={t.sub} size={15}>{k}, on average</T><T w="x" size={40}>{n0(v)}{u}</T><Bar value={v / Math.max(1, to)} h={8} color={c} bg={t.bg} /></View>)}</View><T style={{ marginTop: 14 }}>You logged {on.length} {on.length === 1 ? 'day' : 'days'} before today. {near} {near === 1 ? 'was' : 'were'} close to your calories, and {prot} reached your protein.</T></> : <T c={t.sub} style={{ marginTop: 14 }}>Log a few days and your averages show up here.</T>}
  </View>;
}
