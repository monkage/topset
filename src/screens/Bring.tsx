import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import { strFromU8 } from 'fflate';
import React, { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { ASK_LOG, ASK_SPLIT, bestOf, build, customFor, habitOf, matches, planToHabit, readTable, readText, sheetOf, type Found, type Habit, type Match } from '../bring';
import { Crew } from '../crew/Crew';
import { BY_ID, EXERCISES } from '../data/exercises';
import { openAny } from '../lib/files';
import type { Nav, Routes } from '../nav';
import { NetError, serverOn } from '../net';
import { splitBy } from '../online';
import { addShare, codeFrom, shareFrom, type ShareSplit } from '../pack';
import { rankOf, tierOf, type Rank } from '../rank/rank';
import { bringIn, broughtIn, get, pickSplit, planSplit, set, takeOut, undoRestore, useApp } from '../store';
import { FIELD, useTheme } from '../theme';
import { Btn, Choice, Icon, Sheet, Stepper, T, Tap } from '../ui';
import { BLANK } from '../plan';
import { Field } from './Edit';
import { RankUpShow, useWho } from './Ranks';
import { H, Page } from './shared';

const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/** A split laid out as a week, with what is in each workout. Used wherever one can be looked at or copied. */
export function SplitLook({ q }: { q: Pick<ShareSplit, 'days' | 'workouts' | 'custom'> }) {
  const t = useTheme(), [open, setOpen] = useState<number | null>(null), nameOf = (ex: string) => q.custom.find((x) => x.id === ex)?.name ?? BY_ID[ex]?.name ?? 'Exercise';
  return (
    <View>
      <View style={{ flexDirection: 'row', gap: 5 }}>{q.days.map((d, i) => { const w = typeof d === 'number' ? q.workouts[d] : null, f = w ? FIELD[w.color] : null; return <View key={i} style={{ flex: 1, alignItems: 'center', gap: 4 }}><View style={{ height: 44, alignSelf: 'stretch', borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: f?.bg ?? (d === '*' ? t.ink : t.line) }}>{w && <T w="x" size={24} c={f!.ink}>{(w.name.trim()[0] ?? '?').toUpperCase()}</T>}{d === '*' && <Icon name="repeat" size={18} c={t.bg} />}</View><T size={13} c={t.sub}>{DAY[i]}</T></View>; })}</View>
      <View style={{ marginTop: 10, gap: 6 }}>{q.workouts.map((w, i) => { const f = FIELD[w.color], on = open === i; return <Tap key={i} label={`${w.name}, ${w.slots.length} exercises`} onPress={() => setOpen(on ? null : i)} style={{ borderRadius: 14, backgroundColor: f.bg, paddingHorizontal: 14, paddingVertical: 8, alignItems: 'stretch' }}><View style={{ flexDirection: 'row', alignItems: 'center' }}><T w="x" size={26} c={f.ink} style={{ flex: 1 }} numberOfLines={1}>{w.name}</T><T w="s" size={15} c={f.ink}>{w.slots.length} exercises</T></View>{on && <View style={{ paddingTop: 4 }}>{w.slots.map((k, j) => <T key={j} size={16} c={f.ink}>{k.sets} × {nameOf(k.ex)}</T>)}</View>}</Tap>; })}</View>
    </View>
  );
}
/** Saves a split someone shared, now or for next Monday. */
export function SaveSplit({ q, by, onDone }: { q: ShareSplit; by?: string | null; onDone: (msg: string) => void }) {
  const t = useTheme(), using = useApp((s) => !!s.split);
  const save = (when: 'now' | 'monday' | 'later') => { const r = addShare(get(), q, Date.now(), by); set({ splits: r.splits, workouts: r.workouts }); if (r.custom.length !== get().custom.length) bringIn([], r.custom.slice(get().custom.length)); if (when === 'now') pickSplit(r.id); else if (when === 'monday') planSplit(r.id); onDone(when === 'now' ? 'Saved, and you are using it now.' : when === 'monday' ? 'Saved. It starts on Monday.' : 'Saved with your splits.'); };
  return <View><T w="x" size={34}>{q.name}</T>{!!by && <T c={t.sub} style={{ marginBottom: 4 }}>From {by}</T>}<View style={{ marginVertical: 12 }}><SplitLook q={q} /></View><Btn title={using ? 'Save and start Monday' : 'Save and use it'} bg={t.ink} c={t.bg} onPress={() => save(using ? 'monday' : 'now')} />{using && <Btn title="Save and switch now" style={{ marginTop: 8 }} onPress={() => save('now')} />}<Btn title="Just save it" h={50} style={{ marginTop: 8 }} onPress={() => save('later')} /></View>;
}

type Kind = 'app' | 'sheet' | 'notes';
export function Bring() {
  const nav = useNavigation<Nav>(), t = useTheme(), start = useRoute<RouteProp<Routes, 'Bring'>>().params?.split, who0 = useWho(), [noBody] = useState(!who0.sex || !who0.body.length), [sex, setSex] = useState<'m' | 'f' | null>(who0.sex), [lb, setLb] = useState(who0.body[who0.body.length - 1]?.lb ?? 170);
  const [what, setWhat] = useState<'log' | 'split'>(start ? 'split' : 'log'), [kind, setKind] = useState<Kind>('app'), [text, setText] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [copied, setCopied] = useState(false);
  const [table, setTable] = useState<string[][] | string | null>(null), [found, setFound] = useState<Found | null>(null), [unit, setUnit] = useState<'lb' | 'kg' | null>(null), [dmy, setDmy] = useState<boolean | null>(null), [list, setList] = useState<Match[]>([]), [fix, setFix] = useState<number | null>(null), [q, setQ] = useState('');
  const [got, setGot] = useState<{ q: ShareSplit; by: string | null } | null>(null), [done, setDone] = useState<{ n: number; twice: number; habit: Habit | null; k: Rank } | null>(null), [show, setShow] = useState(false);
  const take = (src: string[][] | string) => {
    const f = typeof src === 'string' ? readText(src) : readTable(src);
    if (!f) { setMsg(typeof src === 'string' && !src.trim() ? 'There is nothing to read yet.' : 'No workouts found in that. It needs a line on top with names like date, exercise, weight and reps.'); return; }
    setMsg(''); setTable(src); setFound(f); setUnit(f.unit ?? f.guess ?? null); setDmy(f.twoWays ? null : false); setList(matches(f.rows.length ? f.rows : f.plan));
  };
  const file = async () => { setMsg(''); try { const f = await openAny((n) => { setBusy(true); setMsg(`Reading ${n}. This takes a few seconds.`); }); if (f) { const zip = f.bytes[0] === 0x50 && f.bytes[1] === 0x4b; if (/\.(xls|numbers|pdf)$/i.test(f.name) && !zip) setMsg('That kind of file cannot be read. Save it as .xlsx or .csv first.'); else take(zip ? sheetOf(f.bytes) : strFromU8(f.bytes, false)); } } catch (e) { console.warn('bring', String(e)); setMsg(/too big/.test(String(e)) ? 'That file is too big.' : 'That file could not be opened. Save it as a .csv file and try that one.'); } setBusy(false); };
  const pasted = async () => {
    const s = shareFrom(text); if (s) { setMsg(''); setGot({ q: s, by: null }); return; }
    const code = text.trim().length < 14 ? codeFrom(text) : null;
    if (what === 'split' && code) { if (!serverOn) { setMsg('Short codes need a newer version of Topset. Ask for the long text instead.'); return; } setBusy(true); try { const r = await splitBy(code); setMsg(''); setGot({ q: r.split, by: r.by }); } catch (e) { setMsg(e instanceof NetError ? e.message : 'That did not work. Try again.'); } setBusy(false); return; }
    take(text);
  };
  const flip = (v: boolean) => { setDmy(v); const f = typeof table === 'string' ? readText(table, v) : table ? readTable(table, v) : null; if (f) setFound(f); };
  const look = list.filter((m) => !m.sure), set1 = (i: number, ex: string | null) => { setList(list.map((m, k) => (k === i ? { ...m, ex, sure: true } : m))); setFix(null); setQ(''); };
  const pick = useMemo(() => Object.fromEntries(list.map((m) => [m.name, m.ex])), [list]);
  const made = useMemo(() => (found?.rows.length ? build(found, unit ?? 'lb', pick, get().sessions) : null), [found, unit, pick]);
  const old = useApp((s) => broughtIn(s).length), [sureOut, setSureOut] = useState(false), best = found && unit && found.rows.length ? bestOf(found, unit) : null, wrong = !!found?.guess && !!unit && unit !== found.guess;
  // Nearly nobody is this strong. A wrong unit is much more likely.
  const wild = useMemo(() => { if (!made?.sessions.length || !unit) return false; const k = rankOf(made.sessions, { sex: who0.sex ?? sex, body: who0.body.length ? who0.body : [{ t: 0, lb }] }); return k.step !== null && tierOf(k.step) >= 6; }, [made, unit, sex, lb]);
  const save = () => {
    if (!found || !made) return;
    if (noBody && sex) { const at = made.sessions[0]?.start ?? Date.now(); set((s) => ({ about: { ...BLANK, ...s.about, sex, lb }, body: s.body.length ? s.body : [{ t: Math.min(at, Date.now() - 1000), lb }] })); }
    const who = { sex: noBody && sex ? sex : who0.sex, body: get().body }; const habit = habitOf(made.sessions), k = rankOf([...(get().example ? [] : get().sessions), ...made.sessions].sort((a, b) => a.start - b.start), who);
    if (get().example) set({ sessions: [], example: false });
    bringIn(made.sessions, made.custom, null, found.cardio); setDone({ n: made.sessions.length, twice: made.twice, habit, k }); if (k.step !== null) setTimeout(() => setShow(true), 700);
  };
  const asShare = (h: Habit, name = h.name): ShareSplit => ({ v: 1, name, days: h.days, workouts: h.workouts, custom: [] });
  const keepHabit = (h: Habit) => { const s = get(), r = addShare(s, asShare(h)), now = !s.split, days = Object.fromEntries(h.titles.map((n, i) => [n, r.workouts.find((w) => w.name === h.workouts[i].name)?.id ?? ''])); set({ splits: r.splits, workouts: r.workouts, sessions: s.sessions.map((q2) => (q2.from && days[(q2.name ?? '').toLowerCase()] ? { ...q2, day: days[(q2.name ?? '').toLowerCase()] } : q2)) }); if (now) pickSplit(r.id); else planSplit(r.id); nav.navigate('Split'); };
  const planned = () => { if (!found) return; const c = customFor(found.plan, pick), h = planToHabit(found.plan, pick, c); setGot({ q: { ...asShare(h), custom: c }, by: null }); };
  const copy = async () => { await Clipboard.setStringAsync(what === 'log' ? ASK_LOG : ASK_SPLIT).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 2500); };
  const Prompt = <View style={{ backgroundColor: t.panel, borderRadius: 20, padding: 16, marginTop: 12 }}><T w="b" size={18}>Let any AI chat do it</T><T c={t.sub} style={{ marginTop: 2, marginBottom: 12 }}>{what === 'log' ? 'Copy this, paste it into ChatGPT, Claude or Gemini, and add your notes or screenshots under it. Paste the answer below.' : 'Copy this, paste it into any AI chat and write your split under it. Screenshots work too. Paste the answer below.'}</T><T size={15} style={{ backgroundColor: t.bg, borderRadius: 12, padding: 12 }}>{what === 'log' ? ASK_LOG : ASK_SPLIT}</T><Btn title={copied ? 'Copied' : 'Copy it'} bg={t.ink} c={t.bg} h={50} style={{ marginTop: 12 }} onPress={copy} /></View>;
  const box = (hint: string) => <><Field label={hint} value={text} onChangeText={setText} multiline placeholder={hint} autoCapitalize="none" autoCorrect={false} /><View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}><Btn title="Paste" h={50} style={{ flex: 1 }} onPress={async () => { try { setText(await Clipboard.getStringAsync()); } catch { setMsg('Press and hold the box to paste.'); } }} /><Btn title="Read it" h={50} bg={t.ink} c={t.bg} disabled={!text.trim() || busy} style={{ flex: 1 }} onPress={pasted} /></View></>;

  if (done) return (
    <Page title="All yours" onBack={() => nav.goBack()}>
      <View style={{ alignItems: 'center' }}><Crew who="bumper" mood="party" size={170} /></View>
      <T w="b" size={20} style={{ marginTop: 8 }}>{done.n} {done.n === 1 ? 'workout is' : 'workouts are'} in, with your bests, medals and rank.</T>
      {done.twice > 0 && <T c={t.sub} style={{ marginTop: 4 }}>{done.twice} {done.twice === 1 ? 'was' : 'were'} already here, so {done.twice === 1 ? 'it was' : 'they were'} left out.</T>}
      {done.habit && <><H>This looks like your split</H><T c={t.sub} style={{ marginBottom: 12 }}>Worked out from your last ten weeks. You can change anything after.</T><SplitLook q={{ ...asShare(done.habit) }} /><Btn title={get().split ? 'Keep it, start Monday' : 'Use this split'} bg={t.ink} c={t.bg} style={{ marginTop: 14 }} onPress={() => keepHabit(done.habit!)} /></>}
      <Btn title="Done" style={{ marginTop: 10 }} onPress={() => nav.popToTop()} />
      <Btn title="Undo, take them out again" h={50} c={t.red} style={{ marginTop: 10 }} onPress={() => { undoRestore(); setDone(null); }} />
      {show && done.k.step !== null && <RankUpShow up={{ from: 0, to: done.k.step, first: true }} onClose={() => setShow(false)} />}
    </Page>
  );
  if (found) { const n = made?.sessions.length ?? 0, s0 = made?.sessions[0], s1 = made?.sessions[n - 1], day = (x: number) => new Date(x).toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric' }), ask = found.rows.length > 0 && (unit === null || dmy === null); return (
    <Page title={found.rows.length ? 'Check it first' : 'Check the names'} onBack={() => { setFound(null); setMsg(''); }}>
      <T c={t.sub}>Nothing is saved yet.</T>
      {found.rows.length > 0 && <>
        {found.unit === null && <><H>Are the numbers in this file pounds or kilos?</H><T c={t.sub} style={{ marginBottom: 10 }}>Go by the file, not by what you lift in. Some apps change it.</T><Choice value={unit ?? 'none'} onChange={(v) => setUnit(v as 'lb' | 'kg')} options={[{ v: 'lb', t: 'Pounds' }, { v: 'kg', t: 'Kilos' }]} /></>}
        {best && <T w="b" style={{ marginTop: 12 }}>{`That makes your best ${best.name} ${best.lb} lb, or ${best.kg} kg.`}</T>}
        {(wrong || wild) && <View style={{ backgroundColor: FIELD.yellow.bg, borderRadius: 16, padding: 14, marginTop: 12 }}><T w="b" c="#101114" accessibilityLiveRegion="polite">{wrong ? `These numbers look like ${found.guess === 'lb' ? 'pounds' : 'kilos'}. Read the other way, everything comes out ${found.guess === 'lb' ? 'more than twice as heavy' : 'less than half as heavy'}.` : 'That is as strong as a top competitor. If it is not you, check the unit and the names below.'}</T></View>}
        {found.twoWays && <><H>{`Is ${(typeof table === 'string' ? /\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}/.exec(table)?.[0] : table?.flat().find((c) => /^\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}/.test(c))) ?? 'the date'} the day first or the month first?`}</H><Choice value={dmy === null ? 'none' : dmy ? 'd' : 'm'} onChange={(v) => flip(v === 'd')} options={[{ v: 'd', t: 'Day first' }, { v: 'm', t: 'Month first' }]} /></>}
        <View style={{ backgroundColor: FIELD.blue.bg, borderRadius: 24, padding: 18, marginTop: 18 }}><T w="x" size={70} c="#FFFFFF">{n}</T><T w="b" size={18} c="#FFFFFF">{n === 1 ? 'workout' : 'workouts'}{s0 && s1 ? `, ${day(s0.start)}${n > 1 ? ` to ${day(s1.start)}` : ''}` : ''}</T><T c="#FFFFFF">{found.rows.length} sets of {list.length} exercises{made && made.twice ? `. ${made.twice} already in Topset.` : '.'}</T>{!!found.cardio?.length && <T c="#FFFFFF">{found.cardio.length} cardio {found.cardio.length === 1 ? 'session' : 'sessions'} too.</T>}{found.skipped > 0 && <T c="#FFFFFF" style={{ marginTop: 6 }}>{found.skipped} {found.skipped === 1 ? 'line' : 'lines'} made no sense and will be left out.</T>}</View>
      </>}
      {look.length > 0 && <><H>{look.length === 1 ? 'One needs a look' : `${look.length} need a look`}</H><T c={t.sub}>Tap one if the guess is wrong. New ones are added with their own history.</T></>}
      <View style={{ marginTop: 8 }}>{list.map((m, i) => <Tap key={m.name} label={`${m.name}, ${m.ex ? BY_ID[m.ex].name : 'new exercise'}`} onPress={() => setFix(i)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: i ? 1 : 0, borderColor: t.line, paddingVertical: 10 }}><View style={{ flex: 1 }}><T w="b" size={17}>{m.name}</T><T size={15} c={t.sub}>{m.ex ? BY_ID[m.ex].name : 'New exercise'}</T></View>{!m.sure ? <View style={{ backgroundColor: '#FFC400', borderRadius: 9, paddingHorizontal: 10, paddingVertical: 4 }}><T w="b" size={14} c="#101114">Check</T></View> : <Icon name={m.ex ? 'check' : 'plus'} size={20} c={t.sub} />}</Tap>)}</View>
      {found.rows.length > 0 && noBody && <><H>For your rank</H><T c={t.sub} style={{ marginBottom: 10 }}>Ranks compare you with lifters of your size. These stay private.</T><Choice value={sex ?? 'none'} onChange={(v) => setSex(v as 'm' | 'f')} options={[{ v: 'm', t: 'Men' }, { v: 'f', t: 'Women' }]} /><View style={{ marginTop: 10 }}><Stepper label="Your weight" unit="lb" value={lb} step={1} min={70} max={500} big={50} type onChange={setLb} /></View></>}
      {ask && <T w="b" style={{ marginTop: 16 }}>Answer the {unit === null && dmy === null ? 'two questions' : 'question'} at the top first.</T>}
      {found.rows.length > 0 ? <Btn title={n ? `Bring in ${n} ${n === 1 ? 'workout' : 'workouts'}` : 'They are all in Topset already'} bg={t.ink} c={t.bg} disabled={ask || !n} style={{ marginTop: 18 }} onPress={save} /> : <Btn title="See the split" bg={t.ink} c={t.bg} style={{ marginTop: 18 }} onPress={planned} />}
      <Sheet open={fix !== null} onClose={() => { setFix(null); setQ(''); }} title={fix === null ? '' : list[fix].name}>{fix !== null && <View style={{ gap: 8 }}>
        <Field label="Search exercises" value={q} onChangeText={setQ} placeholder="Search" autoCorrect={false} />
        {list[fix].ex && !q && <Btn title={`Yes, it is ${BY_ID[list[fix].ex!].name}`} bg={t.ink} c={t.bg} onPress={() => set1(fix, list[fix].ex)} />}
        <ScrollView style={{ maxHeight: 300 }} keyboardShouldPersistTaps="handled">{EXERCISES.filter((x) => x.name.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 60).map((x) => <Tap key={x.id} label={x.name} onPress={() => set1(fix, x.id)} style={{ minHeight: 48, justifyContent: 'center', alignItems: 'flex-start' }}><T size={17}>{x.name}</T></Tap>)}</ScrollView>
        <Btn title="Add it as a new exercise" icon="plus" onPress={() => set1(fix, null)} />
      </View>}</Sheet>
      <Sheet open={!!got} onClose={() => setGot(null)} title="Your split">{got && <SaveSplit q={got.q} by={got.by} onDone={() => { setGot(null); nav.navigate('Split'); }} />}</Sheet>
    </Page>
  ); }
  return (
    <Page title="Bring it over" onBack={() => nav.goBack()}>
      {old > 0 && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: t.panel, borderRadius: 18, padding: 14, marginBottom: 14 }}><View style={{ flex: 1 }}><T w="b">{old} {old === 1 ? 'workout' : 'workouts'} brought in</T><T size={15} c={t.sub}>Looks wrong? Take them out and try again.</T></View><Btn title="Take out" h={44} onPress={() => setSureOut(true)} /></View>}
      <Sheet open={sureOut} onClose={() => setSureOut(false)} title={`Take out ${old} ${old === 1 ? 'workout' : 'workouts'}?`}><T c={t.sub}>Only what you brought in from another app or a file. Workouts you logged in Topset stay.</T><Btn title="Take them out" bg={t.red} c="#FFFFFF" style={{ marginTop: 16 }} onPress={() => { const n = takeOut(); setSureOut(false); setMsg(`${n} ${n === 1 ? 'workout is' : 'workouts are'} out. You can bring them in again now.`); }} /><Btn title="Keep them" style={{ marginTop: 8 }} onPress={() => setSureOut(false)} /></Sheet>
      <Choice value={what} onChange={(v) => { setWhat(v); setMsg(''); setText(''); }} options={[{ v: 'log', t: 'My workouts' }, { v: 'split', t: 'A split' }]} />
      {what === 'log' ? <>
        <H>Where are they now?</H>
        <Choice value={kind} onChange={(v) => { setKind(v); setMsg(''); }} options={[{ v: 'app', t: 'Hevy, Strong' }, { v: 'sheet', t: 'Spreadsheet' }, { v: 'notes', t: 'Anything else' }]} />
        {kind === 'app' && <View style={{ backgroundColor: t.panel, borderRadius: 20, padding: 16, marginTop: 12 }}><T w="b" size={18}>From Hevy</T><T c={t.sub}>In Hevy open Profile, Settings, Export & Import Data, Export Data, then Export Workouts.</T><T w="b" size={18} style={{ marginTop: 10 }}>From Strong</T><T c={t.sub}>In Strong open Settings, Export Strong data.</T><T c={t.sub} style={{ marginTop: 10 }}>Save the file to your phone, then open it here. Other apps that export a CSV file work the same way.</T></View>}
        {kind === 'sheet' && <View style={{ backgroundColor: t.panel, borderRadius: 20, padding: 16, marginTop: 12 }}><T w="b" size={18}>One line for each set</T><T c={t.sub}>The top line needs names like these, in any order. Excel (.xlsx) and CSV both work. From Google Sheets or Numbers, download it as one of those.</T><View style={{ backgroundColor: t.bg, borderRadius: 12, padding: 12, marginTop: 10 }}>{[['date', 'exercise', 'weight', 'reps'], ['2026-12-01', 'Bench press', '135', '8'], ['2026-12-01', 'Bench press', '135', '7']].map((r, i) => <View key={i} style={{ flexDirection: 'row', gap: 8, paddingVertical: 3 }}>{r.map((c, j) => <T key={j} size={14} w={i ? 'r' : 'b'} style={{ flex: j === 1 ? 1.5 : j === 0 ? 1.3 : 0.8 }}>{c}</T>)}</View>)}</View><T size={15} c={t.sub} style={{ marginTop: 10 }}>You can add a workout column, a sets column, or an RPE column too.</T></View>}
        {kind === 'notes' && <>{Prompt}<H>Paste the answer</H>{box('Paste it here')}</>}
        {kind !== 'notes' && <Btn title={busy ? 'Reading' : 'Choose the file'} icon="up" bg={t.ink} c={t.bg} disabled={busy} style={{ marginTop: 14 }} onPress={file} />}
      </> : <>
        <H>Got a code from a friend?</H><T c={t.sub} style={{ marginBottom: 10 }}>Paste the short code, or the whole message they sent.</T>{box('Code, message, or an AI answer')}
        <H>Using another app?</H>{Prompt}
        <T c={t.sub} style={{ marginTop: 14 }}>Bringing your workouts from Hevy or Strong? Do that first. Topset works your split out from them.</T>
      </>}
      {!!msg && <View style={{ backgroundColor: FIELD.yellow.bg, borderRadius: 16, padding: 14, marginTop: 14 }}><T w="b" c="#101114" accessibilityLiveRegion="polite">{msg}</T></View>}
      <Sheet open={!!got} onClose={() => setGot(null)} title="A split for you">{got && <SaveSplit q={got.q} by={got.by} onDone={() => { setGot(null); nav.navigate('Split'); }} />}</Sheet>
    </Page>
  );
}
