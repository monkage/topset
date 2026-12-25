import React, { useEffect, useMemo, useState } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { Crew } from '../crew/Crew';
import { BY_ID } from '../data/exercises';
import { Badge } from '../form/Form';
import { batches, itsRight, lookAt, mend, mended, suspect, unmend, type Batch } from '../mend';
import { send } from '../online';
import { rankName } from '../rank/rank';
import { get, takeOut, useApp } from '../store';
import { FIELD, PLATE, useTheme } from '../theme';
import { Btn, Pop, Sheet, T } from '../ui';
import { liftText, units } from '../units';
import { useRank, useWho } from './Ranks';

const NAME = { lb: 'pounds', kg: 'kilos' }, other = (u: 'lb' | 'kg') => (u === 'lb' ? 'kg' : 'lb');
/** Friends see the new rank straight away. */
const tellFriends = () => { void send(true).catch(() => {}); };
/** One lift, as it is and as it would be. */
function Both({ b, to, bg, ink }: { b: Batch; to: 'lb' | 'kg'; bg: string; ink: string }) {
  const q = useMemo(() => lookAt(b.list, to), [b, to]); if (!q) return null;
  const Side = ({ h, w }: { h: string; w: number }) => <View style={{ flex: 1, backgroundColor: bg, borderRadius: 16, padding: 14 }} accessible accessibilityLabel={`${h}: ${liftText(w)} for ${q.r}`}><T size={15} c={ink}>{h}</T><T w="x" size={38} c={ink}>{liftText(w)}</T><T size={15} c={ink}>for {q.r}</T></View>;
  return <View><T w="b" size={17} c={ink} style={{ marginBottom: 8 }}>Your best {BY_ID[q.ex].name.toLowerCase()}</T><View style={{ flexDirection: 'row', gap: 8 }}><Side h="Right now" w={q.w} /><Side h="If I fix it" w={q.then} /></View></View>;
}
/** Asks once when an import looks like it was read in the wrong unit. */
export function UnitCheck({ hold }: { hold?: boolean }) {
  const ready = useApp((s) => s.ready && !s.example), idle = useApp((s) => !s.active), sessions = useApp((s) => s.sessions), asked = useApp((s) => s.unitAsked), who = useWho(), rank = useRank();
  const hit = useMemo(() => { if (!ready) return null; for (const b of batches(sessions)) if (!asked.includes(b.key)) { const to = suspect(b, who); if (to) return { b, to }; } return null; }, [ready, sessions, asked, who]);
  const [open, setOpen] = useState<typeof hit>(null), [done, setDone] = useState(false), [busy, setBusy] = useState(false), t = useTheme(), f = FIELD.blue;
  useEffect(() => { if (!hit || !idle || hold || open) return; const k = setTimeout(() => setOpen(hit), 1500); return () => clearTimeout(k); }, [hit, idle, hold, open]);
  if (!open) return null;
  const close = () => { setOpen(null); setDone(false); };
  const fix = async () => { if (busy) return; setBusy(true); try { if (await mend(open.b.key, open.to)) { setDone(true); tellFriends(); } } finally { setBusy(false); } };
  const back = async () => { if (busy) return; setBusy(true); try { await unmend(); tellFriends(); } finally { setBusy(false); close(); } };
  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => (done ? close() : setOpen(null))} statusBarTranslucent navigationBarTranslucent>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 22 }]}>
        <Pop by="up" style={{ backgroundColor: f.bg, borderRadius: 28, overflow: 'hidden', width: '100%', maxWidth: 420, maxHeight: '88%', alignSelf: 'center' }} accessibilityViewIsModal>
          <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 12 }}>
            {done ? <View style={{ alignItems: 'center' }}>{rank.step !== null && <Badge step={rank.step} size={150} />}<T w="x" size={46} c={f.ink} center accessibilityRole="header" style={{ marginTop: 6 }}>All fixed</T><T w="b" size={18} c={f.ink} center accessibilityLiveRegion="polite" style={{ marginTop: 6 }}>{rank.step === null ? 'Your weights are right now.' : `Your real rank is ${rankName(rank.step)}. From here every step up is yours.`}</T></View> : <>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginRight: -10 }}><T w="x" size={46} c={f.ink} accessibilityRole="header" style={{ flex: 1 }}>{open.to === 'lb' ? 'Did you really lift this?' : 'Is this too light?'}</T><View pointerEvents="none"><Crew always who="bumper" mood="hello" color="yellow" on="dark" size={112} /></View></View>
              <T c={f.ink} style={{ marginTop: 8, marginBottom: 16 }}>{`The ${open.b.list.length} workouts you brought in may have been read in the wrong unit. The numbers look like ${NAME[open.to]}, not ${NAME[other(open.to)]}.`}</T>
              <Both b={open.b} to={open.to} bg={f.body} ink={f.ink} />
              <T size={15} c={f.ink} style={{ marginTop: 14 }}>Workouts you logged in Topset stay as they are. You can undo it.</T></>}
          </ScrollView>
          <View style={{ padding: 20, paddingTop: 8, gap: 8 }}>
            {done ? <><Btn title="Done" h={60} bg="#FFFFFF" c="#0A3BC6" onPress={close} /><Btn title="Undo" h={50} bg="transparent" c="#FFFFFF" disabled={busy} onPress={back} /></>
              : <><Btn title={busy ? 'Fixing' : 'Fix it'} h={60} bg="#FFFFFF" c="#0A3BC6" disabled={busy} onPress={fix} /><Btn title="It’s right" h={50} bg="transparent" c="#FFFFFF" disabled={busy} onPress={() => { itsRight(open.b.key); close(); }} /></>}
          </View>
        </Pop>
      </View>
    </Modal>
  );
}

/** Everything brought in so far: change how it was read, or take it out. */
export function Imports({ say }: { say: (s: string) => void }) {
  const t = useTheme(), sessions = useApp((s) => s.sessions), list = useMemo(() => batches(sessions), [sessions]), [out, setOut] = useState<string | null>(null), [unit, setUnit] = useState<string | null>(null), [busy, setBusy] = useState(false), [undo, setUndo] = useState<string | null>(null);
  useEffect(() => { let on = true; mended().then((k) => { if (on) setUndo(k); }).catch(() => {}); return () => { on = false; }; }, [sessions]);
  const n = (b: Batch) => `${b.list.length} ${b.list.length === 1 ? 'workout' : 'workouts'}`, gone = list.find((b) => b.key === out), wrong = list.find((b) => b.key === unit);
  const run = async (f: () => Promise<number>, msg: (k: number) => string) => { if (busy) return; setBusy(true); try { const k = await f(); setUnit(null); if (k) { say(msg(k)); tellFriends(); } } catch { say('That did not work. Nothing was changed.'); } finally { setBusy(false); } };
  if (!list.length) return null;
  return (
    <View style={{ marginBottom: 14, gap: 10 }}>
      {list.map((b) => <View key={b.key} style={{ backgroundColor: t.panel, borderRadius: 18, padding: 14 }}>
        <T w="b" size={17}>{n(b)} brought in</T><T size={15} c={t.sub}>From {b.from}{b.unit ? `, read as ${NAME[b.unit]}` : ''}</T>
        {undo === b.key && <Btn title="Undo the unit change" icon="repeat" h={46} bg={t.bg} c={t.ink} disabled={busy} style={{ marginTop: 10 }} onPress={() => run(unmend, (k) => `The old weights are back on ${k} ${k === 1 ? 'workout' : 'workouts'}.`)} />}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}><Btn title="Wrong unit?" h={46} bg={t.bg} c={t.ink} style={{ flex: 1 }} onPress={() => setUnit(b.key)} /><Btn title="Take out" h={46} bg={t.bg} c={t.ink} style={{ flex: 1 }} onPress={() => setOut(b.key)} /></View>
      </View>)}
      <Sheet open={!!wrong} onClose={() => setUnit(null)} title="Wrong unit?">{wrong && <View>
        <T c={t.sub} style={{ marginBottom: 4 }}>For when a file was in one unit and got read as the other. Workouts you logged in Topset stay as they are.</T>
        {(['lb', 'kg'] as const).filter((to) => wrong.unit !== to).map((to) => <View key={to} style={{ marginTop: 18 }}><T w="b" size={18} style={{ marginBottom: 10 }}>{to === 'lb' ? 'Everything is too heavy' : 'Everything is too light'}</T><Both b={wrong} to={to} bg={t.panel} ink={t.ink} /><Btn title={`The file was in ${NAME[to]}`} bg={t.ink} c={t.bg} disabled={busy} style={{ marginTop: 10 }} onPress={() => run(() => mend(wrong.key, to), (k) => `Fixed ${k} ${k === 1 ? 'workout' : 'workouts'}. Your rank is up to date.`)} /></View>)}
      </View>}</Sheet>
      <Sheet open={!!gone} onClose={() => setOut(null)} title={gone ? `Take out ${n(gone)}?` : ''}>{gone && <><T c={t.sub}>Only what came in with this import. Workouts you logged in Topset stay.</T><Btn title="Take them out" bg={PLATE.red} c="#FFFFFF" style={{ marginTop: 16 }} onPress={() => { const k = takeOut(gone.key); setOut(null); say(`${k} ${k === 1 ? 'workout is' : 'workouts are'} out. You can bring them in again now.`); tellFriends(); }} /><Btn title="Keep them" style={{ marginTop: 8 }} onPress={() => setOut(null)} /></>}</Sheet>
    </View>
  );
}
