import { NavigationContext } from '@react-navigation/native';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { cubicBezier, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';
import type { Color } from '../data/exercises';
import { tick } from '../lib/haptic';
import { useApp } from '../store';
import { useTheme } from '../theme';
import { bell, bumper, hundo, type BellMood, type BumperMood, type HundoMood, type Part, type Scene } from './art';
import { KEYS, PLAY, type Play } from './moves';

/** How long they go all out before they settle down. */
const SHOW = 6500;
/** Slow moods never settle. They are already calm. */
const SLOW = ['calm', 'drink', 'sleep', 'breathe', 'stretch'];
/** Only there while something moves. */
const FLASH = ['tk', 'snd'];
const IDLE = { animationName: { '0%': { transform: [{ scaleX: 1 }, { scaleY: 1 }] }, '50%': { transform: [{ scaleX: 1.012 }, { scaleY: 0.976 }] }, '100%': { transform: [{ scaleX: 1 }, { scaleY: 1 }] } }, animationDuration: 1700, animationIterationCount: 'infinite', animationTimingFunction: 'ease-in-out' } as const;
/** False while the screen is covered, so nothing runs where nobody can see it. */
export function useSeen(): boolean {
  const nav = useContext(NavigationContext), [on, setOn] = useState(() => nav?.isFocused() ?? true);
  useEffect(() => { if (!nav) return; setOn(nav.isFocused()); const a = nav.addListener('focus', () => setOn(true)), b = nav.addListener('blur', () => setOn(false)); return () => { a(); b(); }; }, [nav]);
  return on;
}
const curves = new Map<string, ReturnType<typeof cubicBezier>>();
const curve = (e: number[]) => { const k = e.join(); let c = curves.get(k); if (!c) curves.set(k, (c = cubicBezier(e[0], e[1], e[2], e[3]))); return c; };
/** One part's move, ready to play. `time` is how long to keep going, and nothing means forever. */
function playing([name, ms, wait, back, ease]: Play, u: number, time?: number) {
  const f: Record<string, object> = {};
  for (const [at, t, o, e] of KEYS[name]) f[`${at}%`] = { ...(t && { transform: [{ translateX: t[0] * u }, { translateY: t[1] * u }, { rotate: `${t[2]}deg` }, { scaleX: t[3] }, { scaleY: t[4] }] }), ...(o !== null && { opacity: o }), ...(e && { animationTimingFunction: curve(e) }) };
  return { animationName: f, animationDuration: ms, animationDelay: wait, animationDirection: back ? 'alternate' : 'normal', animationTimingFunction: curve(ease), animationIterationCount: time ? Math.max(1, Math.round(time / ms / (back ? 2 : 1)) * (back ? 2 : 1)) : 'infinite' } as object;
}
type Go = { mood: string; u: number; run: boolean; time?: number };
function Parts({ parts, s, go }: { parts: Part[]; s: Scene; go: Go }) {
  return <>{parts.map((p, i) => <One key={i} p={p} s={s} go={go} />)}</>;
}
function One({ p, s, go }: { p: Part; s: Scene; go: Go }) {
  const { mood, u, run, time } = go, play = p.k ? PLAY[mood]?.[p.k] ?? PLAY['*'][p.k] : undefined;
  const move = useMemo(() => (play && run ? playing(play, u, time) : null), [play, run, u, time]);
  const kid = <>{p.d ? <SvgXml xml={`<svg viewBox="${s.box.join(' ')}">${p.d}</svg>`} width="100%" height="100%" style={StyleSheet.absoluteFill} /> : null}{p.kids && <Parts parts={p.kids} s={s} go={go} />}</>;
  const origin: ViewStyle | null = p.at ? { transformOrigin: [(p.at[0] - s.box[0]) * u, (p.at[1] - s.box[1]) * u, 0] } : null;
  if (p.pose) return <View style={[StyleSheet.absoluteFill, origin, { transform: [{ rotate: `${p.pose[0]}deg` }, { scaleX: p.pose[1] }, { scaleY: p.pose[2] }] }]}>{kid}</View>;
  if (!play) return <View style={StyleSheet.absoluteFill}>{kid}</View>;
  return <Animated.View style={[StyleSheet.absoluteFill, origin, FLASH.includes(p.k!.split(' ')[0]) && !run ? { opacity: 0 } : null, move]}>{kid}</Animated.View>;
}
type Pal = { who: 'bumper'; mood: BumperMood; color?: Color } | { who: 'hundo'; mood: HundoMood; color?: undefined } | { who: 'bell'; mood: BellMood; color?: undefined };
/**
 * One mascot, standing on a square of this size. It goes all out when it turns up, then settles, and a tap sets it off again.
 * Nothing is drawn when mascots are turned off, unless `always` is set.
 */
export function Crew({ size, on, always, style, ...p }: Pal & { size: number; /** What it stands on, when that is not the page. */ on?: 'light' | 'dark'; always?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useTheme(), show = useApp((s) => s.pals), still = useReducedMotion(), seen = useSeen(), dark = on ? on === 'dark' : t.dark, k = useSharedValue(0), small = size < 72, mood = `${p.who}-${p.mood}`, slow = SLOW.includes(p.mood);
  const s = useMemo(() => (p.who === 'bumper' ? bumper(p.mood, p.color, dark, on, small) : p.who === 'hundo' ? hundo(p.mood, dark, on, small) : bell(p.mood, dark, on, small)), [p.who, p.mood, p.color, dark, on, small]);
  const loop = always || slow, beat = useMemo(() => Math.max(...Object.values(PLAY[mood] ?? {}).filter((q) => !q[3]).map((q) => q[1]), 500), [mood]), time = loop ? undefined : Math.max(2, Math.round(SHOW / beat)) * beat;
  const [turn, setTurn] = useState(1), [done, setDone] = useState(0), live = seen && !still, busy = live && (loop || done !== turn);
  useEffect(() => { setTurn((n) => n + 1); }, [mood, seen]);
  useEffect(() => { if (!live || !time) return; const id = setTimeout(() => setDone(turn), time); return () => clearTimeout(id); }, [turn, live, time]);
  const u = size / 160, go = useMemo<Go>(() => ({ mood, u, run: busy, time }), [mood, u, busy, time]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: -14 * k.value * u }, { scaleY: 1 + 0.09 * k.value }, { scaleX: 1 - 0.06 * k.value }] }));
  if (!show && !always) return null;
  const poke = () => { tick(); if (still) return; if (done === turn) setTurn(turn + 1); k.value = withSequence(withTiming(-0.9, { duration: 70 }), withTiming(1, { duration: 110 }), withSpring(0, { damping: 6, stiffness: 240 })); };
  const w = s.box[2] * u, h = s.box[3] * u;
  return (
    <Pressable onPress={poke} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden tabIndex={-1} style={[{ width: size, height: size * 1.02 }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object), style]}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: s.box[0] * u, top: (s.box[1] + 8) * u, width: w, height: h, transformOrigin: [w / 2, (150 - s.box[1]) * u, 0] }, st]}>
        <Animated.View style={[{ width: w, height: h, transformOrigin: [w / 2, (150 - s.box[1]) * u, 0] }, live && !busy ? IDLE : null]}><Parts key={`${mood}${p.color}${dark}${on}${small}`} parts={s.parts} s={s} go={go} /></Animated.View>
      </Animated.View>
    </Pressable>
  );
}
