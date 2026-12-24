import React from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { Stage } from '../form/Show';
import { insideApp } from '../install';
import { useApp } from '../store';
import { PLATE } from '../theme';
import { Btn, Icon, T, type IconName } from '../ui';

/** Shown in Safari on an iPhone until Topset is on the Home Screen. */
export function Install({ onSkip }: { onSkip: () => void }) {
  const n = useApp((s) => (s.example ? 0 : s.sessions.length)), stuck = insideApp(), wide = Math.min(useWindowDimensions().width, 560) - 44;
  const Step = ({ i, icon, children }: { i: number; icon: IconName; children: string }) => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#0A3BC6', borderRadius: 18, padding: 14, marginBottom: 8 }}><View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} c="#0A3BC6" /></View><T w="b" size={18} c="#FFFFFF" style={{ flex: 1 }}>{i}. {children}</T></View>;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: PLATE.blue }} contentContainerStyle={{ padding: 22, paddingTop: 30, flexGrow: 1, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
      <View style={{ borderRadius: 28, overflow: 'hidden' }}><Stage step={29} w={wide} h={Math.min(290, wide * 0.8)} /></View>
      <T w="x" size={60} c="#FFFFFF" accessibilityRole="header" style={{ marginTop: 16 }}>Put Topset on your Home Screen</T>
      <T size={17} c="#FFFFFF" style={{ marginTop: 6, marginBottom: 18 }}>Then it opens full screen, works without internet, and keeps your workouts.</T>
      {stuck ? <><Step i={1} icon="out">Tap the menu and open this page in Safari</Step><Step i={2} icon="plus">Then add it to your Home Screen from there</Step></>
        : <><Step i={1} icon="out">Tap the Share button in Safari. On some iPhones it is behind the three dots</Step><Step i={2} icon="plus">Scroll down and tap Add to Home Screen</Step><Step i={3} icon="check">Tap Add, then open Topset from there</Step></>}
      <View style={{ flexGrow: 1, minHeight: 16 }} />
      <Btn title={n ? 'Open it here for now' : 'Try it here first'} h={52} bg="transparent" c="#FFFFFF" onPress={onSkip} />
      <T size={15} c="#FFFFFF" center>Safari can clear what you log here after a week without a visit. The Home Screen version starts fresh.</T>
    </ScrollView>
  );
}
