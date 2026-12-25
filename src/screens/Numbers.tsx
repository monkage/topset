import { useNavigation } from '@react-navigation/native';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import type { Nav } from '../nav';
import { NetError } from '../net';
import { numbers, type Numbers as All } from '../online';
import { FIELD, useTheme } from '../theme';
import { Btn, T } from '../ui';
import { Line } from './Chart';
import { H, Page } from './shared';

const n = (v: number) => v.toLocaleString('en-CA');
/** How many people use Topset. Only the keeper gets an answer from the server here. */
export function Numbers() {
  const nav = useNavigation<Nav>(), t = useTheme(), [q, setQ] = useState<All | null>(null), [msg, setMsg] = useState('');
  const load = useCallback(async () => { setMsg(''); try { setQ(await numbers()); } catch (e) { setMsg(e instanceof NetError ? e.message : 'That did not work. Try again.'); } }, []);
  useEffect(() => { void load(); }, [load]);
  const Big = ({ v, h, bg, ink }: { v: string; h: string; bg: string; ink: string }) => <View accessible accessibilityLabel={`${h}: ${v}`} style={{ flex: 1, backgroundColor: bg, borderRadius: 22, padding: 16 }}><T w="x" size={54} c={ink}>{v}</T><T size={16} c={ink}>{h}</T></View>;
  const Row = ({ h, v, first }: { h: string; v: string; first?: boolean }) => <View accessible style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 13, borderTopWidth: first ? 0 : 1, borderColor: t.line }}><T size={17}>{h}</T><T w="b" size={17}>{v}</T></View>;
  // The chart starts on the first day with something in it, and leaves out today, which is not over yet.
  const from = q ? q.days.findIndex((d) => d.open > 0) : -1, days = q && from >= 0 ? q.days.slice(from, -1).map((d) => ({ t: d.t + 43200000, v: d.open })) : [];
  return (
    <Page title="Your numbers" onBack={() => nav.goBack()}>
      {!q && !msg && <ActivityIndicator color={t.ink} style={{ marginTop: 40 }} />}
      {!!msg && <><View style={{ backgroundColor: FIELD.yellow.bg, borderRadius: 16, padding: 14 }}><T w="b" c="#101114" accessibilityLiveRegion="polite">{msg}</T></View><Btn title="Try again" style={{ marginTop: 10 }} onPress={load} /></>}
      {q && <>
        <View style={{ backgroundColor: FIELD.blue.bg, borderRadius: 26, padding: 20 }}><T w="b" size={17} c={FIELD.blue.ink}>Came back the week after</T><T w="x" size={92} c={FIELD.blue.ink}>{q.tried ? `${Math.round((q.back / q.tried) * 100)}%` : '–'}</T><T size={17} c={FIELD.blue.ink}>{q.tried ? `${n(q.back)} of ${n(q.tried)} people who joined at least a week ago.` : 'This starts a week after your first new person.'}</T></View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}><Big v={n(q.new)} h="New people" bg={t.panel} ink={t.ink} /><Big v={n(q.today)} h="Opened it today" bg={t.panel} ink={t.ink} /></View>
        <H>Opened it each day</H>
        {days.length > 1 ? <Line points={days} unit="people" label="Last full day" plain /> : <T c={t.sub}>The chart starts after two full days.</T>}
        <H>This week</H>
        <Row first h="People" v={q.before ? `${n(q.week)}, was ${n(q.before)}` : n(q.week)} /><Row h="On Android" v={n(q.android)} /><Row h="On iPhone" v={n(q.iphone)} />{q.apps.map((a) => <Row key={a.v} h={`Topset ${a.v}`} v={n(a.n)} />)}
        <H>In Friends</H><Row first h="Accounts" v={n(q.friends)} />
        <T size={14} c={t.sub} style={{ marginTop: 16 }}>Counted once a day per phone, from version 1.19.0. Days end at midnight UTC. People who had Topset before are in the opens, but not in the new people. iPhones count once Topset is on the Home Screen.</T>
        <Btn title="Refresh" icon="repeat" style={{ marginTop: 16 }} onPress={load} /></>}
    </Page>
  );
}
