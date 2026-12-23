import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GEAR_LABEL, HOME_LABEL, type Gear, type HomeGear } from '../data/exercises';
import type { Place } from '../engine';
import { addSplit, get, set, setSettings, useApp } from '../store';
import { FIELD, useTheme } from '../theme';
import { Btn, Choice, Icon, T, Tap } from '../ui';
import { Field } from './Edit';
import { PRESETS, fill } from './Split';

const GYM = (Object.keys(GEAR_LABEL) as Gear[]).filter((g) => !['bodyweight', 'bag', 'band'].includes(g)), ROOM = Object.keys(HOME_LABEL) as HomeGear[];
/** Which ready-made week suits each number of days. Two days is the full body week without its last day. */
const WEEK: Record<number, { preset: string; say: string }> = {
  2: { preset: 'Full body', say: 'Full body both days, taking turns.' }, 3: { preset: 'Full body', say: 'Full body three times, taking turns.' }, 4: { preset: 'Upper, lower', say: 'Upper body and legs, twice each.' },
  5: { preset: 'Five day mix', say: 'Push, pull, legs, upper, lower.' }, 6: { preset: 'Push, pull, legs twice', say: 'Push, pull and legs, twice each.' },
};

/** Three questions the first time, so the first workout already fits. Everything here can be changed later. */
export function SetUp() {
  const t = useTheme(), i = useSafeAreaInsets(), f = FIELD.yellow, s = useApp((q) => q.settings), place = useApp((q) => q.place), gym = useApp((q) => q.gymName);
  const [days, setDays] = useState(3);
  const Chip = ({ on, name, flip }: { on: boolean; name: string; flip: () => void }) => (
    <Tap role="checkbox" on={on} label={name} onPress={flip} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48, paddingHorizontal: 16, borderRadius: 24, backgroundColor: on ? t.ink : t.panel }}>{on && <Icon name="check" size={18} w={3.4} c={t.bg} />}<T w="s" c={on ? t.bg : t.ink}>{name}</T></Tap>
  );
  const done = () => {
    const w = WEEK[days], p = PRESETS.find((q) => q.name === w.preset)!, names = days === 2 ? p.names.map((n, k) => (k === 4 ? null : n)) : p.names;
    const week = fill(names);
    addSplit(p.name, week);
    // The two starter workouts only stay when the plan uses them.
    if (!week.includes('*')) set((q) => ({ workouts: q.workouts.filter((k) => week.includes(k.id)) }));
    set({ setUp: true, homeSet: place === 'home', gymName: get().gymName.trim() || 'Gym' });
  };
  const Q = ({ children }: { children: string }) => <T w="b" size={21} accessibilityRole="header" style={{ marginTop: 30, marginBottom: 12 }}>{children}</T>;
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ backgroundColor: f.bg, paddingTop: i.top + 18, paddingBottom: 22 }}><View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}><T w="x" size={60} c={f.ink} accessibilityRole="header">Make it yours</T><T w="b" size={18} c={f.ink}>Three quick things. You can change them any time.</T></View></View>
        <View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          {Q({ children: 'Where do you mostly train?' })}
          <Choice<Place> value={place} onChange={(v) => set({ place: v })} options={[{ v: 'gym', t: 'At a gym' }, { v: 'home', t: 'At home' }]} />
          {place === 'gym' && <View style={{ marginTop: 12 }}><Field label="Gym name" value={gym === 'Gym' ? '' : gym} maxLength={14} placeholder="Its name, if you like" onChangeText={(v) => set({ gymName: v || 'Gym' })} /></View>}
          {Q({ children: place === 'gym' ? 'What does it have?' : 'What do you have there?' })}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {place === 'gym' ? GYM.map((g) => <React.Fragment key={g}>{Chip({ on: !!s.gear[g], name: GEAR_LABEL[g], flip: () => setSettings({ gear: { ...s.gear, [g]: !s.gear[g] } }) })}</React.Fragment>)
              : ROOM.map((g) => <React.Fragment key={g}>{Chip({ on: s.home[g], name: HOME_LABEL[g], flip: () => setSettings({ home: { ...s.home, [g]: !s.home[g] } }) })}</React.Fragment>)}
          </View>
          <T size={15} c={t.sub} style={{ marginTop: 12 }}>Only exercises you can do with this show up.</T>
          {Q({ children: 'How many days a week?' })}
          <Choice value={days} onChange={setDays} options={[2, 3, 4, 5, 6].map((v) => ({ v, t: String(v) }))} />
          <T size={17} style={{ marginTop: 12 }}>{WEEK[days].say}</T>
          <T size={15} c={t.sub} style={{ marginTop: 4 }}>{days < 4 ? 'A good place to start if you are new.' : 'Miss a day and it waits for you.'}</T>
        </View>
      </ScrollView>
      <View style={{ padding: 16, paddingBottom: i.bottom + 12, borderTopWidth: 1, borderColor: t.line, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
        <Btn title="Done" h={60} bg={t.ink} c={t.bg} onPress={done} />
        <Btn title="Skip" h={46} bg="transparent" c={t.sub} onPress={() => set({ setUp: true })} />
      </View>
    </View>
  );
}
