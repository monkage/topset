import { bodyDiff, heap, LU } from '../units';
import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import { Image, View } from 'react-native';
import { monthOf } from '../engine';
import { dayKey } from '../food';
import { dropFile, pickPhoto, useFileUri } from '../lib/files';
import type { Nav } from '../nav';
import { set, useApp } from '../store';
import { FIELD, PLATE, useTheme } from '../theme';
import { Bar, Btn, Choice, Icon, Sheet, T, Tap, shortDate } from '../ui';
import { ExRow, H, IconTap, Page } from './shared';

const big = (n: number) => Math.round(n).toLocaleString('en-CA');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function MonthScreen() {
  const nav = useNavigation<Nav>(); const t = useTheme(); const s = useApp((q) => q); const [back, setBack] = useState(0), [year, setYear] = useState(0), span = year ? 'year' : 'month';
  const at = (k: number) => { const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); if (year) d.setFullYear(d.getFullYear() - k, 0, 1); else d.setMonth(d.getMonth() - k); return d; };
  const a = at(back), b = at(back - 1), m = monthOf(s.sessions, a.getTime(), b.getTime()), old = monthOf(s.sessions, at(back + 1).getTime(), a.getTime());
  const steps = Object.entries(s.steps).filter(([k]) => k.startsWith(dayKey(a.getTime()).slice(0, year ? 4 : 7))).map(([, n]) => n), w = s.body.filter((q) => q.t >= a.getTime() && q.t < b.getTime());
  const bars = MONTHS.map((_, i) => (year ? s.sessions.filter((q) => { const d = new Date(q.start); return d.getFullYear() === a.getFullYear() && d.getMonth() === i; }).length : 0)), runs = s.cardio.filter((q) => q.t >= a.getTime() && q.t < b.getTime());
  const all = Math.max(1, m.split.push + m.split.pull + m.split.legs + m.split.core), f = FIELD.blue;
  const vs = (n: number, o: number, unit = '') => (!o ? '' : n === o ? `Same as the ${span} before` : `${big(Math.abs(n - o))}${unit} ${n > o ? 'more' : 'fewer'} than the ${span} before`);
  const Stat = ({ n, label, sub }: { n: string; label: string; sub?: string }) => <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderTopWidth: 1, borderColor: t.line }}><View style={{ flex: 1 }}><T w="b" size={17}>{label}</T>{!!sub && <T size={14} c={t.sub}>{sub}</T>}</View><T w="x" size={36}>{n}</T></View>;
  return (
    <Page title="In review" onBack={() => nav.goBack()}>
      <Choice style={{ marginBottom: 14 }} value={year} onChange={(v) => { setYear(v); setBack(0); }} options={[{ v: 0, t: 'Month' }, { v: 1, t: 'Year' }]} />
      <View style={{ backgroundColor: f.bg, borderRadius: 22, padding: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: -12 }}><T w="b" size={18} c={f.ink} style={{ flex: 1 }}>{a.toLocaleDateString('en-CA', year ? { year: 'numeric' } : { month: 'long', year: 'numeric' })}</T><IconTap name="back" label="One back" c={f.ink} onPress={() => setBack(back + 1)} />{back > 0 ? <IconTap name="next" label="One forward" c={f.ink} onPress={() => setBack(back - 1)} /> : <View style={{ width: 48 }} />}</View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}><T w="x" size={104} c={f.ink}>{m.count}</T><T w="b" size={20} c={f.ink} style={{ marginBottom: 16 }}>{m.count === 1 ? 'workout' : 'workouts'}</T></View>
        <T c={f.ink}>{vs(m.count, old.count) || (m.count ? `Your first ${span} here` : `Nothing logged this ${span}`)}</T>
      </View>
      {!!year && <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 130, marginTop: 18 }}>{bars.map((q, i) => <View key={i} style={{ flex: 1, alignItems: 'center', gap: 5 }} accessible accessibilityLabel={`${MONTHS[i]}, ${q} workouts`}><T size={13} w="b">{q || ''}</T><View style={{ width: '100%', height: Math.max(4, (q / Math.max(1, ...bars)) * 84), borderRadius: 6, backgroundColor: q ? (t.dark ? '#7FA0FF' : PLATE.blue) : t.panel }} /><T size={13} c={t.sub}>{MONTHS[i][0]}</T></View>)}</View>}
      <View style={{ height: 8 }} />
      <Stat n={`${big(heap(m.lb))} ${LU()}`} label="Lifted in total" sub={vs(heap(m.lb), heap(old.lb), ` ${LU()}`)} /><Stat n={String(m.sets)} label="Sets" sub={vs(m.sets, old.sets)} /><Stat n={`${Math.floor(m.minutes / 60)} h ${m.minutes % 60} m`} label="Time training" /><Stat n={String(m.bests)} label="Lifts with a new best" />
      {runs.length > 0 && <Stat n={`${big(runs.reduce((x, q) => x + q.min, 0))} min`} label="Cardio" sub={`${runs.length} ${runs.length === 1 ? 'session' : 'sessions'}`} />}
      {steps.length > 0 && <Stat n={big(steps.reduce((x, y) => x + y, 0) / steps.length)} label="Steps a day" sub={`From ${steps.length} ${steps.length === 1 ? 'day' : 'days'}`} />}
      {w.length > 1 && <Stat n={`${w[w.length - 1].lb - w[0].lb > 0 ? '+' : w[w.length - 1].lb < w[0].lb ? '−' : ''}${bodyDiff(w[w.length - 1].lb - w[0].lb)}`} label="Body weight" />}
      <H>Balance</H>
      <View style={{ gap: 12 }}>{([['Push', m.split.push, PLATE.red], ['Pull', m.split.pull, PLATE.green], ['Legs', m.split.legs, PLATE.yellow], ['Core', m.split.core, PLATE.blue]] as [string, number, string][]).map(([k, n, c]) => <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><T style={{ width: 48 }}>{k}</T><View style={{ flex: 1 }}><Bar value={n / all} h={14} color={c} bg={t.panel} /></View><T w="b" style={{ width: 44, textAlign: 'right' }}>{Math.round((n / all) * 100)}%</T></View>)}</View>
      {m.top && <><H>Most trained</H><ExRow id={m.top} first onPress={() => nav.navigate('Exercise', { id: m.top! })} right={<Icon name="next" size={20} c={t.sub} />} /></>}
    </Page>
  );
}

function Shot({ uri, w, h }: { uri: string; w: number | `${number}%`; h: number }) { const t = useTheme(); const u = useFileUri(uri); return u ? <Image source={{ uri: u }} resizeMode="cover" style={{ width: w, height: h, borderRadius: 14, backgroundColor: t.panel }} /> : <View style={{ width: w, height: h, borderRadius: 14, backgroundColor: t.panel }} />; }
export function Photos() {
  const nav = useNavigation<Nav>(); const t = useTheme(); const list = useApp((s) => s.photos); const [open, setOpen] = useState<number | null>(null), [err, setErr] = useState('');
  const add = async () => { setErr(''); try { const uri = await pickPhoto(); if (uri) set((s) => ({ photos: [...s.photos, { t: Date.now(), uri }] })); } catch { setErr('That photo could not be saved. Try another one.'); } };
  const first = list[0], last = list[list.length - 1], cur = open === null ? undefined : list[open];
  return (
    <Page title="Progress photos" onBack={() => nav.goBack()}>
      <T c={t.sub} style={{ marginBottom: 14 }}>Same spot, same light, every few weeks. Photos stay on this phone and are not in backups.</T>
      {list.length > 1 && <View style={{ flexDirection: 'row', gap: 10, marginBottom: 8 }}>{[first, last].map((q) => <View key={q.uri} style={{ flex: 1 }}><Shot uri={q.uri} w="100%" h={250} /><T w="b" size={15} center style={{ marginTop: 6 }}>{shortDate(q.t)}</T></View>)}</View>}
      <Btn title="Add photo" icon="camera" onPress={add} />{!!err && <T c={t.red} style={{ marginTop: 10 }}>{err}</T>}
      {list.length > 0 && <><H>All photos</H><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{list.map((q, i) => <Tap key={q.uri} label={`Photo from ${shortDate(q.t)}`} onPress={() => setOpen(i)}><Shot uri={q.uri} w={100} h={132} /><T size={14} center c={t.sub} style={{ marginTop: 4 }}>{shortDate(q.t)}</T></Tap>)}</View></>}
      <Sheet open={!!cur} onClose={() => setOpen(null)} title={cur ? shortDate(cur.t) : ''}>{cur && <><Shot uri={cur.uri} w="100%" h={420} /><Btn title="Delete photo" icon="trash" c={t.red} style={{ marginTop: 14 }} onPress={() => { dropFile(cur.uri); set({ photos: list.filter((q) => q !== cur) }); setOpen(null); }} /></>}</Sheet>
    </Page>
  );
}
