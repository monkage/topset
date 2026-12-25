import { LU } from '../units';
import { useNavigation } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { medals, type Medal, type MedalSet } from '../engine';
import { PlateMedal, SpinMedal, TONE, barOf } from '../Medal';
import type { Nav } from '../nav';
import { useApp } from '../store';
import { FIELD, useTheme } from '../theme';
import { Bar, Sheet, T, Tap } from '../ui';
import { ActiveBar, TopBar, useTop } from './shared';

const n0 = (n: number) => n.toLocaleString('en-CA');
export function useMedals() { const s = useApp((q) => q.sessions), g = useApp((q) => q.weekGoal), a = useApp((q) => q.aims); return useMemo(() => medals(s, g, a), [s, g, a]); }
export function MedalSheet({ m, onClose }: { m: Medal | null; onClose: () => void }) {
  const t = useTheme();
  return (
    <Sheet open={!!m} onClose={onClose} title={m?.set ?? ''}>{m && <View style={{ paddingBottom: 10 }}>
      {m.at ? <SpinMedal m={m} size={240} /> : <View style={{ alignItems: 'center' }}><PlateMedal m={m} size={200} /></View>}
      <T w="x" size={46} center style={{ marginTop: 10 }}>{m.name}</T><T size={17} center c={t.sub}>{m.how}</T>
      {m.at ? <T w="b" size={17} center style={{ marginTop: 10 }}>Earned {new Date(m.at).toLocaleDateString('en-CA', { month: 'long', day: 'numeric', year: 'numeric' })}</T>
        : <View style={{ marginTop: 18 }}><Bar value={m.got / m.need} h={14} color={barOf(m.set)} bg={t.panel} /><T w="b" center style={{ marginTop: 8 }}>{n0(m.got)} of {n0(m.need)}</T></View>}
    </View>}</Sheet>
  );
}
/** Plates hung on a steel storage rack, one peg row per set. */
export function Rack() {
  const nav = useNavigation<Nav>(); const t = useTheme(); const ins = useSafeAreaInsets(); const list = useMedals(), [open, setOpen] = useState<Medal | null>(null), f = FIELD.black, top = useTop();
  const got = list.filter((m) => m.at).length, sets = Object.keys(TONE) as MedalSet[], next = list.filter((m) => !m.at).sort((a, b) => b.got / b.need - a.got / a.need)[0];
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <TopBar bg={f.bg} c={f.ink} title={top.down ? 'Your rack' : undefined} />
      <ScrollView {...top.scroll} contentContainerStyle={{ paddingBottom: ins.bottom + 40 }}>
        <View style={{ backgroundColor: f.bg, paddingBottom: 24 }}><View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={{ flex: 1 }}><T w="x" size={64} c={f.ink} accessibilityRole="header">The rack</T><T size={17} c={f.ink}>{got} of {list.length} plates earned</T></View>{next && <Tap label={`Next up, ${next.name}`} onPress={() => setOpen(next)} style={{ alignItems: 'center' }}><PlateMedal m={{ ...next, at: 1 }} size={96} /><T w="s" size={14} c={f.ink} style={{ marginTop: 4 }}>Next up</T></Tap>}</View>
          {next && <View style={{ marginTop: 16 }}><Bar value={next.got / next.need} h={12} color={barOf(next.set)} bg={f.body} /><T size={15} c={f.ink} style={{ marginTop: 6 }}>{next.how}. {n0(next.need - next.got)}{/ (lb|kg)\b/.test(next.how) ? ` ${LU()}` : ''} to go.</T></View>}
        </View></View>
        <View style={{ width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          {sets.map((k) => (
            <View key={k} style={{ marginTop: 26 }}>
              <T w="b" size={21} style={{ paddingHorizontal: 20 }}>{k}</T>
              <View>
                <View style={{ position: 'absolute', left: 0, right: 0, top: 58, height: 12, backgroundColor: '#8A909C' }} /><View style={{ position: 'absolute', left: 0, right: 0, top: 58, height: 4, backgroundColor: '#C9CED8' }} />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingTop: 8 }}>{list.filter((m) => m.set === k).map((m) => <Tap key={m.id} label={`${m.name}, ${m.at ? 'earned' : 'not yet'}`} onPress={() => setOpen(m)} style={{ width: 112, alignItems: 'center' }}><PlateMedal m={m} size={108} /><T w={m.at ? 'b' : 'r'} size={15} center c={m.at ? t.ink : t.sub} style={{ marginTop: 4 }}>{m.name}</T></Tap>)}</ScrollView>
              </View>
            </View>))}
        </View>
      </ScrollView>
      <ActiveBar inset={ins.bottom} /><MedalSheet m={open} onClose={() => setOpen(null)} />
    </View>
  );
}
