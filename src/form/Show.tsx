import React, { useMemo, useRef } from 'react';
import { Modal, Platform, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { cheer, thump, tick } from '../lib/haptic';
import { quiet } from '../sound';
import { PAGE } from './page';

export interface Round { k: 'workouts' | 'effort' | 'gain' | 'strength'; a: number; b: number }
export type Scene =
  | { kind: 'climb'; from: number; to: number; first?: boolean }
  | { kind: 'fight'; id: string; won: boolean; theirs?: boolean; me: { name: string; step: number }; foe: { name: string; step: number }; rounds: Round[] };
/** The big moments: moving up, and fights. One drawn page plays both, with its own sound. */
export function Show({ q, onClose }: { q: Scene; onClose: () => void }) {
  const ins = useSafeAreaInsets(), calm = useReducedMotion(), done = useRef(false);
  // Anything typed by a person is escaped, so a name can never become part of the page.
  const html = useMemo(() => PAGE.replace('<head>', () => `<head><script>window.TOPSET=${JSON.stringify({ ...q, calm, mute: quiet(), pad: { t: ins.top, b: ins.bottom } }).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, '')}</script>`), []); // eslint-disable-line react-hooks/exhaustive-deps
  const close = () => { if (!done.current) { done.current = true; onClose(); } };
  const hear = (text: unknown) => { try { const m = JSON.parse(String(text)) as { t: string; m?: string }; if (m.t === 'close') close(); else if (m.t === 'cheer') cheer(); else if (m.t === 'thump') thump(); else if (m.t === 'tick') tick(); else if (m.t === 'error') console.warn('show', m.m); } catch { /* Not one of ours. */ } };
  return (
    <Modal visible transparent={false} animationType="fade" onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
      <View style={{ flex: 1, backgroundColor: '#14151A' }} accessibilityViewIsModal>
        {Platform.OS === 'web' ? <Frame html={html} hear={hear} /> : <WebView source={{ html }} originWhitelist={['about:*']} onShouldStartLoadWithRequest={(r) => r.url.startsWith('about:')} onMessage={(e) => hear(e.nativeEvent.data)} onRenderProcessGone={close} onError={close} style={{ flex: 1, backgroundColor: '#14151A' }} containerStyle={StyleSheet.absoluteFill} scrollEnabled={false} overScrollMode="never" bounces={false} setBuiltInZoomControls={false} textZoom={100} mediaPlaybackRequiresUserAction={false} allowFileAccess={false} domStorageEnabled={false} setSupportMultipleWindows={false} />}
      </View>
    </Modal>
  );
}
function Frame({ html, hear }: { html: string; hear: (t: unknown) => void }) {
  const at = useRef<HTMLIFrameElement | null>(null), fn = useRef(hear); fn.current = hear;
  React.useEffect(() => { const on = (e: MessageEvent) => { if (e.source === at.current?.contentWindow) fn.current(e.data); }; window.addEventListener('message', on); return () => window.removeEventListener('message', on); }, []);
  return React.createElement('iframe', { ref: at, srcDoc: html, title: 'Topset', style: { flex: 1, border: 0, width: '100%', height: '100%', background: '#14151A' } });
}
