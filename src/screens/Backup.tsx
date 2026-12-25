import { useNavigation } from '@react-navigation/native';
import React, { useEffect, useState } from 'react';
import { AppState, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { safety } from '../backup';
import { toCsv } from '../engine';
import { bringBack, chooseFile, saveFile, stopFile } from '../keep';
import { shareText, wipeFiles } from '../lib/files';
import { dropHealth } from '../lib/health';
import { canKeep, openPhoneSettings, phoneStatus } from '../lib/keep';
import type { Nav } from '../nav';
import { serverOn } from '../net';
import { backUp } from '../online';
import { NO_HISTORY, backupText, get, goBack, restore, safeCopies, set, tagOf, undoRestore, useApp, wipe } from '../store';
import { googleOn } from '../google';
import { GoogleBtn } from './Google';
import { FIELD, useTheme } from '../theme';
import { Btn, Icon, Sheet, T, Tap, type IconName } from '../ui';
import { Field } from './Edit';
import { ActiveBar, H, TopBar, useTop } from './shared';

const ago = (t: number) => { const m = Math.round((Date.now() - t) / 60000), d = Math.round(m / 1440); return m < 2 ? 'just now' : m < 60 ? `${m} minutes ago` : m < 1440 ? `${Math.round(m / 60)} ${m < 90 ? 'hour' : 'hours'} ago` : `${d} ${d === 1 ? 'day' : 'days'} ago`; };
const WHERE = { drive: 'Google Drive', phone: 'this phone', other: 'the place you picked' };
type Ask = 'paste' | 'history' | 'all' | null;

export function BackupScreen() {
  const t = useTheme(), nav = useNavigation<Nav>(), ins = useSafeAreaInsets(), top = useTop();
  const keep = useApp((s) => s.keep), n = useApp((s) => s.sessions.length), example = useApp((s) => s.example), trouble = useApp((s) => s.trouble), running = useApp((s) => !!s.active);
  const [ph, setPh] = useState(phoneStatus), [msg, setMsg] = useState(''), [undo, setUndo] = useState(false), [ask, setAsk] = useState<Ask>(null), [raw, setRaw] = useState(''), [sure, setSure] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { const sub = AppState.addEventListener('change', (s) => { if (s === 'active') setPh(phoneStatus()); }); return () => sub.remove(); }, []);
  const [copies, setCopies] = useState<Awaited<ReturnType<typeof safeCopies>>>([]);
  useEffect(() => { safeCopies().then(setCopies).catch(() => {}); }, []);
  const file = keep.file, net = useApp((s) => s.online), how = safety(keep, n, ph.cloud, Date.now(), net?.saved), f = trouble ? FIELD.red : how ? FIELD.green : FIELD.yellow;
  const say = (m: string, u = false) => { setMsg(m); setUndo(u); };
  const run = (job: () => Promise<void>) => async () => { if (busy) return; setBusy(true); try { await job(); } catch (e) { console.warn('backup', String(e)); say(e instanceof Error && /backup/i.test(e.message) ? e.message : 'That did not work. Try again.'); } setBusy(false); };
  const day = new Date().toLocaleDateString('en-CA');
  const restored = (k: number) => say(`${k} ${k === 1 ? 'workout is' : 'workouts are'} back.`, true);

  const send = run(async () => {
    const k = get().sessions.length, r = await shareText(backupText(), `topset-${day}.json`, 'application/json');
    set((s) => ({ keep: { ...s.keep, copied: { at: Date.now(), n: k } } }));
    say(r === 'copied' ? 'Copied. Paste it into a note or an email to yourself.' : r === 'saved' ? 'Saved to your downloads. Move it somewhere safe.' : 'Make sure you saved it somewhere other than this phone.');
  });
  const pick = run(async () => { const r = await chooseFile(); if (r === 'ok') say(get().keep.file?.where === 'phone' ? 'Saved on this phone. If the phone is lost, so is this copy. Google Drive is safer.' : 'Saved. From now on it updates after each workout.'); else if (r === 'failed') say('That place did not let Topset save there. Try Google Drive.'); });
  const again = run(async () => { say((await saveFile(true)) ? 'Saved.' : 'Could not save. Check that you are online, or choose the place again.'); });
  const open = run(async () => { const k = await bringBack(); if (k !== null) { setAsk(null); restored(k); } });
  const paste = run(async () => { setAsk(null); const k = restore(raw); setRaw(''); restored(k); });
  const eraseAll = run(async () => { setAsk(null); setSure(''); stopFile(); dropHealth(); await wipeFiles(); await wipe(); });

  const Row = ({ icon, title, ok, children, action }: { icon: IconName; title: string; ok: boolean | null; children: string; action?: React.ReactNode }) => (
    <View style={{ borderTopWidth: 1, borderColor: t.line, paddingVertical: 18 }}>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: ok ? FIELD.green.bg : t.panel, alignItems: 'center', justifyContent: 'center' }}><Icon name={ok ? 'check' : icon} c={ok ? '#FFFFFF' : t.ink} w={ok ? 3.4 : 2.4} /></View>
        <View style={{ flex: 1 }}><T w="b" size={19}>{title}</T><T c={t.sub} style={{ marginTop: 3 }}>{children}</T></View>
      </View>
      {action && <View style={{ marginTop: 14, gap: 8 }}>{action}</View>}
    </View>
  );
  const google = ph.tooBig ? 'Your data has grown past what Google allows for one app, so this has stopped. Use a backup file below.' : !ph.locked ? 'Off, because this phone has no screen lock. Add a PIN or pattern and Android starts by itself.' : ph.cloud ? `Last done ${ago(ph.cloud)}. It comes back by itself when you install Topset again or set up a new phone with your Google account.` : 'Android does this by itself, usually at night while charging on Wi-Fi. It has not happened yet. Check that backup is on in your phone settings.';
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <TopBar bg={f.bg} c={f.ink} title={top.down ? 'Backup' : undefined} />
      <ScrollView {...top.scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: ins.bottom + 40 }}>
        <View style={{ backgroundColor: f.bg, paddingBottom: 24 }}><View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          <T w="x" size={64} c={f.ink} accessibilityRole="header">{trouble ? 'Saving failed' : how ? 'Backed up' : 'Not backed up'}</T>
          <T w="b" size={18} c={f.ink} style={{ marginTop: 4 }}>{trouble ? 'The phone may be full. Free up some space, then log something to try again.' : how === 'online' ? `Your progress is online, locked with your own code. Saved ${ago(net!.saved!.at)}.` : how === 'file' ? `Your progress is in ${WHERE[file!.where]}, saved ${ago(file!.at)}.` : how === 'google' ? `Google backed it up ${ago(ph.cloud)}.` : how === 'copy' ? `You saved a copy ${ago(keep.copied.at)}.` : canKeep ? 'If you lose this phone or delete the app now, your progress may go with it.' : 'Your progress is only in this browser. Save a copy now and then.'}</T>
        </View></View>
        <View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          {!!msg && <View accessibilityLiveRegion="polite" style={{ marginTop: 18, backgroundColor: t.panel, borderRadius: 14, padding: 16 }}><T w="b">{msg}</T>{undo && <Btn title="Undo" h={46} bg={t.ink} c={t.bg} style={{ marginTop: 12 }} onPress={() => { undoRestore(); say('Put back the way it was.'); }} />}</View>}
          <View style={{ height: 14 }} />
          {serverOn && <Row icon="heart" title="Online backup" ok={!!net?.saved && net.backup} action={net ? <><Btn title={busy ? 'One moment' : 'Save now'} h={50} disabled={busy || !net.backup} onPress={run(async () => { try { say((await backUp(true)) ? 'Saved online.' : 'Nothing to save yet.'); } catch (e) { say(e instanceof Error ? e.message : 'That did not work. Try again.'); } })} /><Btn title={net.backup ? 'Stop saving online' : 'Turn it on'} h={46} onPress={() => { set((s) => (s.online ? { online: { ...s.online, backup: !s.online.backup } } : {})); say(net.backup ? 'Stopped. The last backup stays online until you delete your account.' : 'On. It saves after each workout.'); }} />{!net.google && <GoogleBtn title="Add Google login" h={46} />}</> : <><GoogleBtn h={54} bg={t.ink} c={t.bg} /><Btn title={googleOn ? 'Turn it on without Google' : 'Turn it on'} h={googleOn ? 46 : 54} {...(googleOn ? {} : { bg: t.ink, c: t.bg })} onPress={() => nav.navigate('Join')} /><Btn title="I have a recovery code" h={46} onPress={() => nav.navigate('Recover')} /></>}>{net ? (net.saved ? `${net.saved.n} ${net.saved.n === 1 ? 'workout' : 'workouts'}, saved ${ago(net.saved.at)}. Only your recovery code opens it.` : 'It saves after your next workout.') : 'The easiest way to a new phone, Android or iPhone. It comes with a free account and is locked, so only you can open it.'}</Row>}
          {canKeep && <Row icon="clock" title="Google backup" ok={!!ph.cloud && !ph.tooBig && ph.locked} action={!ph.cloud && <Btn title={ph.locked ? 'Open phone settings' : 'Add a screen lock'} h={50} onPress={() => openPhoneSettings(ph.locked ? 'all' : 'lock')} />}>{google}</Row>}
          {canKeep && <Row icon="repeat" title="Backup file" ok={!!file && !file.bad && !!file.at && file.where !== 'phone'} action={file ? <><Btn title={busy ? 'One moment' : 'Save now'} h={50} disabled={busy} onPress={again} /><View style={{ flexDirection: 'row', gap: 8 }}><Btn title="Change place" h={46} style={{ flex: 1 }} disabled={busy} onPress={pick} /><Btn title="Stop" h={46} style={{ flex: 1 }} onPress={() => { stopFile(); say('Stopped. The file is still where you put it.'); }} /></View></> : <Btn title={busy ? 'One moment' : 'Choose where'} h={54} bg={t.ink} c={t.bg} disabled={busy} onPress={pick} />}>{file ? (file.bad ? `Topset could not save to ${file.name}. It tries again by itself, or choose the place again.` : file.where === 'phone' ? `${file.name}, on this phone only. If the phone is lost, so is this copy. Google Drive is safer.` : `${file.name}, in ${WHERE[file.where]}. ${file.at ? `Saved ${ago(file.at)}.` : ''}`) : 'Pick a place once, such as your Google Drive, and Topset keeps a copy there after every workout. It also opens on an iPhone.'}</Row>}
          <Row icon="out" title={canKeep ? 'Send a copy yourself' : 'Save a copy'} ok={how === 'copy' ? true : null} action={<Btn title={canKeep ? 'Send a copy' : 'Save a copy'} h={canKeep ? 50 : 54} {...(canKeep ? {} : { bg: t.ink, c: t.bg })} disabled={busy} onPress={send} />}>{keep.copied.at ? `Last one ${ago(keep.copied.at)}.` : 'To email, a note, or anywhere you like.'}</Row>
          <Row icon="down" title="Bring it back" ok={null} action={<><Btn title="Open a backup file" h={50} disabled={busy || running} onPress={open} /><Btn title="Paste a backup" h={46} disabled={running} onPress={() => setAsk('paste')} /></>}>{running ? 'Finish your workout first.' : `This replaces what is in the app now.${canKeep ? ' Topset then keeps using that file.' : ''}`}</Row>
          {copies.length > 0 && <Row icon="back" title="Go back" ok={null} action={<>{copies.map((c) => <Btn key={c.k} title={`${c.k === 'update' ? (c.v ? `Before the update from ${c.v}` : 'Before the last update') : `From ${ago(c.at)}`}: ${c.n} ${c.n === 1 ? 'workout' : 'workouts'}`} h={50} disabled={busy || running} onPress={run(async () => { const k = await goBack(c.k); restored(k); })} />)}</>}>Topset copies everything on this phone before each update and once a day. If something ever goes wrong, put one of them back.</Row>}
          <T c={t.sub} style={{ borderTopWidth: 1, borderColor: t.line, paddingTop: 16 }}>Form videos and progress photos are too big for these copies. {canKeep ? 'They only move when Android copies one phone straight to another.' : ''}</T>
          <H>Your data</H>
          <T c={t.sub} style={{ marginBottom: 12 }}>{net ? 'Your workouts are on this phone. What friends see, and your locked backup, are also on the Topset server.' : 'Everything is on this phone. Nothing is sent anywhere unless you turn it on.'}</T>
          <Btn title="Bring workouts from another app" icon="down" h={50} style={{ marginBottom: 8 }} onPress={() => nav.navigate('Bring')} />
          <Btn title="Export to a spreadsheet" h={50} onPress={run(async () => { const list = get().workouts, r = await shareText(toCsv(get().sessions, (q) => tagOf(q, list).name), `topset-${day}.csv`, 'text/csv'); say(r === 'copied' ? 'Copied. Paste it into a spreadsheet.' : 'Spreadsheet ready.'); })} />
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}><Btn title="Privacy policy" h={50} style={{ flex: 1 }} onPress={() => nav.navigate('Legal', { doc: 'privacy' })} /><Btn title="Terms" h={50} style={{ flex: 1 }} onPress={() => nav.navigate('Legal', { doc: 'terms' })} /></View>
          <Btn title="Erase history" c={t.red} h={50} style={{ marginTop: 24 }} disabled={running} onPress={() => setAsk('history')} />
          <Btn title="Erase everything" c={t.red} h={50} style={{ marginTop: 8 }} disabled={running} onPress={() => setAsk('all')} />
          {example && <T size={14} c={t.sub} style={{ marginTop: 14 }}>This is the preview, with example workouts.</T>}
        </View>
      </ScrollView>
      <ActiveBar inset={ins.bottom} />
      <Sheet open={ask === 'paste'} onClose={() => setAsk(null)} title="Paste a backup"><T style={{ marginBottom: 12 }}>This replaces what is in the app now. You can undo it right after.</T><Field label="Backup text" multiline value={raw} onChangeText={setRaw} placeholder="Paste the backup here" /><Btn title="Restore" bg={t.ink} c={t.bg} disabled={!raw.trim()} style={{ marginTop: 12 }} onPress={paste} /></Sheet>
      <Sheet open={ask === 'history'} onClose={() => setAsk(null)} title="Erase your history?"><T style={{ marginBottom: 16 }}>Your logged workouts, food and measurements are removed. The workouts you built stay, and so do your videos, photos and links.{file ? ' Your backup file stays as it is, and Topset stops updating it.' : ''}</T><Btn title="Erase history" bg="#DB2A24" onPress={() => { stopFile(); set(NO_HISTORY); setAsk(null); say('Erased.'); }} /></Sheet>
      <Sheet open={ask === 'all'} onClose={() => { setAsk(null); setSure(''); }} title="Erase everything?"><T style={{ marginBottom: 12 }}>Everything Topset has saved on this phone is removed for good: workouts, food, measurements, photos, videos and settings.{file ? ' Your backup file is not deleted.' : ''} Workouts already sent to Health Connect stay there.</T><Field label="Type erase to confirm" value={sure} onChangeText={setSure} autoCapitalize="none" autoCorrect={false} placeholder="Type erase to confirm" /><Btn title="Erase everything" bg="#DB2A24" disabled={sure.trim().toLowerCase() !== 'erase'} style={{ marginTop: 12 }} onPress={eraseAll} /></Sheet>
    </View>
  );
}

/** Says at the top of Settings whether progress is safe, and opens the page for it. */
export function BackupRow() {
  const nav = useNavigation<Nav>(), keep = useApp((s) => s.keep), n = useApp((s) => s.sessions.length), saved = useApp((s) => s.online?.saved ?? null), [cloud] = useState(() => phoneStatus().cloud);
  const how = safety(keep, n, cloud, Date.now(), saved), f = how ? FIELD.green : FIELD.yellow, at = how === 'online' ? saved!.at : how === 'file' ? keep.file!.at : how === 'google' ? cloud : keep.copied.at;
  return (
    <Tap label={`Backup and your data. ${how ? 'Backed up' : 'Not backed up yet'}`} onPress={() => nav.navigate('Backup')} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: f.bg, borderRadius: 18, paddingHorizontal: 18, paddingVertical: 14, marginBottom: 26 }}>
      <Icon name={how ? 'check' : 'repeat'} c={f.ink} w={how ? 3.6 : 2.6} size={26} />
      <View style={{ flex: 1 }}><T w="b" size={19} c={f.ink}>{how ? 'Backed up' : 'Not backed up yet'}</T><T size={15} c={f.ink}>{how ? `Last one ${ago(at)}` : 'Keep your progress if you change phones'}</T></View>
      <Icon name="next" c={f.ink} />
    </Tap>
  );
}

/** A quiet line on Today when progress exists nowhere but on this phone. */
export function BackupNote() {
  const t = useTheme(), nav = useNavigation<Nav>(), keep = useApp((s) => s.keep), n = useApp((s) => s.sessions.length), example = useApp((s) => s.example), saved = useApp((s) => s.online?.saved ?? null);
  const [cloud] = useState(() => phoneStatus().cloud);
  if (example || n < 3 || Date.now() < keep.hush || safety(keep, n, cloud, Date.now(), saved)) return null;
  return (
    <View style={{ backgroundColor: t.panel, borderRadius: 16, padding: 16, marginTop: 14 }}>
      <T w="b" size={17}>Your {n} workouts are only on this phone</T>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}><Btn title="Back them up" h={46} bg={t.ink} c={t.bg} style={{ flex: 1 }} onPress={() => nav.navigate('Backup')} /><Btn title="Later" h={46} bg={t.line} c={t.ink} onPress={() => set((s) => ({ keep: { ...s.keep, hush: Date.now() + 7 * 86400000 } }))} /></View>
    </View>
  );
}

/** Shown when the saved data could not be opened. Nothing is written over while this is up. */
export function CannotRead({ onRetry, raw }: { onRetry: () => void; raw: () => Promise<string> }) {
  const f = FIELD.red, i = useSafeAreaInsets(), [ask, setAsk] = useState(false);
  return (
    <View style={{ flex: 1, backgroundColor: f.bg, justifyContent: 'center', padding: 24, paddingBottom: i.bottom + 24, gap: 10 }}>
      <T w="x" size={58} c={f.ink} accessibilityRole="header">Your data did not open</T>
      <T size={18} c={f.ink} style={{ marginBottom: 14 }}>It is still on the phone and has not been changed. Restarting the phone often fixes this.</T>
      <Btn title="Try again" h={60} bg={f.btn} c={f.btnInk} onPress={onRetry} />
      <Btn title="Save a copy of the data" h={52} bg={f.body} onPress={() => { raw().then((q) => shareText(q, 'topset-rescue.txt', 'text/plain')).catch(() => {}); }} />
      <Btn title={ask ? 'Tap again to erase and start over' : 'Start over'} h={52} bg="transparent" c={f.ink} onPress={() => { if (ask) wipe(); else setAsk(true); }} />
    </View>
  );
}
