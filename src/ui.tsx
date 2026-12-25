import { LU, lift } from './units';
import React, { useEffect, useMemo, useState } from 'react';
import { Image, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextProps, type ViewStyle, TextInput, type ViewProps } from 'react-native';
import Body, { type ExtendedBodyPart, type Slug } from 'react-native-body-highlighter';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, type SharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import { ART } from './data/images';
import { BY_ID, MUSCLE_LABEL, type Muscle } from './data/exercises';
import { figureOf } from './data/moves';
import { MoveFigure } from './Figure';
import { tick } from './lib/haptic';
import { F, PLATE, useTheme } from './theme';

type TP = TextProps & { size?: number; w?: 'r' | 's' | 'b' | 'x'; c?: string; center?: boolean };
export function T({ size = 16, w = 'r', c, center, style, ...p }: TP) {
  const t = useTheme();
  return <Text {...p} maxFontSizeMultiplier={1.35} style={[{ fontFamily: F[w], fontSize: size, lineHeight: Math.round(size * (w === 'x' ? 0.98 : size > 20 ? 1.15 : 1.36)), color: c ?? t.ink, textAlign: center ? 'center' : undefined, fontVariant: ['tabular-nums'] }, style]} />;
}

const ICON = {
  friends: 'M9 11.5a3.75 3.75 0 1 0 0-7.5 3.75 3.75 0 0 0 0 7.5M2.5 20c.3-3.6 3-5.8 6.5-5.8s6.2 2.2 6.5 5.8M16 4.4a3.75 3.75 0 0 1 0 6.9M18.3 14.8c1.9 .8 3 2.6 3.2 5.2',
  heart: 'M12 20C5 15 3 11.5 3 8.5A4.5 4.5 0 0112 7a4.5 4.5 0 019 1.5C21 11.5 19 15 12 20z', moon: 'M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z', bell: 'M6 17V11a6 6 0 0112 0v6l1.5 2h-15zM10 21h4',
  home: 'M4 11.5L12 4l8 7.5M6.5 9.5V20h11V9.5',
  scan: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 8v8M11 8v8M14 8v8M16.5 8v8', grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', bulb: 'M9 18h6M10 21h4M12 3a6 6 0 00-4 10.5c1 1 1 2 1 4.5h6c0-2.5 0-3.5 1-4.5A6 6 0 0012 3z',
  food: 'M7 3v7a3 3 0 006 0V3M10 13v8M10 3v6M18 21v-7M18 14c-2 0-2-11 0-11z', steps: 'M8 4c2 0 3 2 3 5s-1 4-3 4-3-1-3-4 1-5 3-5zM6 16h4v2a2 2 0 01-4 0zM16 8c2 0 3 2 3 5s-1 4-3 4-3-1-3-4 1-5 3-5zM14 20h4', drop: 'M12 3s6 7 6 11a6 6 0 01-12 0c0-4 6-11 6-11z',
  link: 'M10 14a4 4 0 006 .4l3-3a4 4 0 00-5.7-5.7l-1.2 1.2M14 10a4 4 0 00-6-.4l-3 3a4 4 0 005.7 5.7l1.2-1.2',
  camera: 'M4 7h4l1.5-2h5L16 7h4v12H4zM12 9.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z', note: 'M9 18V5l11-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0zM20 16a3 3 0 11-6 0 3 3 0 016 0z',
  clock: 'M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v4.5l3 2', pencil: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', repeat: 'M5 11a7 7 0 0112-4l2 2M19 4v5h-5M19 13a7 7 0 01-12 4l-2-2M5 20v-5h5',
  close: 'M6 6l12 12M18 6L6 18', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6',
  same: 'M6 9h12M6 15h12', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', check: 'M5 13l4.5 4.5L19 7', swap: 'M4 8h14l-4-4M20 16H6l4 4',
  play: 'M8 5l11 7-11 7z', pause: 'M8 5v14M16 5v14', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M13 4v6M7 14v6', film: 'M4 5h16v14H4zM8 5v14M16 5v14M4 12h4M16 12h4',
  today: 'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', chart: 'M5 20V11M12 20V4M19 20v-6', trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l4.5 4.5', out: 'M10 5H5v14h14v-5M14 4h6v6M20 4l-9 9', star: 'M12 4l2.4 5.2 5.6.7-4.1 3.9 1.1 5.6L12 16.6 7 19.4l1.1-5.6L4 9.9l5.6-.7z',
};
export type IconName = keyof typeof ICON;
export function Icon({ name, size = 22, c, w = 2.4 }: { name: IconName; size?: number; c?: string; w?: number }) {
  const t = useTheme();
  return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={ICON[name]} stroke={c ?? t.ink} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>;
}

type TapProps = { onPress?: () => void; label?: string; style?: StyleProp<ViewStyle>; children?: React.ReactNode; disabled?: boolean; keep?: boolean; on?: boolean; role?: 'button' | 'radio' | 'checkbox' | 'switch' | 'tab' };
export function Tap({ onPress, label, style, children, disabled, keep, on, role = 'button' }: TapProps) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole={role} accessibilityLabel={label}
      aria-checked={role === 'button' || role === 'tab' ? undefined : !!on} aria-selected={role === 'tab' ? !!on : undefined}
      style={({ pressed }) => [{ minHeight: 44, justifyContent: 'center' }, style, pressed && { opacity: 0.8, transform: [{ scale: 0.97 }] }, disabled && !keep && { opacity: 0.35 }]}>
      {children}
    </Pressable>
  );
}
export function Btn({ title, onPress, bg, c, icon, style, h = 58, disabled }: { title: string; onPress: () => void; bg?: string; c?: string; icon?: IconName; style?: StyleProp<ViewStyle>; h?: number; disabled?: boolean }) {
  const t = useTheme();
  const ink = c ?? (bg ? '#FFFFFF' : t.ink);
  return (
    <Tap onPress={onPress} disabled={disabled} style={[{ height: h, borderRadius: 14, backgroundColor: bg ?? t.panel, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 18 }, style]}>
      {icon && <Icon name={icon} c={ink} size={20} />}
      <T w="b" size={h > 50 ? 19 : 16} c={ink}>{title}</T>
    </Tap>
  );
}
export function Choice<V extends string | number>({ options, value, onChange, ink, bg, fill, fillInk, style }: { options: { v: V; t: string }[]; value: V; onChange: (v: V) => void; ink?: string; bg?: string; fill?: string; fillInk?: string; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <View accessibilityRole="radiogroup" style={[{ flexDirection: 'row', backgroundColor: bg ?? t.panel, borderRadius: 12, padding: 3 }, style]}>
      {options.map((o) => {
        const on = o.v === value;
        return (
          <Tap key={String(o.v)} role="radio" on={on} onPress={() => { tick(); onChange(o.v); }} style={{ flex: 1, minHeight: 42, borderRadius: 9, alignItems: 'center', paddingHorizontal: 6, backgroundColor: on ? fill ?? t.ink : 'transparent' }}>
            <T w="s" size={15} center c={on ? fillInk ?? t.bg : ink ?? t.ink}>{o.t}</T>
          </Tap>
        );
      })}
    </View>
  );
}

/** Small picture of the exercise, for lists. */
export function Thumb({ id, size = 64, bg, c }: { id: string; size?: number; bg?: string; c?: string }) {
  const t = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: 12, backgroundColor: bg ?? t.panel, alignItems: 'center', justifyContent: 'center' }}>
      {ART[id]
        ? <Image source={ART[id][1]} tintColor={c ?? t.ink} resizeMode="contain" style={{ width: size * 0.88, height: size * 0.88 }} />
        : figureOf(id) ? <MoveFigure id={figureOf(id)!} size={size * 0.9} ink={c ?? t.ink} bg={bg ?? t.panel} soft={t.line} play={false} />
        : <MuscleFigure id={id} height={size * 0.92} hi={c ?? (t.dark ? '#7FA0FF' : PLATE.blue)} lo={t.dark ? '#5D73B5' : '#9DB5FF'} base={t.dark ? '#5A5E66' : '#C2C6CE'} />}
    </View>
  );
}

const BACK: Muscle[] = ['upper-back', 'trapezius', 'triceps', 'hamstring', 'gluteal', 'calves', 'lower-back'];
/** Stands in for a drawing on exercises you made yourself: the muscles you picked, from the side that shows them. */
function MuscleFigure({ id, height, hi, lo, base }: { id: string; height: number; hi: string; lo: string; base: string }) {
  const x = BY_ID[id];
  const fills = useMemo(() => fillFor(x?.main ?? [], x?.also ?? [], hi, lo), [x, hi, lo]);
  return <BodyMap side={x && x.main.filter((m) => BACK.includes(m)).length * 2 > x.main.length ? 'back' : 'front'} height={height} fills={fills} base={base} />;
}

/** Quick on the way up, slow on the way down, with a faint trace of where the lift is headed. */
export function Demo({ id, size, c, play, base, bg }: { id: string; size: number; c: string; play: boolean; base: string; bg: string }) {
  const still = useReducedMotion();
  const k = useSharedValue(0);
  const art = ART[id];
  useEffect(() => {
    if (play && !still && art) {
      k.value = 0;
      k.value = withRepeat(withSequence(withDelay(650, withTiming(1, { duration: 480, easing: Easing.out(Easing.cubic) })), withDelay(650, withTiming(0, { duration: 1050, easing: Easing.inOut(Easing.sin) }))), -1);
    } else k.value = withTiming(0, { duration: 150 });
  }, [play, still, art, k]);
  // The two drawings swap around the midpoint while each one leans toward the other, so the eye reads one movement.
  const a = useAnimatedStyle(() => ({ opacity: 0.14 + 0.86 * Math.min(1, Math.max(0, 1.35 - k.value * 1.7)), transform: [{ scale: 1 + k.value * 0.012 }] }));
  const b = useAnimatedStyle(() => ({ opacity: 0.14 + 0.86 * Math.min(1, Math.max(0, k.value * 1.7 - 0.35)), transform: [{ scale: 0.988 + k.value * 0.012 }] }));
  if (!art && figureOf(id)) return <MoveFigure id={figureOf(id)!} size={size} ink={c} bg={bg} soft={base} play={play} />;
  if (!art) return <MuscleFigure id={id} height={size} hi={c} lo={`${c}99`} base={base} />;
  if (still) return (
    <View style={{ flexDirection: 'row' }}>{art.map((s, i) => <Image key={i} source={s} tintColor={c} resizeMode="contain" style={{ width: size * 0.72, height: size }} />)}</View>
  );
  const st = { position: 'absolute' as const, width: size, height: size };
  return (
    <View style={{ width: size, height: size }}>
      <Animated.View style={[st, a]}><Image source={art[0]} tintColor={c} resizeMode="contain" style={{ width: size, height: size }} /></Animated.View>
      <Animated.View style={[st, b]}><Image source={art[1]} tintColor={c} resizeMode="contain" style={{ width: size, height: size }} /></Animated.View>
    </View>
  );
}

/** Moves into place when it appears. It never hides anything: if the phone skips the animation, the content is still there. */
export function Pop({ by = 'size', wait = 0, style, children, ...p }: ViewProps & { by?: 'size' | 'up' | 'left' | 'right'; wait?: number }) {
  const still = useReducedMotion(), k = useSharedValue(still ? 1 : 0);
  useEffect(() => { if (!still) k.value = withDelay(wait, by === 'size' ? withSpring(1, { damping: 13, stiffness: 210 }) : withTiming(1, { duration: 320, easing: Easing.out(Easing.cubic) })); }, [k, still, wait, by]);
  const st = useAnimatedStyle(() => { const q = 1 - k.value; return { transform: by === 'size' ? [{ scale: 1 - 0.18 * q }] : by === 'up' ? [{ translateY: 16 * q }] : [{ translateX: (by === 'left' ? -1 : 1) * 44 * q }] }; });
  return <Animated.View {...p} style={[style, st]}>{children}</Animated.View>;
}

/** A bar that glides to its new length. */
export function Bar({ value, h, color, bg, radius }: { value: number; h: number; color: string; bg: string; radius?: number }) {
  const v = useSharedValue(0);
  useEffect(() => { v.value = withTiming(Math.max(0, Math.min(1, value)), { duration: 420, easing: Easing.out(Easing.cubic) }); }, [value, v]);
  const st = useAnimatedStyle(() => ({ width: `${v.value * 100}%` }));
  return <View style={{ height: h, borderRadius: radius ?? h / 2, backgroundColor: bg, overflow: 'hidden' }}><Animated.View style={[{ height: h, borderRadius: radius ?? h / 2, backgroundColor: color }, st]} /></View>;
}

const BITS = Array.from({ length: 16 }, (_, i) => ({ a: (i / 16) * Math.PI * 2 + (i % 3) * 0.2, d: 60 + (i % 4) * 26, c: [PLATE.blue, PLATE.yellow, PLATE.green, PLATE.red][i % 4], r: (i * 47) % 180 }));
function Bit({ q, k }: { q: (typeof BITS)[number]; k: SharedValue<number> }) {
  const st = useAnimatedStyle(() => ({ opacity: k.value === 0 ? 0 : 1 - k.value * k.value, transform: [{ translateX: Math.cos(q.a) * q.d * k.value }, { translateY: Math.sin(q.a) * q.d * k.value + 46 * k.value * k.value }, { rotate: `${q.r + k.value * 220}deg` }] }));
  return <Animated.View style={[{ position: 'absolute', width: 7, height: 16, borderRadius: 2, backgroundColor: q.c }, st]} />;
}
/** Little plates flying out, for a personal best. Runs each time `fire` goes up. */
export function Burst({ fire }: { fire: number }) {
  const k = useSharedValue(0); const still = useReducedMotion();
  useEffect(() => { if (fire && !still) { k.value = 0.001; k.value = withTiming(1, { duration: 950, easing: Easing.out(Easing.quad) }, () => { k.value = 0; }); } }, [fire, still, k]);
  return <View pointerEvents="none" style={{ position: 'absolute', left: '50%', top: '50%', zIndex: 5 }}>{BITS.map((q, i) => <Bit key={i} q={q} k={k} />)}</View>;
}

/** Opens a web address outside the app. */
export function LinkTap({ url, label, style, children }: { url: string; label: string; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  // Browsers only let a real link out of the preview, so the web build renders one.
  if (Platform.OS === 'web') return React.createElement(View as unknown as React.ComponentType<Record<string, unknown>>, { href: url, hrefAttrs: { target: '_blank', rel: 'noopener noreferrer' }, 'aria-label': label, style: [{ minHeight: 44, justifyContent: 'center' }, style] }, children);
  return <Tap role="button" label={label} onPress={() => { Linking.openURL(url).catch(() => {}); }} style={style}>{children}</Tap>;
}
const SITES: [RegExp, string, IconName, string][] = [
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube', 'play', '#DB2A24'], [/(^|\.)instagram\.com$/, 'Instagram', 'camera', '#C2307E'],
  [/(^|\.)tiktok\.com$/, 'TikTok', 'note', '#26282D'],
];
/** Tidies a pasted address. Returns null when it is not a web link. */
export function cleanUrl(raw: string): string | null {
  const m = /https?:\/\/\S+/i.exec(raw)?.[0] ?? raw.trim();
  const url = /^https?:\/\//i.test(m) ? m : `https://${m}`;
  return /^https?:\/\/([\w-]+\.)+[a-z]{2,}(:\d+)?([/?#]\S*)?$/i.test(url) ? url : null;
}
export function siteOf(url: string): { name: string; icon: IconName; color: string } {
  const host = (/^https?:\/\/([^/?#:]+)/i.exec(url)?.[1] ?? '').toLowerCase();
  const hit = SITES.find(([re]) => re.test(host));
  return hit ? { name: hit[1], icon: hit[2], color: hit[3] } : { name: host.replace(/^www\./, ''), icon: 'link', color: PLATE.blue };
}
export function LinkTile({ url, size = 60, name = true }: { url: string; size?: number; name?: boolean }) {
  const s = siteOf(url);
  return (
    <LinkTap url={url} label={`Open the ${s.name} video`} style={{ alignItems: 'center', gap: 5, width: name ? Math.max(size, 76) : size }}>
      <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: s.color, alignItems: 'center', justifyContent: 'center' }}><Icon name={s.icon} c="#FFFFFF" size={size * 0.5} /></View>
      {name && <T size={14} center numberOfLines={1}>{s.name}</T>}
    </LinkTap>
  );
}

// The package ships its own greys for these, so every part gets an explicit colour.
const PARTS: Slug[] = ['head', 'hair', 'neck', 'hands', 'feet', 'knees', 'ankles', 'tibialis', ...(Object.keys(MUSCLE_LABEL) as Slug[])];
type MapProps = { side: 'front' | 'back'; height: number; fills: Partial<Record<Muscle, string>>; base: string; onPress?: (m: Muscle) => void };
/** Only redraws when a colour changes: the drawing has over a hundred shapes. */
export function BodyMap({ onPress, ...p }: MapProps) {
  const live = React.useRef(onPress); live.current = onPress;
  const tap = React.useCallback((m: Muscle) => live.current?.(m), []);
  return <MapArt {...p} onPress={onPress ? tap : undefined} />;
}
const MapArt = React.memo(function MapArt({ side, height, fills, base, onPress }: MapProps) {
  const data = PARTS.map((slug) => { const color = fills[slug as Muscle] ?? base; return { slug, color, styles: { fill: color } }; }) as ExtendedBodyPart[];
  return (
    <Body side={side} scale={height / 400} data={data} border="none" defaultFill={base}
      onBodyPartPress={onPress ? (p) => { if (p.slug && p.slug in MUSCLE_LABEL) onPress(p.slug as Muscle); } : undefined} />
  );
}, (a, b) => a.side === b.side && a.height === b.height && a.base === b.base && a.onPress === b.onPress && PARTS.every((k) => a.fills[k as Muscle] === b.fills[k as Muscle]));
export const fillFor = (main: Muscle[], also: Muscle[], hi: string, lo: string): Partial<Record<Muscle, string>> => ({
  ...Object.fromEntries(also.map((m) => [m, lo])), ...Object.fromEntries(main.map((m) => [m, hi])),
});

const PC: Record<number, [string, number]> = { 45: [PLATE.blue, 1], 35: [PLATE.yellow, 0.86], 25: [PLATE.green, 0.72], 10: [PLATE.steel, 0.54], 5: [PLATE.red, 0.44], 2.5: [PLATE.steel, 0.34], 1.25: [PLATE.steel, 0.26] };
/** Kilo plates have their own colours, the same in every competition. */
const KC: Record<number, [string, number]> = { 25: [PLATE.red, 1], 20: [PLATE.blue, 1], 15: [PLATE.yellow, 0.88], 10: [PLATE.green, 0.72], 5: ['#E4E7EC', 0.5], 2.5: [PLATE.red, 0.38], 1.25: [PLATE.steel, 0.28] };
export const plateLook = (p: number): [string, number] => (LU() === 'kg' ? KC[p] : PC[p]);
/** One end of the bar with the plates to load on it. */
export function Plates({ side, h = 54 }: { side: number[]; h?: number }) {
  const t = useTheme();
  const w = 30 + side.length * 13 + 24;
  return (
    <Svg width={w} height={h} accessibilityLabel={`${side.join(', ')} per side`}>
      <Rect x={0} y={h / 2 - 3} width={w} height={6} rx={2} fill={PLATE.steel} /><Rect x={22} y={h / 2 - 9} width={5} height={18} rx={2} fill={t.sub} />
      {side.map((p, i) => { const [c, k] = plateLook(p); return <Rect key={i} x={29 + i * 13} y={(h - h * k) / 2} width={11} height={h * k} rx={3} fill={c} />; })}
    </Svg>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const t = useTheme(); const i = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.5)' }]} />
        <View style={{ backgroundColor: t.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, ...(t.dark ? { backgroundColor: '#121316', borderTopWidth: 1, borderColor: t.line } : {}), maxHeight: '86%', paddingBottom: i.bottom, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 8, paddingTop: 10 }}>
            <T w="b" size={21} style={{ flex: 1 }}>{title}</T>
            <Tap label="Close" onPress={onClose} style={{ width: 48, height: 48, alignItems: 'center' }}><Icon name="close" /></Tap>
          </View>
          <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 6 }}>{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/** A number with minus and plus. Holding a button keeps it moving. `type` lets you tap the number and type it; `signs` prints the jump on the buttons. */
export function Stepper({ label, value, unit, step, min = 0, max = 2000, onChange, big = 68, type, signs }: { label: string; value: number; unit?: string; step: number; min?: number; max?: number; onChange: (n: number) => void; big?: number; type?: boolean; signs?: boolean }) {
  const t = useTheme();
  const [txt, setTxt] = useState<string | null>(null);
  const live = React.useRef(value); live.current = value;
  const pop = useSharedValue(1), was = React.useRef(value);
  useEffect(() => { if (was.current !== value) { was.current = value; if (txt === null) pop.value = withSequence(withTiming(1.09, { duration: 60 }), withSpring(1, { damping: 14, stiffness: 320 })); else if (parseFloat(txt) !== value) setTxt(null); } }, [value, pop, txt]);
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const run = React.useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const fit = (n: number) => Math.max(min, Math.min(max, Math.round(n * 100) / 100));
  const move = (d: number) => { const n = fit(live.current + d); if (n !== live.current) { live.current = n; tick(); onChange(n); } };
  const stop = () => { clearInterval(run.current); run.current = undefined; };
  useEffect(() => stop, []);
  const button = (d: number, name: 'minus' | 'plus') => (
    <Pressable accessibilityRole="button" accessibilityLabel={`${name === 'plus' ? 'More' : 'Less'} ${label.toLowerCase()}`} onPress={() => move(d)} onLongPress={() => { stop(); run.current = setInterval(() => move(d), 110); }} onPressOut={stop}
      style={({ pressed }) => ({ flex: 1, height: 52, borderRadius: 12, backgroundColor: pressed ? t.line : t.panel, alignItems: 'center', justifyContent: 'center' })}>{signs ? <T w="b" size={18}>{d < 0 ? '−' : '+'}{Math.abs(d)}</T> : <Icon name={name} size={24} />}</Pressable>
  );
  const shown = txt ?? String(value);
  return (
    <View style={{ flex: 1, gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 5 }} accessible={!type} accessibilityLabel={`${label}: ${value} ${unit ?? ''}`}>
        <Animated.View style={popStyle}>{type
          ? <TextInput accessibilityLabel={`${label}. Tap to type it`} value={shown} keyboardType="decimal-pad" selectTextOnFocus maxLength={6} maxFontSizeMultiplier={1.2} onFocus={() => setTxt(String(value))} onBlur={() => setTxt(null)}
              onChangeText={(v) => { const c = v.replace(',', '.').replace(/[^0-9.]/g, ''); setTxt(c); const n = parseFloat(c); if (!Number.isNaN(n)) onChange(fit(n)); }}
              style={[{ fontFamily: F.x, fontSize: big, height: Math.round(big * 1.04), width: Math.max(2, shown.length) * big * 0.4 + 14, color: t.ink, textAlign: 'center', padding: 0, borderBottomWidth: 2.5, borderColor: txt === null ? t.line : t.ink }, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null]} />
          : <T w="x" size={big} style={{ letterSpacing: -0.5 }}>{value}</T>}</Animated.View><T w="s" size={17} c={t.sub}>{unit}</T>
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>{button(-step, 'minus')}{button(step, 'plus')}</View>
    </View>
  );
}

export function useNow(on: boolean, ms = 500) {
  const [n, setN] = useState(Date.now());
  useEffect(() => { if (!on) return; setN(Date.now()); const i = setInterval(() => setN(Date.now()), ms); return () => clearInterval(i); }, [on, ms]);
  return n;
}
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const shortDate = (t: number) => new Date(t).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });
export const amount = (kind: 'weight' | 'reps' | 'time', w: number, r: number) => (kind === 'weight' ? `${lift(w)}\u00a0${LU()}\u00a0×\u00a0${r}` : kind === 'time' ? `${r}\u00a0sec` : `${r}\u00a0reps`);
