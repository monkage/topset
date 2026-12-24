import { NavigationContext } from '@react-navigation/native';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';
import type { Color } from '../data/exercises';
import { tick } from '../lib/haptic';
import { useApp } from '../store';
import { useTheme } from '../theme';
import { atlas, bell, bumper, type AtlasMood, type BellMood, type BumperMood, type Move, type Part, type Scene } from './art';

/** How long one loop of each movement takes. */
const LOOP: Record<Move, number> = { bob: 2200, hop: 760, jump: 900, sway: 3000, breathe: 3600, sag: 3800, wave: 900, swat: 620, blink: 3700, lift: 1500, flex: 1500, shake: 420, drop: 1500, puff: 1500, float: 2600, flicker: 640, sip: 2600, tilt: 3400, twitch: 1300, lean: 3200, swing: 2400, fall: 2000, pump: 760, jackL: 760, jackR: 760 };
/** Where each one stops when nothing should move. */
const STILL: Partial<Record<Move, number>> = { drop: 0.35, float: 0.3, fall: 0.3, puff: 0.5 };
/** False while the screen is covered, so nothing runs where nobody can see it. */
export function useSeen(): boolean {
  const nav = useContext(NavigationContext), [on, setOn] = useState(() => nav?.isFocused() ?? true);
  useEffect(() => { if (!nav) return; setOn(nav.isFocused()); const a = nav.addListener('focus', () => setOn(true)), b = nav.addListener('blur', () => setOn(false)); return () => { a(); b(); }; }, [nav]);
  return on;
}
function Moving({ move, off = 0, at, u, run, children }: { move: Move; off?: number; at?: [number, number]; u: number; run: boolean; children: React.ReactNode }) {
  const t = useSharedValue(0), rest = STILL[move] ?? 0;
  useEffect(() => { if (!run) { cancelAnimation(t); return; } t.value = 0; t.value = withRepeat(withTiming(1, { duration: LOOP[move], easing: Easing.linear }), -1); return () => cancelAnimation(t); }, [run, move, t]);
  const st = useAnimatedStyle(() => {
    const p = run ? (t.value + off) % 1 : rest, s = Math.sin(p * Math.PI * 2), up = Math.abs(Math.sin(p * Math.PI)), soft = (1 - Math.cos(p * Math.PI * 2)) / 2;
    let x = 0, y = 0, r = 0, sx = 1, sy = 1, o = 1;
    switch (move) {
      case 'bob': y = -3 * soft; sy = 1 - 0.018 * (1 - soft); break;
      case 'hop': y = -15 * up; sy = 1 - 0.07 * Math.max(0, 1 - up * 3.2); sx = 1 + 0.05 * Math.max(0, 1 - up * 3.2); break;
      case 'jump': y = -26 * up; r = 3 * s; sy = 1 - 0.1 * Math.max(0, 1 - up * 3.2); sx = 1 + 0.07 * Math.max(0, 1 - up * 3.2); break;
      case 'sway': r = 3 * s; break; case 'tilt': r = 5 * soft; break; case 'lean': r = -9 + 11 * (1 - soft); break;
      case 'breathe': sy = 1 + 0.035 * soft; sx = 1 + 0.014 * soft; break;
      case 'sag': sy = 0.965 + 0.02 * soft; sx = 1.02 - 0.01 * soft; r = -2; break;
      case 'wave': r = 15 * s; break; case 'swat': r = 9 * s; y = -4 * soft; break; case 'swing': r = 10 * s; break;
      case 'blink': sy = p > 0.94 ? Math.max(0.08, Math.abs(p - 0.97) / 0.03) : 1; break;
      case 'lift': y = 11 * (p < 0.45 ? 0 : p < 0.7 ? (p - 0.45) / 0.25 : p < 0.88 ? 1 - (p - 0.7) / 0.18 : 0); break;
      case 'flex': sx = sy = 1 + 0.1 * (p > 0.5 && p < 0.95 ? Math.sin(((p - 0.5) / 0.45) * Math.PI) : 0); break;
      case 'shake': x = 2.2 * Math.sin(p * Math.PI * 6); y = 1.6 * Math.sin(p * Math.PI * 4); break;
      case 'drop': y = -8 + 34 * p * p; o = p < 0.12 ? p / 0.12 : p > 0.7 ? (1 - p) / 0.3 : 1; break;
      case 'puff': sx = sy = 0.88 + 0.18 * soft; o = 0.35 + 0.65 * soft; break;
      case 'float': y = 8 - 20 * p; x = 3 * s; o = p < 0.2 ? p / 0.2 : p > 0.65 ? (1 - p) / 0.35 : 1; break;
      case 'fall': y = -12 + 60 * p; r = 200 * p; o = p < 0.1 ? p / 0.1 : p > 0.75 ? (1 - p) / 0.25 : 1; break;
      case 'flicker': sy = 0.92 + 0.2 * soft; sx = 1.04 - 0.07 * soft; r = 2.5 * s; break;
      case 'sip': r = -7 * soft; break; case 'twitch': r = 5 * s; break;
      case 'pump': y = -5 * up; sy = 1 - 0.02 * (1 - up); break;
      case 'jackL': r = 14 * s; break; case 'jackR': r = -14 * s; break;
    }
    return { opacity: o, transform: [{ translateX: x * u }, { translateY: y * u }, { rotate: `${r}deg` }, { scaleX: sx }, { scaleY: sy }] };
  }, [run, u, off, move, rest]);
  return <Animated.View style={[StyleSheet.absoluteFill, at ? { transformOrigin: [at[0], at[1], 0] } : null, st]}>{children}</Animated.View>;
}
function Parts({ parts, s, u, run }: { parts: Part[]; s: Scene; u: number; run: boolean }) {
  // Neighbours that never move share one drawing.
  const list = useMemo(() => parts.reduce<Part[]>((l, p) => { const e = l[l.length - 1]; if (!p.move && !p.kids && e && !e.move && !e.kids) l[l.length - 1] = { d: (e.d ?? '') + (p.d ?? '') }; else l.push(p); return l; }, []), [parts]);
  return <>{list.map((p, i) => {
    const kid = <>{p.d ? <SvgXml xml={`<svg viewBox="${s.box.join(' ')}">${p.d}</svg>`} width="100%" height="100%" style={StyleSheet.absoluteFill} /> : null}{p.kids && <Parts parts={p.kids} s={s} u={u} run={run} />}</>;
    return p.move ? <Moving key={i} move={p.move} off={p.off} u={u} run={run} at={p.at && [(p.at[0] - s.box[0]) * u, (p.at[1] - s.box[1]) * u]}>{kid}</Moving> : <View key={i} style={StyleSheet.absoluteFill}>{kid}</View>;
  })}</>;
}
type Pal = { who: 'bumper'; mood: BumperMood; color?: Color } | { who: 'atlas'; mood: AtlasMood; color?: undefined } | { who: 'bell'; mood: BellMood; color?: undefined };
/** One mascot. Give it a tap and it jumps. Nothing is drawn when mascots are turned off, unless `always` is set. */
export function Crew({ size, on, always, style, ...p }: Pal & { size: number; /** What it stands on, when that is not the page. */ on?: 'light' | 'dark'; always?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useTheme(), show = useApp((s) => s.pals), still = useReducedMotion(), seen = useSeen(), dark = on ? on === 'dark' : t.dark, k = useSharedValue(0);
  const s = useMemo(() => (p.who === 'bumper' ? bumper(p.mood, p.color, dark, on) : p.who === 'atlas' ? atlas(p.mood, dark) : bell(p.mood, dark, on)), [p.who, p.mood, p.color, dark, on]);
  const u = size / s.box[2], h = s.box[3] * u;
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: -14 * k.value * u }, { scaleY: 1 + 0.08 * k.value }, { scaleX: 1 - 0.05 * k.value }] }));
  if (!show && !always) return null;
  const poke = () => { tick(); if (!still) k.value = withSequence(withTiming(1, { duration: 120 }), withSpring(0, { damping: 6, stiffness: 220 })); };
  return <Pressable onPress={poke} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden tabIndex={-1} style={[{ width: size, height: h }, style]}><Animated.View style={[{ width: size, height: h, transformOrigin: 'bottom' }, st]}><Parts key={`${p.who}${p.mood}${p.color}${dark}${on}`} parts={s.parts} s={s} u={u} run={seen && !still} /></Animated.View></Pressable>;
}
