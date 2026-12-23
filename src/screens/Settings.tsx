import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import type { Nav } from '../nav';
import { View } from 'react-native';
import { GEAR_LABEL, type Gear } from '../data/exercises';
import { toCsv } from '../engine';
import { openText, shareText } from '../lib/files';
import { NO_HISTORY, backupText, get, restore, set, setSettings, tagOf, useApp } from '../store';
import { useTheme } from '../theme';
import { Btn, Choice, Sheet, Stepper, T } from '../ui';
import { Field } from './Edit';
import { QUIET } from '../actions';
import { canUpdate } from '../lib/update';
import { VERSION, checkUpdate, showExample } from '../UpdatePopup';
import { H, Page, Switch } from './shared';
import { RangePick } from './Tune';

export function SettingsScreen() {
  const t = useTheme(); const nav = useNavigation<Nav>(); const s = useApp((q) => q.settings), look = useApp((q) => q.appearance), gym = useApp((q) => q.gymName);
  const [msg, setMsg] = useState(''), [ask, setAsk] = useState(false), [looking, setLooking] = useState(false), [found, setFound] = useState('');
  const list = useApp((q) => q.workouts), showFood = useApp((q) => q.showFood), showMob = useApp((q) => q.showMob), healthOn = useApp((q) => q.health.on), showClock = useApp((q) => q.showClock), autoPause = useApp((q) => q.autoPause); const [paste, setPaste] = useState(false), [raw, setRaw] = useState('');
  const day = new Date().toLocaleDateString('en-CA');
  const send = async (text: string, name: string, mime: string, what: string) => { try { setMsg((await shareText(text, name, mime)) === 'copied' ? `${what} copied. Paste it into a note or an email to yourself.` : `${what} ready.`); } catch { setMsg(`${what} could not be saved. Try again.`); } };
  const take = (txt: string) => { try { const n = restore(txt); setPaste(false); setRaw(''); setMsg(`Restored ${n} ${n === 1 ? 'workout' : 'workouts'}.`); } catch { setMsg('That is not a Topset backup.'); setPaste(false); } };
  const open = async () => { try { const txt = await openText(); if (txt) take(txt); } catch { setMsg('That file could not be opened.'); } };
  return (
    <Page title="Settings">
      <T w="b" size={21} accessibilityRole="header">Reps per set</T>
      <T c={t.sub} style={{ marginVertical: 8 }}>Main lifts</T>
      <RangePick value={s.big} onChange={(big) => setSettings({ big })} presets={['6-10', '8-10', '8-12']} />
      <T c={t.sub} style={{ marginTop: 16, marginBottom: 8 }}>Smaller lifts, like raises and curls</T>
      <RangePick value={s.small} onChange={(small) => setSettings({ small })} presets={['8-10', '8-12', '10-15']} />
      <T c={t.sub} style={{ marginTop: 16, marginBottom: 8 }}>Bodyweight, like push-ups</T>
      <RangePick value={s.body} onChange={(body) => setSettings({ body })} presets={['8-10', '10-15', '12-20']} />
      <T size={15} c={t.sub} style={{ marginTop: 12 }}>Suggestions follow these. If the next weight is too big a jump for your range, the app has you add reps first.</T>
      <H>Rest between sets</H>
      <Choice value={s.rest} onChange={(v) => setSettings({ rest: v })} options={[60, 90, 120, 180].map((v) => ({ v, t: v < 120 ? `${v} sec` : `${v / 60} min` }))} />
      <T size={15} c={t.sub} style={{ marginTop: 10 }}>Smaller lifts stop at 90 seconds.</T>
      <H>During a workout</H>
      <Switch first label="Show the clock" on={showClock} onPress={() => set({ showClock: !showClock })} />
      <Switch label={`Pause by itself after ${QUIET} quiet minutes`} on={autoPause} onPress={() => set({ autoPause: !autoPause })} />
      <H>What you see</H>
      <Switch first label="Show the Food tab" on={showFood} onPress={() => set({ showFood: !showFood })} />
      <Switch label="Offer mobility on Today" on={showMob} onPress={() => set({ showMob: !showMob })} />
      <H>Your gym</H>
      <Field label="Gym name" value={gym} maxLength={14} placeholder="Gym name" onChangeText={(v) => set({ gymName: v })} />
      <T c={t.sub} style={{ marginTop: 12 }}>Turn on what it has. Only these show up in your workouts and swaps.</T>
      {(Object.keys(GEAR_LABEL) as Gear[]).filter((g) => !['bodyweight', 'bag', 'band'].includes(g)).map((g, i) => <Switch key={g} first={i === 0} label={GEAR_LABEL[g]} on={!!s.gear[g]} onPress={() => setSettings({ gear: { ...s.gear, [g]: !s.gear[g] } })} />)}
      <H>At home</H>
      <Btn title="What is in your room" onPress={() => nav.navigate('Home')} />
      <H>Heaviest dumbbell</H>
      <View style={{ flexDirection: 'row', gap: 16 }}>
        <View style={{ flex: 1 }}><T c={t.sub} center>Gym</T><Stepper label="Heaviest gym dumbbell" unit="lb" value={s.gymMax} step={5} min={10} max={150} big={44} onChange={(v) => setSettings({ gymMax: v })} /></View>
        <View style={{ flex: 1 }}><T c={t.sub} center>Home</T><Stepper label="Heaviest home dumbbell" unit="lb" value={s.homeMax} step={5} min={5} max={150} big={44} onChange={(v) => setSettings({ homeMax: v })} /></View>
      </View>
      <H>Health data</H>
      <T c={t.sub} style={{ marginBottom: 12 }}>Google Fit, Fitbit, Samsung Health and most watches.</T>
      <Btn title={healthOn ? 'Health settings' : 'Connect'} icon="heart" onPress={() => nav.navigate('Health')} />
      <H>Appearance</H>
      <Choice value={look} onChange={(v) => set({ appearance: v })} options={[{ v: 'auto', t: 'Match phone' }, { v: 'light', t: 'Light' }, { v: 'dark', t: 'Dark' }]} />
      <H>Your data</H>
      <T c={t.sub} style={{ marginBottom: 12 }}>Everything is saved on this phone and never sent to a Topset server. Scanning a new product sends only its barcode to Open Food Facts, and checking for updates only asks GitHub for the newest version. Android may include it in your own Google backup. A backup file holds your workouts, food, links, notes and settings, but not your videos or photos.</T>
      <View style={{ flexDirection: 'row', gap: 10 }}><Btn title="Back up" h={50} style={{ flex: 1 }} onPress={() => send(backupText(), `topset-${day}.json`, 'application/json', 'Backup')} /><Btn title="Restore" h={50} style={{ flex: 1 }} onPress={() => setPaste(true)} /></View>
      <Btn title="Export to a spreadsheet" h={50} style={{ marginTop: 10 }} onPress={() => send(toCsv(get().sessions, (q) => tagOf(q, list).name), `topset-${day}.csv`, 'text/csv', 'Spreadsheet')} />
      <Btn title="Erase history" c={t.red} h={50} style={{ marginTop: 10 }} onPress={() => setAsk(true)} />
      {!!msg && <T accessibilityLiveRegion="polite" style={{ marginTop: 12 }}>{msg}</T>}
      <H>Updates</H>
      <T c={t.sub} style={{ marginBottom: 12 }}>You have Topset {VERSION}. When a new version is out, a popup asks if you want it.</T>
      <Btn title={canUpdate ? (looking ? 'Checking' : 'Check now') : 'Show me the popup'} icon="repeat" h={50} disabled={looking} onPress={async () => { if (!canUpdate) { showExample(); return; } setLooking(true); setFound(''); const r = await checkUpdate(true); setLooking(false); setFound(r === 'latest' ? 'You have the newest version.' : r === 'failed' ? 'Could not check. Try again when you are online.' : ''); }} />
      {!!found && <T accessibilityLiveRegion="polite" style={{ marginTop: 12 }}>{found}</T>}
      <T size={14} c={t.sub} style={{ marginTop: 30 }}>Exercise drawings by Everkinetic, CC BY-SA 4.0, recoloured. Food data by TempoLife (tempolife.app), CC BY 4.0, from USDA FoodData Central. Scanned products by Open Food Facts, ODbL. Body map by react-native-body-highlighter, MIT. Weights are suggestions, not medical advice.</T>
      <Sheet open={paste} onClose={() => setPaste(false)} title="Restore a backup"><T style={{ marginBottom: 12 }}>This replaces what is in the app now.</T><Btn title="Choose a file" onPress={open} /><T c={t.sub} center style={{ marginVertical: 12 }}>or</T><Field label="Backup text" multiline value={raw} onChangeText={setRaw} placeholder="Paste the backup here" /><Btn title="Restore" bg={t.ink} c={t.bg} disabled={!raw.trim()} style={{ marginTop: 12 }} onPress={() => take(raw)} /></Sheet>
      <Sheet open={ask} onClose={() => setAsk(false)} title="Erase your history?"><T style={{ marginBottom: 16 }}>Your history and measurements are removed for good. The workouts you built stay, and so do your clips and links.</T><Btn title="Erase history" bg="#DB2A24" onPress={() => { set(NO_HISTORY); setAsk(false); setMsg('Erased.'); }} /></Sheet>
    </Page>
  );
}

