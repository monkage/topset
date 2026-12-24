import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { MOODS, type AtlasMood, type BellMood, type BumperMood, type Who } from '../crew/art';
import { Crew } from '../crew/Crew';
import type { Color } from '../data/exercises';
import type { Nav } from '../nav';
import { set, useApp } from '../store';
import { FIELD, useTheme } from '../theme';
import { T, Tap } from '../ui';
import { Page, Switch } from './shared';

const NAME: Record<string, string> = { hello: 'Hello', happy: 'Happy', calm: 'Relaxed', think: 'Thinking', drink: 'Resting', party: 'Party', strong: 'Strong', stress: 'Hard set', rough: 'Rough day', grit: 'Determined', sleep: 'Asleep', cool: 'On fire', wow: 'Shocked', lift: 'Lifting', hoist: 'Holding up', flex: 'Flexing', cheer: 'Cheering', flag: 'Goal', coach: 'Coaching', stretch: 'Stretching', breathe: 'Breathing', jack: 'Warming up', swing: 'Hanging', home: 'At home' };
const ALL: { who: Who; name: string; line: string; bg: Color }[] = [
  { who: 'bumper', name: 'Bumper', line: 'A bumper plate who has been dropped a thousand times and never minds. He is there when you finish, good day or bad.', bg: 'yellow' },
  { who: 'atlas', name: 'Atlas', line: 'An ant who lifts far more than she should. She turns up for new bests, goals and new ranks.', bg: 'green' },
  { who: 'bell', name: 'Bell', line: 'The coach. Looks after warm-ups, mobility, home workouts and rest days.', bg: 'blue' },
];
const PAINTS: Color[] = ['blue', 'yellow', 'red', 'green', 'pink', 'black'];
/** All three, with every mood they have. */
export function CrewPage() {
  const nav = useNavigation<Nav>(), t = useTheme(), w = Math.min(useWindowDimensions().width, 600), pals = useApp((s) => s.pals), [mood, setMood] = useState<Record<Who, string>>({ bumper: 'hello', atlas: 'lift', bell: 'coach' }), [paint, setPaint] = useState<Color>('blue');
  return (
    <Page title="Meet the crew" onBack={() => nav.goBack()}>
      <Switch first label="Show them around the app" on={pals} onPress={() => set({ pals: !pals })} />
      <T c={t.sub} style={{ marginBottom: 16 }}>One at a time, and never while you are logging a set. Tap them, they like it.</T>
      {ALL.map(({ who, name, line, bg }) => { const f = FIELD[who === 'bumper' && paint === 'yellow' ? 'blue' : bg], light = f.ink !== '#FFFFFF' ? 'light' : 'dark', size = Math.min(230, w * 0.56), m = mood[who]; return (
        <View key={who} style={{ marginBottom: 26 }}>
          <View style={{ backgroundColor: f.bg, borderRadius: 28, paddingVertical: 18, alignItems: 'center' }}>
            {who === 'bumper' ? <Crew always who="bumper" mood={m as BumperMood} color={paint} size={m === 'strong' || m === 'stress' ? size * 1.24 : size} on={light} /> : who === 'atlas' ? <Crew always who="atlas" mood={m as AtlasMood} size={size} on={light} /> : <Crew always who="bell" mood={m as BellMood} size={size} on={light} />}
          </View>
          <T w="x" size={44} style={{ marginTop: 10 }}>{name}</T><T size={17} style={{ marginBottom: 10 }}>{line}</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>{MOODS[who].map((q) => { const on = q === m; return <Tap key={q} role="radio" on={on} label={NAME[q]} onPress={() => setMood({ ...mood, [who]: q })} style={{ paddingHorizontal: 16, borderRadius: 22, backgroundColor: on ? t.ink : t.panel }}><T w="s" size={16} c={on ? t.bg : t.ink}>{NAME[q]}</T></Tap>; })}</ScrollView>
          {who === 'bumper' && <View style={{ flexDirection: 'row', gap: 4, marginTop: 10, marginLeft: -4 }}>{PAINTS.map((c) => <Tap key={c} role="radio" on={c === paint} label={`${c} plate`} onPress={() => setPaint(c)} style={{ width: 48, height: 48, alignItems: 'center' }}><View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: FIELD[c].bg, borderWidth: 3, borderColor: c === paint ? t.ink : t.bg }} /></Tap>)}</View>}
        </View>); })}
    </Page>
  );
}
