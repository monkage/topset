import React, { useEffect, useState } from 'react';
import { AppState, Linking, Modal, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import app from '../app.json';
import { canUpdate, install, latest } from './lib/update';
import { flush, get, set, useApp } from './store';
import { PLATE } from './theme';
import { newer, type Release } from './update';
import { Bar, Btn, Icon, T } from './ui';

export const VERSION: string = app.expo.version;
let show: ((r: Release) => void) | null = null, checked = 0;
/** Looks for a newer version. The quiet check runs at most every six hours and respects "Later". */
export async function checkUpdate(asked = false): Promise<'new' | 'latest' | 'failed'> {
  if (!asked && (!canUpdate || get().active || Date.now() - checked < 6 * 3600000)) return 'latest';
  try {
    const r = await latest(); checked = Date.now();
    if (!r || !newer(r.version, VERSION)) return 'latest';
    const { later } = get(); if (asked || later.v !== r.version || Date.now() > later.until) show?.(r);
    return 'new';
  } catch { return 'failed'; }
}
/** So the popup can be seen in the browser preview. */
export const showExample = () => show?.({ version: '9.9.9', notes: ['This is what an update looks like', 'The new things in it are listed here'], url: '', page: '', mb: 43 });

export function UpdatePopup() {
  const ready = useApp((s) => s.ready), busy = useApp((s) => !!s.active), [r, setR] = useState<Release | null>(null), [p, setP] = useState<number | null>(null), [err, setErr] = useState(false);
  useEffect(() => { show = (q) => { setErr(false); setP(null); setR(q); }; return () => { show = null; }; }, []);
  useEffect(() => { if (!ready) return; const k = setTimeout(() => checkUpdate(), 2500), sub = AppState.addEventListener('change', (s) => { if (s === 'active') checkUpdate(); }); return () => { clearTimeout(k); sub.remove(); }; }, [ready]);
  const later = () => { if (r?.url) set({ later: { v: r.version, until: Date.now() + 2 * 86400000 } }); setR(null); };
  const go = async () => {
    if (!r) return; if (!r.url) { setR(null); return; }
    setErr(false); setP(0);
    try { await flush(); await install(r, setP); } catch { setErr(true); } finally { setP(null); }
  };
  const loading = p !== null;
  return (
    <Modal visible={!!r && !busy} transparent animationType="fade" onRequestClose={loading ? undefined : later} statusBarTranslucent navigationBarTranslucent>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 22 }]}>
        {r && <Animated.View entering={FadeInDown.springify().damping(17).stiffness(170)} style={{ backgroundColor: PLATE.blue, borderRadius: 28, overflow: 'hidden', width: '100%', maxWidth: 420, maxHeight: '86%', alignSelf: 'center' }} accessibilityViewIsModal>
          <View style={{ position: 'absolute', right: -58, top: -58 }} pointerEvents="none"><Svg width={210} height={210} viewBox="0 0 210 210"><Circle cx={105} cy={105} r={102} fill="#0A3BC6" /><Circle cx={105} cy={105} r={76} fill="none" stroke={PLATE.blue} strokeWidth={5} /><Circle cx={105} cy={105} r={24} fill={PLATE.yellow} /><Path d="M105 114V96M97 103l8-8 8 8" stroke="#101114" strokeWidth={4.5} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg></View>
          <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 12 }}>
            <T w="b" size={16} c="#FFFFFF">Update available</T>
            <T w="x" size={58} c="#FFFFFF" accessibilityRole="header" style={{ marginBottom: 14, maxWidth: 220 }}>Topset {r.version}</T>
            {(r.notes.length ? r.notes : ['Fixes and improvements']).map((n) => <View key={n} style={{ flexDirection: 'row', gap: 10, paddingVertical: 5 }}><Icon name="check" size={20} c={PLATE.yellow} w={3.2} /><T size={17} c="#FFFFFF" style={{ flex: 1 }}>{n}</T></View>)}
            <T size={15} c="#FFFFFF" style={{ marginTop: 12 }}>{err ? 'The download did not finish. Check your connection and try again, or get it from the website.' : `Your workouts stay. About ${r.mb} MB.`}</T>
          </ScrollView>
          <View style={{ padding: 20, paddingTop: 8, gap: 8 }}>
            {loading ? <View accessibilityLiveRegion="polite"><Bar value={p} h={16} color={PLATE.yellow} bg="#0A3BC6" /><T w="b" size={16} c="#FFFFFF" center style={{ marginTop: 12, marginBottom: 10 }}>{p < 1 ? `Downloading, ${Math.round(p * 100)}%` : 'Android will ask you to install it'}</T></View>
              : <><Btn title={err ? 'Try again' : 'Install'} h={62} bg="#FFFFFF" c="#0A3BC6" onPress={go} />{err && <Btn title="Open the website" h={52} bg="#0A3BC6" c="#FFFFFF" onPress={() => { Linking.openURL(r.page).catch(() => {}); }} />}<Btn title="Later" h={50} bg="transparent" c="#FFFFFF" onPress={later} /></>}
          </View>
        </Animated.View>}
      </View>
    </Modal>
  );
}
