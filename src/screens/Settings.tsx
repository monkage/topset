import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import type { Nav } from '../nav';
import { View } from 'react-native';
import { GEAR_LABEL, type Gear } from '../data/exercises';
import { set, setSettings, useApp } from '../store';
import { useTheme } from '../theme';
import { Crew } from '../crew/Crew';
import { PREVIEW } from '../preview';
import { noise } from '../sound';
import { FriendsRow } from './Friends';
import { Btn, Choice, Icon, Stepper, T, Tap } from '../ui';
import { BackupRow } from './Backup';
import { Field } from './Edit';
import { FeedbackRow } from './Feedback';
import { QUIET } from '../actions';
import { canUpdate } from '../lib/update';
import { VERSION, checkUpdate, showExample } from '../UpdatePopup';
import { H, Page, Switch } from './shared';
import { RangePick } from './Tune';

export function SettingsScreen() {
  const t = useTheme(); const nav = useNavigation<Nav>(); const s = useApp((q) => q.settings), look = useApp((q) => q.appearance), gym = useApp((q) => q.gymName);
  const [looking, setLooking] = useState(false), [found, setFound] = useState('');
  const sounds = useApp((q) => q.sounds), asked = useApp((q) => !!q.about), showFood = useApp((q) => q.showFood), showMob = useApp((q) => q.showMob), pals = useApp((q) => q.pals), healthOn = useApp((q) => q.health.on), showClock = useApp((q) => q.showClock), autoPause = useApp((q) => q.autoPause);
  return (
    <Page title="Settings">
      <BackupRow />
      <View style={{ marginTop: -14, marginBottom: 26, gap: 10 }}><FriendsRow /><Btn title="Bring workouts from another app" icon="down" onPress={() => nav.navigate('Bring')} /><FeedbackRow /></View>
      <Btn title={asked ? 'Change your plan answers' : 'Make a plan for you'} icon="star" style={{ marginTop: -12, marginBottom: 26 }} onPress={() => nav.navigate('SetUp')} />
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
      <Switch label="Sound effects" on={sounds} onPress={() => { set({ sounds: !sounds }); if (!sounds) noise('level'); }} />
      <Switch label="Show the mascots" on={pals} onPress={() => set({ pals: !pals })} />
      <Tap label="Meet the crew" onPress={() => nav.navigate('Crew')} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, justifyContent: 'flex-start', backgroundColor: t.panel, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, marginTop: 8 }}><Crew always who="bumper" mood="hello" size={76} /><View style={{ flex: 1 }}><T w="b" size={18}>Meet the crew</T><T size={15} c={t.sub}>Bumper, Hundo and Bell, and all their moods</T></View><Icon name="next" c={t.sub} /></Tap>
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
      <H>Updates</H>
      <T c={t.sub} style={{ marginBottom: 12 }}>You have Topset {VERSION}. {canUpdate || PREVIEW ? 'When a new version is out, a popup asks if you want it.' : 'It updates by itself. Close it and open it again to get a new version.'}</T>
      {(canUpdate || PREVIEW) &&
      <Btn title={canUpdate ? (looking ? 'Checking' : 'Check now') : 'Show me the popup'} icon="repeat" h={50} disabled={looking} onPress={async () => { if (!canUpdate) { showExample(); return; } setLooking(true); setFound(''); const r = await checkUpdate(true); setLooking(false); setFound(r === 'latest' ? 'You have the newest version.' : r === 'failed' ? 'Could not check. Try again when you are online.' : ''); }} />}
      {!!found && <T accessibilityLiveRegion="polite" style={{ marginTop: 12 }}>{found}</T>}
      <T size={14} c={t.sub} style={{ marginTop: 30 }}>Exercise drawings by Everkinetic, CC BY-SA 4.0, recoloured. Food data by TempoLife (tempolife.app), CC BY 4.0, from USDA FoodData Central. Scanned products by Open Food Facts, ODbL. Body map by react-native-body-highlighter, MIT. Weights are suggestions, not medical advice.</T>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}><Btn title="Privacy policy" h={48} style={{ flex: 1 }} onPress={() => nav.navigate('Legal', { doc: 'privacy' })} /><Btn title="Terms" h={48} style={{ flex: 1 }} onPress={() => nav.navigate('Legal', { doc: 'terms' })} /></View>
    </Page>
  );
}

