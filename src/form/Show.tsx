import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { useSeen } from '../crew/Crew';
import { cheer, thump, tick } from '../lib/haptic';
import { rankName } from '../rank/rank';
import { quiet } from '../sound';
import { ADDS, lookOf } from './Form';
import { PAGE } from './page';
import { SCENE } from './pictures';

export interface Round { k: 'workouts' | 'effort' | 'gain' | 'strength'; a: number; b: number }
export type Scene =
  | { kind: 'climb'; from: number; to: number; first?: boolean }
  | { kind: 'fight'; id: string; won: boolean; theirs?: boolean; me: { name: string; step: number }; foe: { name: string; step: number }; rounds: Round[] };
// Anything typed by a person is escaped, so a name can never become part of the page.
const pageOf = (q: object) => PAGE.replace('<head>', () => `<head><script>window.TOPSET=${JSON.stringify(q).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, '')}</script>`);
const LOCKED: object = { originWhitelist: ['about:*'], onShouldStartLoadWithRequest: (r: { url: string }) => r.url.startsWith('about:'), scrollEnabled: false, overScrollMode: 'never', bounces: false, setBuiltInZoomControls: false, textZoom: 100, allowFileAccess: false, domStorageEnabled: false, setSupportMultipleWindows: false };
/** The big moments: moving up, and fights. One drawn page plays both, with its own sound. */
export function Show({ q, onClose }: { q: Scene; onClose: () => void }) {
  const ins = useSafeAreaInsets(), calm = useReducedMotion(), done = useRef(false);
  const html = useMemo(() => pageOf({ ...q, calm, mute: quiet(), pad: { t: ins.top, b: ins.bottom } }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const close = () => { if (!done.current) { done.current = true; onClose(); } };
  const hear = (text: unknown) => { try { const m = JSON.parse(String(text)) as { t: string; m?: string }; if (m.t === 'close') close(); else if (m.t === 'cheer') cheer(); else if (m.t === 'thump') thump(); else if (m.t === 'tick') tick(); else if (m.t === 'error') console.warn('show', m.m); } catch { /* Not one of ours. */ } };
  return (
    <Modal visible transparent={false} animationType="fade" onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
      <View style={{ flex: 1, backgroundColor: '#14151A' }} accessibilityViewIsModal>
        {Platform.OS === 'web' ? <Frame html={html} hear={hear} /> : <WebView source={{ html }} {...LOCKED} onMessage={(e) => hear(e.nativeEvent.data)} onRenderProcessGone={close} onError={close} style={{ flex: 1, backgroundColor: '#14151A' }} containerStyle={StyleSheet.absoluteFill} mediaPlaybackRequiresUserAction={false} />}
      </View>
    </Modal>
  );
}
/** A rank's whole scene, alive, for the top of a page. Shows a still picture until it is ready, or for good when motion is off. Tap him and he makes his entrance again. */
export function Stage({ step, w, h, still }: { step: number; w: number; h: number; still?: boolean }) {
  const calm = useReducedMotion(), seen = useSeen(), run = seen && !calm && !still, [up, setUp] = useState(false), [broke, setBroke] = useState(false), view = useRef<WebView<object>>(null), frame = useRef<HTMLIFrameElement | null>(null), k = Math.min(w / 380, h / 420), sky = lookOf(step).sky;
  const html = useMemo(() => pageOf({ kind: 'live', step, mute: true }), [step]);
  useEffect(() => { setUp(false); }, [step, run]);
  const hear = (text: unknown) => { try { if ((JSON.parse(String(text)) as { t: string }).t === 'up') setUp(true); } catch { /* Not one of ours. */ } };
  const again = () => { if (!up) return; tick(); view.current?.injectJavaScript('again();true'); frame.current?.contentWindow?.postMessage('again', '*'); };
  return (
    <Pressable onPress={again} accessible accessibilityRole="image" accessibilityLabel={`${rankName(step)}: ${ADDS[step]}`} style={{ width: w, height: h, backgroundColor: sky, overflow: 'hidden' }}>
      <Image source={SCENE[step]} style={{ position: 'absolute', bottom: 0, left: (w - 480 * k) / 2, width: 480 * k, height: 420 * k }} fadeDuration={0} />
      {run && !broke && <View key={step} pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: up ? 1 : 0.01 }]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden aria-hidden>
        {Platform.OS === 'web' ? <Frame html={html} hear={hear} at={frame} bg={sky} /> : <WebView ref={view} source={{ html }} {...LOCKED} onMessage={(e) => hear(e.nativeEvent.data)} onRenderProcessGone={() => setBroke(true)} onError={() => setBroke(true)} style={{ flex: 1, backgroundColor: sky }} containerStyle={StyleSheet.absoluteFill} mediaPlaybackRequiresUserAction showsVerticalScrollIndicator={false} />}
      </View>}
    </Pressable>
  );
}
/** Draws a story picture and hands it back as a JPEG. Everything happens on the phone. */
export function Paper({ q, w, onShot, onBad }: { q: Record<string, unknown>; w: number; onShot: (jpg: string) => void; onBad: (photo: boolean) => void }) {
  const [up, setUp] = useState(false), view = useRef<WebView<object>>(null), frame = useRef<HTMLIFrameElement | null>(null), html = useMemo(() => pageOf({ kind: 'card', mute: true }), []), n = useRef(0);
  useEffect(() => { if (!up) return; n.current++; const text = JSON.stringify({ ...q, n: n.current }); view.current?.injectJavaScript(`card(${text.replace(/\u2028|\u2029/g, ' ')});true`); frame.current?.contentWindow?.postMessage(`{"card":${text}}`, '*'); }, [up, q]);
  const hear = (text: unknown) => { try { const m = JSON.parse(String(text)) as { t: string; n?: number; jpg?: string; m?: string }; if (m.t === 'up') setUp(true); else if (m.t === 'shot' && m.n === n.current && m.jpg) onShot(m.jpg); else if (m.t === 'badphoto') onBad(true); else if (m.t === 'noshot' || m.t === 'error') { console.warn('story picture', m.m); onBad(false); } } catch { /* Not one of ours. */ } };
  return <View pointerEvents="none" style={{ width: w, height: (w * 16) / 9, borderRadius: 18, overflow: 'hidden', backgroundColor: '#3A3D43' }}>
    {Platform.OS === 'web' ? <Frame html={html} hear={hear} at={frame} bg="transparent" /> : <WebView ref={view} source={{ html }} {...LOCKED} onMessage={(e) => hear(e.nativeEvent.data)} onRenderProcessGone={() => onBad(false)} onError={() => onBad(false)} style={{ flex: 1, backgroundColor: 'transparent' }} containerStyle={StyleSheet.absoluteFill} mediaPlaybackRequiresUserAction showsVerticalScrollIndicator={false} />}
  </View>;
}
function Frame({ html, hear, at: given, bg = '#14151A' }: { html: string; hear: (t: unknown) => void; at?: React.MutableRefObject<HTMLIFrameElement | null>; bg?: string }) {
  const own = useRef<HTMLIFrameElement | null>(null), at = given ?? own, fn = useRef(hear); fn.current = hear;
  useEffect(() => { const on = (e: MessageEvent) => { if (e.source === at.current?.contentWindow) fn.current(e.data); }; window.addEventListener('message', on); return () => window.removeEventListener('message', on); }, [at]);
  return React.createElement('iframe', { ref: at, srcDoc: html, title: 'Topset', style: { flex: 1, border: 0, width: '100%', height: '100%', background: bg }, tabIndex: -1 });
}
