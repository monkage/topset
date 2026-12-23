import React, { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dayKey } from '../food';
import { hm } from '../health';
import { canLink, openHealth } from '../lib/health';
import { set, useApp } from '../store';
import { connectHealth, syncHealth } from '../sync';
import { FIELD, useTheme } from '../theme';
import { Btn, Icon, T, type IconName } from '../ui';
import { Line } from './Chart';
import { ActiveBar, H, TopBar, useTop } from './shared';

const keyBack = (d: number) => dayKey(Date.now() - d * 86400000);
/** What the page looks like with a watch connected. Only used by the browser preview. */
const SAMPLE = { sleep: Object.fromEntries([432, 388, 451, 405, 312, 467, 420].map((n, i) => [keyBack(i), n])), pulse: Object.fromEntries([58, 58, 59, 61, 60, 60, 62, 61, 63, 62, 63, 64].map((n, i) => [keyBack(i * 2), n])), steps: { [keyBack(0)]: 3260 } as Record<string, number>, cm: 178, lb: 186.6 };

export function HealthScreen() {
  const t = useTheme(), ins = useSafeAreaInsets(), top = useTop(), f = FIELD.red, s = useApp((q) => q);
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [demo, setDemo] = useState(false), on = s.health.on || demo;
  useEffect(() => { syncHealth(); }, []);
  const data = demo ? SAMPLE : { sleep: s.sleep, pulse: s.pulse, steps: s.steps, cm: s.healthCm, lb: s.body[s.body.length - 1]?.lb };
  const connect = async () => {
    setBusy(true); setMsg('');
    try { const r = await connectHealth(); setMsg(r === 'ok' ? '' : r === 'missing' ? 'Health Connect is not set up on this phone. Update it in the Play Store, then try again.' : 'Nothing was allowed. You can change that in Health Connect.'); } catch { setMsg('That did not work. Try again in a moment.'); }
    setBusy(false);
  };
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(Date.now() - (6 - i) * 86400000); return { d, n: data.sleep[dayKey(d.getTime())] ?? 0 }; }), slept = week.filter((q) => q.n), avg = slept.length ? slept.reduce((a, q) => a + q.n, 0) / slept.length : 0;
  const pulse = Object.entries(data.pulse).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => ({ t: new Date(`${k}T12:00:00`).getTime(), v }));
  const has = (k: string) => demo || s.health.got.includes(k), ago = Math.round((Date.now() - s.health.last) / 60000);
  const Item = ({ icon, name, val, ok, first }: { icon: IconName; name: string; val: string; ok: boolean; first?: boolean }) => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, borderTopWidth: first ? 0 : 1, borderColor: t.line }}><Icon name={icon} c={ok ? t.ink : t.sub} /><T w="b" size={17} c={ok ? t.ink : t.sub} style={{ flex: 1 }}>{name}</T><T size={16} c={ok ? t.ink : t.sub}>{val}</T></View>;
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <TopBar bg={f.bg} c={f.ink} title={top.down ? 'Health' : undefined} />
      <ScrollView {...top.scroll} contentContainerStyle={{ paddingBottom: ins.bottom + 40 }}>
        <View style={{ backgroundColor: f.bg, paddingBottom: 22 }}><View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          <T w="x" size={64} c={f.ink} accessibilityRole="header">Health</T>
          <T w="b" size={18} c={f.ink}>{demo ? 'An example, with a watch connected' : on ? (s.health.last ? `Synced ${ago < 1 ? 'just now' : ago < 60 ? `${ago} min ago` : new Date(s.health.last).toLocaleString('en-CA', { weekday: 'short', hour: 'numeric', minute: '2-digit' })}` : 'Connected') : 'Google Fit, Fitbit, Samsung Health and most watches, in one place'}</T>
          {!on && <T c={f.ink} style={{ marginTop: 8 }}>They all share through Health Connect, which is built into Android. Connect once and Topset fills in the rest.</T>}
          {canLink ? <Btn title={busy ? 'One moment' : s.health.on ? 'Sync now' : 'Connect'} icon={s.health.on ? 'repeat' : 'link'} disabled={busy} h={62} bg={f.btn} c={f.btnInk} style={{ marginTop: 16 }} onPress={() => { if (s.health.on) { setBusy(true); syncHealth(true).then((ok) => { setBusy(false); setMsg(ok ? '' : 'Could not sync just now.'); }); } else connect(); }} />
            : <Btn title={demo ? 'Hide the example' : 'Show me an example'} h={62} bg={f.btn} c={f.btnInk} style={{ marginTop: 16 }} onPress={() => setDemo(!demo)} />}
          {!!msg && <T w="b" c={f.ink} style={{ marginTop: 12 }} accessibilityLiveRegion="polite">{msg}</T>}
        </View></View>
        <View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          {!canLink && <T c={t.sub} style={{ marginTop: 16 }}>Connecting needs the installed Android app. A web page is not allowed to read health data.</T>}
          {avg > 0 && <>
            <H>Sleep</H>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}><T w="x" size={54}>{hm(Math.round(avg))}</T><T c={t.sub} style={{ marginBottom: 8 }}>a night this week</T></View>
            <View style={{ flexDirection: 'row', gap: 8, height: 150, marginTop: 10 }}>{week.map(({ d, n }) => <View key={d.getTime()} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 6 }} accessible accessibilityLabel={`${d.toLocaleDateString('en-CA', { weekday: 'long' })}, ${n ? hm(n) : 'no data'}`}><T size={13} c={t.sub}>{n ? (n / 60).toFixed(1) : ''}</T><View style={{ width: '100%', height: Math.max(4, Math.min(1, n / 540) * 96), borderRadius: 10, backgroundColor: n ? (n < 330 ? '#FFC400' : t.dark ? '#7FA0FF' : '#0B49F5') : t.panel }} /><T size={14} c={t.sub}>{d.toLocaleDateString('en-CA', { weekday: 'short' }).slice(0, 3)}</T></View>)}</View>
            <T size={15} c={t.sub} style={{ marginTop: 10 }}>After a short night, Today reminds you to go easy.</T>
          </>}
          {pulse.length > 1 && <><H>Heart</H><Line points={pulse} unit="bpm" label="Resting heart rate" color={t.dark ? '#FF7A72' : '#DB2A24'} /><T size={15} c={t.sub} style={{ marginTop: 8 }}>It tends to drift down as your fitness improves. For anything that worries you, ask a doctor.</T></>}
          <H>Comes in</H>
          <Item first icon="steps" name="Steps" ok={has('read:Steps')} val={has('read:Steps') ? `${(data.steps[dayKey()] ?? 0).toLocaleString('en-CA')} today` : 'Off'} />
          <Item icon="chart" name="Weight" ok={has('read:Weight')} val={has('read:Weight') ? (data.lb ? `${data.lb} lb` : 'None yet') : 'Off'} />
          <Item icon="up" name="Height" ok={has('read:Height')} val={has('read:Height') ? (data.cm ? `${Math.floor(Math.round(data.cm / 2.54) / 12)} ft ${Math.round(data.cm / 2.54) % 12} in` : 'None yet') : 'Off'} />
          <Item icon="moon" name="Sleep" ok={has('read:SleepSession')} val={has('read:SleepSession') ? (data.sleep[dayKey()] ? hm(data.sleep[dayKey()]) : 'None yet') : 'Off'} />
          <Item icon="heart" name="Resting heart rate" ok={has('read:RestingHeartRate')} val={has('read:RestingHeartRate') ? (pulse.length ? `${pulse[pulse.length - 1].v} bpm` : 'None yet') : 'Off'} />
          <H>Goes out</H>
          <Item first icon="today" name="Workouts and cardio" ok={has('write:ExerciseSession')} val={has('write:ExerciseSession') ? 'On' : 'Off'} />
          <Item icon="chart" name="Weigh-ins" ok={has('write:Weight')} val={has('write:Weight') ? 'On' : 'Off'} />
          <H>Linking Google Fit or a watch</H>
          <T>Open that app's settings, find Health Connect, and allow it to share. Then come back and sync.</T>
          <T c={t.sub} style={{ marginTop: 10 }}>Health data stays on this phone. It is only used for the numbers you see here, your food target and the short night reminder.</T>
          {canLink && <Btn title="Open Health Connect" h={50} style={{ marginTop: 16 }} onPress={openHealth} />}
          {s.health.on && <Btn title="Stop syncing" h={50} c={t.red} style={{ marginTop: 10 }} onPress={() => set({ health: { ...s.health, on: false } })} />}
        </View>
      </ScrollView>
      <ActiveBar inset={ins.bottom} />
    </View>
  );
}
