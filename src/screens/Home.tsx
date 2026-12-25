import { lift, LU, unlift } from '../units';
import { useNavigation } from '@react-navigation/native';
import React, { useEffect, useMemo } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EXERCISES, HOME_LABEL, type HomeGear } from '../data/exercises';
import { available, buildDay, homeGap } from '../engine';
import { tick } from '../lib/haptic';
import type { Nav } from '../nav';
import { set, setSettings, useApp } from '../store';
import { FIELD, useTheme } from '../theme';
import { GearPic, Room } from '../Room';
import { BodyMap, Btn, Icon, Stepper, T, Tap } from '../ui';
import { ActiveBar, ExRow, H, TopBar, shade, useTop } from './shared';

/** Your room. What is in it decides which home exercises you get. */
export function HomeGearScreen() {
  const nav = useNavigation<Nav>(); const t = useTheme(); const ins = useSafeAreaInsets(); const w = Math.min(useWindowDimensions().width, 600), s = useApp((q) => q.settings), list = useApp((q) => q.workouts), f = FIELD.yellow, top = useTop();
  useEffect(() => { set({ homeSet: true }); }, []);
  const flip = (g: HomeGear) => { tick(); setSettings({ home: { ...s.home, [g]: !s.home[g] } }); };
  const can = useMemo(() => EXERCISES.filter((x) => available(x, s, 'home')), [s]), days = useMemo(() => list.map((k) => ({ k, slots: buildDay(k.slots, s, 'home', false) })), [list, s]), gap = homeGap(list.flatMap((k) => k.slots), s);
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <TopBar bg={f.bg} c={f.ink} title={top.down ? 'Your home' : undefined} />
      <ScrollView {...top.scroll} contentContainerStyle={{ paddingBottom: ins.bottom + 40 }}>
        <View style={{ backgroundColor: f.bg }}><View style={{ width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          <View style={{ paddingHorizontal: 20, paddingBottom: 6 }}><T w="x" size={56} c={f.ink} accessibilityRole="header">What is in your room?</T><T size={17} c={f.ink} style={{ marginTop: 4 }}>Tap things in or out. {can.length} exercises work with this.</T></View>
          <Room w={w} have={s.home} onTap={flip} />
        </View></View>
        <View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 18 }}>{(Object.keys(HOME_LABEL) as HomeGear[]).map((g) => { const on = s.home[g]; return <Tap key={g} role="checkbox" on={on} onPress={() => flip(g)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, paddingLeft: 8, paddingRight: 14, height: 50, backgroundColor: on ? t.ink : t.panel }}><View style={{ width: 34, height: 34, borderRadius: 9, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}><GearPic g={g} size={28} /></View><T w="s" size={16} c={on ? t.bg : t.ink}>{HOME_LABEL[g]}</T>{on && <Icon name="check" size={16} c={t.bg} w={3.4} />}</Tap>; })}</View>
          {!!gap && <View style={{ backgroundColor: t.panel, borderRadius: 18, padding: 16, marginTop: 16, flexDirection: 'row', gap: 12, alignItems: 'center' }}><GearPic g="backpack" size={44} /><T size={16} style={{ flex: 1 }}>{gap}</T></View>}
          {s.home.dumbbells && <><H>Heaviest dumbbell at home</H><Stepper label="Heaviest home dumbbell" unit={LU()} value={Math.round(lift(s.homeMax))} step={LU() === 'kg' ? 2 : 5} min={LU() === 'kg' ? 2 : 5} max={150} big={54} onChange={(v) => setSettings({ homeMax: unlift(v) })} /></>}
          {days.map(({ k, slots }) => { const c = FIELD[k.color], sh = shade(slots.map((q) => q.ex), c.worked, c.helped); return (
            <View key={k.id}><View style={{ backgroundColor: c.bg, borderRadius: 22, marginTop: 26, paddingLeft: 18, paddingRight: 8, flexDirection: 'row', alignItems: 'center' }}><View style={{ flex: 1 }}><T w="x" size={38} c={c.ink}>{k.name}</T><T w="b" size={15} c={c.ink}>at home, {slots.length} exercises</T></View><BodyMap side="front" height={120} fills={sh} base={c.body} /><View style={{ marginLeft: -12 }}><BodyMap side="back" height={120} fills={sh} base={c.body} /></View></View>
              {slots.map((q, i) => <ExRow key={q.ex} id={q.ex} first={i === 0} onPress={() => nav.navigate('Exercise', { id: q.ex })} right={<Icon name="next" size={20} c={t.sub} />} />)}</View>); })}
          <Btn title="Looks right" bg={t.ink} c={t.bg} h={60} style={{ marginTop: 20 }} onPress={() => nav.goBack()} />
        </View>
      </ScrollView>
      <ActiveBar inset={ins.bottom} />
    </View>
  );
}
