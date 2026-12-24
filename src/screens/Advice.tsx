import { useNavigation } from '@react-navigation/native';
import React, { useMemo } from 'react';
import { Linking, View } from 'react-native';
import { BASICS, coach, ENOUGH, type Tip } from '../coach';
import { SOURCES_LINK } from '../data/sources';
import type { Nav } from '../nav';
import { nextWorkout, set, setSettings, useApp, type AppState } from '../store';
import { useTheme } from '../theme';
import { Btn, Icon, T, Tap, type IconName } from '../ui';
import { H, Page } from './shared';

const useTips = (): { tips: Tip[]; s: AppState } => {
  const s = useApp((q) => q);
  return { s, tips: useMemo(() => coach(s), [s.sessions, s.settings, s.about, s.me, s.cardio, s.sleep, s.weekGoal, s.aims]) }; // eslint-disable-line react-hooks/exhaustive-deps
};
const LOOK: Record<Tip['kind'], IconName> = { care: 'heart', fix: 'up', good: 'check' };
function Row({ tip, first, s }: { tip: Tip; first: boolean; s: AppState }) {
  const t = useTheme(), nav = useNavigation<Nav>(), resting = !!s.settings.easyUntil && s.settings.easyUntil > Date.now();
  const act = tip.act === 'easy' ? (resting ? null : { title: 'Start an easy week', go: () => { set({ easyAsk: Date.now() }); setSettings({ easyUntil: Date.now() + 7 * 86400000 }); } })
    : tip.act === 'settings' ? { title: 'Change it in Settings', go: () => nav.navigate('Tabs', { screen: 'Settings' }) } : tip.act === 'edit' ? { title: 'Edit my workouts', go: () => nav.navigate(s.workouts.length > 1 ? 'Workouts' : 'Edit', (s.workouts.length > 1 ? undefined : { id: nextWorkout(s).id }) as never) } : null;
  return (
    <View style={{ flexDirection: 'row', gap: 14, paddingVertical: 14, borderTopWidth: first ? 0 : 1, borderColor: t.line }}>
      <Icon name={LOOK[tip.kind]} size={24} w={3} c={tip.kind === 'good' ? t.green : tip.kind === 'care' ? t.red : t.ink} />
      <View style={{ flex: 1 }}><T w="b" size={18}>{tip.title}</T><T c={t.sub} style={{ marginTop: 2 }}>{tip.body}</T>
        {act && <Btn title={act.title} h={44} style={{ marginTop: 10, alignSelf: 'flex-start', paddingHorizontal: 18 }} onPress={act.go} />}</View>
    </View>
  );
}
/** The one or two things most worth knowing, on the Progress page. */
export function AdviceTop() {
  const t = useTheme(), nav = useNavigation<Nav>(), { tips } = useTips(), good = tips.find((q) => q.kind === 'good'), first = tips.find((q) => q.kind !== 'good'), show = [first, good].filter((q): q is Tip => !!q);
  if (!show.length) return null;
  return (<>
    <H right={<Tap label="See all training tips" onPress={() => nav.navigate('Advice')} style={{ paddingHorizontal: 4 }}><T w="s" c={t.blue}>See all</T></Tap>}>From your training</H>
    {show.map((q, i) => <Tap key={q.id} label={`${q.title}. ${q.body}`} onPress={() => nav.navigate('Advice')} style={{ flexDirection: 'row', gap: 14, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderColor: t.line }}><Icon name={LOOK[q.kind]} size={24} w={3} c={q.kind === 'good' ? t.green : q.kind === 'care' ? t.red : t.ink} /><View style={{ flex: 1 }}><T w="b" size={17}>{q.title}</T><T size={15} c={t.sub}>{q.body}</T></View></Tap>)}
  </>);
}
export function AdviceScreen() {
  const nav = useNavigation<Nav>(), t = useTheme(), { tips, s } = useTips(), few = s.sessions.length < ENOUGH;
  return (
    <Page title="Training tips" onBack={() => nav.goBack()}>
      {tips.length > 0 ? tips.map((q, i) => <Row key={q.id} tip={q} first={i === 0} s={s} />) : <T c={t.sub}>{few ? `Log about ${ENOUGH} workouts over two weeks and this page starts talking about your training.` : 'Nothing to change right now. Keep doing what you are doing.'}</T>}
      <H>Good to know</H>
      {BASICS.map((q, i) => <View key={q.h} style={{ paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderColor: t.line }}><T w="b" size={17}>{q.h}</T><T c={t.sub} style={{ marginTop: 2 }}>{q.p}</T></View>)}
      <T size={15} c={t.sub} style={{ borderTopWidth: 1, borderColor: t.line, paddingTop: 14, marginTop: 4 }}>These are general tips for healthy adults, not medical or professional advice. If you are pregnant, injured or have a health condition, ask a professional first.</T>
      <Btn title="The research behind this" h={48} style={{ marginTop: 14 }} onPress={() => void Linking.openURL(SOURCES_LINK)} />
    </Page>
  );
}
