import React, { useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Rect } from 'react-native-svg';
import { MIN_AGE } from '../age';
import { LEGAL_V, type Doc } from '../data/legal';
import { bringBack } from '../keep';
import { canKeep } from '../lib/keep';
import { Crew } from '../crew/Crew';
import { set, useApp } from '../store';
import { PLATE } from '../theme';
import { Btn, Icon, T, Tap, type IconName } from '../ui';
import { LegalCover } from './Legal';

const DEEP = '#0A3BC6';
/** A loaded bar running off the right edge. */
const Bar = ({ w }: { w: number }) => {
  const h = 132, v = (w * 190) / h;
  return (
    <Svg width={w} height={h} viewBox={`0 0 ${v} 190`} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Rect x={0} y={89} width={v} height={12} fill={DEEP} />
      <Rect x={v - 206} y={80} width={14} height={30} rx={3} fill="#FFFFFF" />
      <Rect x={v - 188} y={0} width={40} height={190} rx={8} fill={PLATE.yellow} /><Rect x={v - 144} y={14} width={34} height={162} rx={8} fill={PLATE.red} /><Rect x={v - 106} y={36} width={28} height={118} rx={7} fill={PLATE.green} /><Rect x={v - 74} y={58} width={22} height={74} rx={6} fill="#FFFFFF" />
    </Svg>
  );
};

/** Shown before anything else until the terms are agreed to: on a new phone, after a restore, and when the terms change. */
export function Welcome({ restored }: { restored: boolean }) {
  const i = useSafeAreaInsets(), w = Math.min(useWindowDimensions().width, 600), n = useApp((s) => s.sessions.length), example = useApp((s) => s.example), again = useApp((s) => !!s.agreed);
  const [ok, setOk] = useState(false), [doc, setDoc] = useState<Doc | null>(null), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const back = restored && n > 0, mine = n > 0 && !example;
  const go = () => set({ agreed: { v: LEGAL_V, at: Date.now() } });
  const fromFile = async () => { setBusy(true); setMsg(''); try { const k = await bringBack(); if (k !== null) go(); } catch (e) { console.warn('backup file', String(e)); setMsg(e instanceof Error && e.message.includes('backup') ? e.message : 'That file could not be opened.'); } setBusy(false); };
  const Point = ({ icon, h, p }: { icon: IconName; h: string; p: string }) => <View style={{ flexDirection: 'row', gap: 14, paddingVertical: 9 }}><Icon name={icon} size={26} c={PLATE.yellow} w={2.6} /><View style={{ flex: 1 }}><T w="b" size={18} c="#FFFFFF">{h}</T><T size={16} c="#FFFFFF">{p}</T></View></View>;
  return (
    <View style={{ flex: 1, backgroundColor: PLATE.blue }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: i.top + 18, paddingBottom: i.bottom + 18, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
        <Bar w={w} />
        <View style={{ paddingHorizontal: 22, marginTop: 14, flexGrow: 1 }}>
          <View style={{ position: 'absolute', right: 20, top: -Math.min(62, w * 0.145) }}><Crew always who="bumper" mood={back ? 'happy' : 'hello'} color="yellow" on="dark" size={Math.min(156, w * 0.365)} /></View>
          <T w="x" size={back ? 62 : 84} c="#FFFFFF" accessibilityRole="header">{back ? 'Welcome back' : again ? 'New terms' : mine ? 'One new step' : 'Topset'}</T>
          {(back || mine) && <T w="b" size={18} c="#FFFFFF" style={{ marginBottom: 6 }}>{back ? `Your ${n} ${n === 1 ? 'workout is' : 'workouts are'} here again.` : 'Your workouts are safe. Please read this once, then carry on.'}</T>}
          <Point icon="home" h="It stays with you" p="No ads and no tracking. Everything is on your phone. Nothing goes online unless you decide to train with friends." />
          <Point icon="bulb" h="Suggestions, not medical advice" p="You decide what to lift. Ask a doctor first if you have a health problem, and stop if something hurts." />
          <View style={{ flexGrow: 1, minHeight: 12 }} />
          <View style={{ backgroundColor: DEEP, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 6, marginTop: 6 }}>
            <Tap role="checkbox" on={ok} label={`I am ${MIN_AGE} or older, and I agree to the terms and the privacy policy`} onPress={() => setOk(!ok)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 14, paddingVertical: 10 }}>
              <View style={{ width: 32, height: 32, borderRadius: 9, borderWidth: 3, borderColor: '#FFFFFF', backgroundColor: ok ? '#FFFFFF' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{ok && <Icon name="check" size={22} c={DEEP} w={4} />}</View>
              <T size={16} c="#FFFFFF" style={{ flex: 1 }}>I am {MIN_AGE} or older, and I agree to the terms and the privacy policy. If I am a minor, my parent or guardian agrees too.</T>
            </Tap>
            <View style={{ flexDirection: 'row', gap: 22, paddingLeft: 46 }}>
              {([['terms', 'Read the terms'], ['privacy', 'Privacy policy']] as const).map(([k, q]) => <Tap key={k} onPress={() => setDoc(k)}><T w="b" size={16} c="#FFFFFF" style={{ textDecorationLine: 'underline' }}>{q}</T></Tap>)}
            </View>
          </View>
          {!!msg && <T c="#FFFFFF" w="b" accessibilityLiveRegion="polite" style={{ marginTop: 12 }}>{msg}</T>}
          <Btn title={back || mine ? 'Carry on' : 'Start'} h={62} bg="#FFFFFF" c={DEEP} disabled={!ok || busy} style={{ marginTop: 14 }} onPress={go} />
          {!mine && <Btn title={canKeep ? 'I have a backup file' : 'I have a backup'} h={52} bg="transparent" c="#FFFFFF" disabled={!ok || busy} onPress={fromFile} />}
        </View>
      </ScrollView>
      {doc && <LegalCover doc={doc} onClose={() => setDoc(null)} />}
    </View>
  );
}
