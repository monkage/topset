import { useNavigation } from '@react-navigation/native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Crew } from '../crew/Crew';
import { BY_ID } from '../data/exercises';
import { perHand, stepOf as jumpOf } from '../engine';
import { cheer, thump } from '../lib/haptic';
import type { Nav } from '../nav';
import { LOOKS } from '../rank/art';
import { Beams, Chip, RankBadge } from '../rank/Badge';
import { AREAS, MARK, ROMAN, TIERS, levelOf, rankName, rankOf, tierOf, waysUp, type LiftRank, type Rank, type RankUp, type Who } from '../rank/rank';
import { useApp } from '../store';
import { useTheme } from '../theme';
import { Bar, Btn, Icon, Pop, Sheet, T, Tap, Thumb } from '../ui';
import { ActiveBar, H, TopBar, useTop } from './shared';

/** The dark stage the badges stand on, tinted by tier. */
export const STAGE = ['#1D2026', '#2A180E', '#18202E', '#2B1E06', '#0A2729', '#0B1240', '#210A33', '#32080E'];
export const RING = LOOKS.map((q) => q.glow);
export function useWho(): Who { const me = useApp((s) => s.me), about = useApp((s) => s.about), body = useApp((s) => s.body); return useMemo(() => ({ sex: me?.sex ?? about?.sex ?? null, body }), [me, about, body]); }
let last: { s: unknown; body: unknown; sex: Who['sex']; k: Rank } | null = null;
/** Worked out once and shared by every screen that shows it. */
export function useRank(): Rank { const s = useApp((q) => q.sessions), who = useWho(); if (!last || last.s !== s || last.body !== who.body || last.sex !== who.sex) last = { s, body: who.body, sex: who.sex, k: rankOf(s, who) }; return last.k; }
const setText = (ex: string, w: number, r: number) => (w > 0 ? `${w} lb${BY_ID[ex] && perHand(BY_ID[ex]) ? ' each' : ''} for ${r}` : `${r} reps`);
const needText = (k: Rank) => { const a = k.need.areas, n = k.need.workouts, what = a.length === 3 ? 'a press, a pull and a leg lift' : a.map((q) => (q === 'legs' ? 'a leg lift' : q === 'push' ? 'a press' : 'a pull')).join(' and '); return a.length ? `${n > 1 ? `Log ${n} workouts` : 'Log a workout'} with ${what} to get your first rank.` : `${n} more ${n === 1 ? 'workout' : 'workouts'} and you get your first rank.`; };

function useNext(k: Rank) { const who = useWho(), s = useApp((q) => q.settings), place = useApp((q) => q.place); return useMemo(() => waysUp(k, who, (ex) => jumpOf(BY_ID[ex], s, place)), [k, who, s, place]); }
function nextLine(k: Rank): string { return k.step === null ? needText(k) : k.proving ? `You hit the mark for ${TIERS[tierOf(k.step) + 1]}. Do it once more in another workout and it is yours.` : k.step === 39 ? 'The top. There is nothing above this.' : `${Math.round(k.share * 100)}% of the way to ${rankName(k.step + 1)}`; }

/** Your rank on one line, for other screens. */
export function RankRow() {
  const nav = useNavigation<Nav>(), k = useRank(), tier = k.step === null ? 0 : tierOf(k.step);
  return (
    <Tap label={k.step === null ? `No rank yet. ${needText(k)}` : `${rankName(k.step)}. ${nextLine(k)}`} onPress={() => nav.navigate('Ranks')} style={{ backgroundColor: STAGE[tier], borderRadius: 24, paddingVertical: 12, paddingLeft: 10, paddingRight: 18, flexDirection: 'row', alignItems: 'center', gap: 10, justifyContent: 'flex-start' }}>
      {k.step === null ? <Chip step={0} size={96} dim /> : <RankBadge step={k.step} size={104} light />}
      <View style={{ flex: 1 }}>
        <T w="x" size={38} c="#FFFFFF">{k.step === null ? 'No rank yet' : rankName(k.step)}</T>
        <View style={{ marginVertical: 7 }}><Bar value={k.share} h={10} color={RING[tier]} bg="rgba(255,255,255,0.16)" /></View>
        <T size={15} c="#FFFFFF">{k.proving ? 'One more like that to move up' : nextLine(k)}</T>
      </View>
    </Tap>
  );
}
/** A lift's own rank, for its page and for records. */
export function LiftChip({ ex, size = 44 }: { ex: string; size?: number }) { const l = useRank().lifts.find((q) => q.ex === ex); return l ? <Chip step={l.step} size={size} /> : null; }
export function LiftLine({ ex }: { ex: string }) {
  const nav = useNavigation<Nav>(), l = useRank().lifts.find((q) => q.ex === ex); if (!l) return null;
  return <Tap label={`${rankName(l.step)} on this lift`} onPress={() => nav.navigate('Ranks')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: STAGE[tierOf(l.step)], borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8, justifyContent: 'flex-start', marginTop: 14 }}><Chip step={l.step} size={74} /><View style={{ flex: 1 }}><T w="x" size={30} c="#FFFFFF">{rankName(l.step)}</T><T size={15} c="#FFFFFF">From {setText(ex, l.w, l.r)}. This lift has its own rank.</T></View><Icon name="next" c="#FFFFFF" /></Tap>;
}

const LADDER = TIERS.map((_, i) => 7 - i);
export function Ranks() {
  const nav = useNavigation<Nav>(), t = useTheme(), ins = useSafeAreaInsets(), k = useRank(), who = useWho(), top = useTop(), ways = useNext(k), win = useWindowDimensions(), [look, setLook] = useState<number | null>(null), [play, setPlay] = useState<RankUp | null>(null), [all, setAll] = useState(false);
  const tier = k.step === null ? 0 : tierOf(k.step), bg = STAGE[tier], size = Math.min(320, win.width * 0.82, win.height * 0.42), noBody = !who.sex || !who.body.length;
  const lifts = all ? k.lifts : k.lifts.slice(0, 6), first = k.ups[0];
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <TopBar bg={bg} c="#FFFFFF" title={top.down ? (k.step === null ? 'Rank' : rankName(k.step)) : undefined} />
      <ScrollView {...top.scroll} contentContainerStyle={{ paddingBottom: ins.bottom + 40 }}>
        <View style={{ backgroundColor: bg, paddingBottom: 26 }}><View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          <View style={{ alignItems: 'center', marginTop: -14 }}>{k.step === null ? <View style={{ opacity: 0.4 }}><RankBadge step={0} size={size} still /></View> : <RankBadge step={k.step} size={size} />}</View>
          <T w="x" size={76} c="#FFFFFF" center accessibilityRole="header" style={{ marginTop: -8, letterSpacing: -1 }}>{k.step === null ? 'No rank yet' : rankName(k.step)}</T>
          <View style={{ marginTop: 12 }}><Bar value={k.share} h={16} color={RING[tier]} bg="rgba(255,255,255,0.16)" /></View>
          <T w="b" size={17} c="#FFFFFF" center style={{ marginTop: 10 }}>{nextLine(k)}</T>
          {ways.length > 0 && <View style={{ backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 20, padding: 16, marginTop: 18 }}>
            <T w="b" size={18} c="#FFFFFF">{levelOf(k.step!) === 5 ? `Any one of these, in two workouts, gets you ${rankName(k.step! + 1)}` : `Any one of these gets you ${rankName(k.step! + 1)}`}</T>
            {ways.map((w) => <Tap key={w.ex} label={`${BY_ID[w.ex].name}, ${setText(w.ex, w.w, w.r)}`} onPress={() => nav.navigate('Exercise', { id: w.ex })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, justifyContent: 'flex-start', minHeight: 56 }}><Thumb id={w.ex} size={48} bg="transparent" c="#FFFFFF" /><T size={16} c="#FFFFFF" style={{ flex: 1 }}>{BY_ID[w.ex].name}</T><T w="x" size={26} c="#FFFFFF">{w.reps ? `${w.r} reps` : `${w.w} lb × ${w.r}`}</T></Tap>)}
            <T size={15} c="#FFFFFF" style={{ marginTop: 6 }}>Or a little more on each. Get there over weeks, not today, and only with good form.</T>
          </View>}
        </View></View>
        <View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          {noBody && <View style={{ backgroundColor: t.panel, borderRadius: 20, padding: 16, marginTop: 18 }}><T w="b" size={17}>Make it fair</T><T size={16} c={t.sub} style={{ marginTop: 2, marginBottom: 12 }}>Ranks compare you with lifters of your size. Without your body weight and the men or women setting, this is a guess.</T><Btn title="Add them" h={48} bg={t.ink} c={t.bg} onPress={() => nav.navigate('SetUp')} /></View>}
          <H>What it is made of</H>
          <View style={{ flexDirection: 'row', gap: 8 }}>{AREAS.map(({ id, name }) => { const a = k.areas[id], q = a ? tierOf(a.step) : 0; return <Tap key={id} disabled={!a} keep label={a ? `${name}: ${rankName(a.step)}, from ${BY_ID[a.ex].name}` : `${name}: nothing yet`} onPress={a ? () => nav.navigate('Exercise', { id: a.ex }) : undefined} style={{ flex: 1, backgroundColor: STAGE[q], borderRadius: 22, paddingVertical: 12, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'flex-start' }}><T w="b" size={17} c="#FFFFFF">{name}</T><Chip step={a?.step ?? 0} size={92} dim={!a} /><T w="x" size={24} c="#FFFFFF" center>{a ? rankName(a.step) : 'Not yet'}</T><T size={14} c="#FFFFFF" center numberOfLines={2} style={{ marginTop: 2 }}>{a ? BY_ID[a.ex].name : 'Nothing logged'}</T></Tap>; })}</View>
          <T size={16} c={t.sub} style={{ marginTop: 12 }}>Your best push, best pull and best leg lift, averaged. The weakest one is the quickest way up.</T>
          {k.lifts.length > 0 && <><H>Every lift has a rank</H>{lifts.map((l, i) => <LiftItem key={l.ex} l={l} first={i === 0} />)}{k.lifts.length > 6 && <Btn title={all ? 'Show fewer' : `Show all ${k.lifts.length}`} h={48} style={{ marginTop: 10 }} onPress={() => setAll(!all)} />}</>}
        </View>
        <View style={{ width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          <View style={{ paddingHorizontal: 20 }}><H>The whole ladder</H><T size={16} c={t.sub} style={{ marginBottom: 14 }}>Eight tiers, five levels in each. Tap one to see it up close.</T></View>
          {LADDER.map((q) => <View key={q} style={{ backgroundColor: STAGE[q], paddingVertical: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20 }}><T w="x" size={32} c={RING[q]} style={{ flex: 1 }}>{TIERS[q]}</T>{k.step !== null && tierOf(k.step) === q && <T w="b" size={16} c="#FFFFFF">You are here</T>}{k.step !== null && q < tierOf(k.step) && <Icon name="check" size={22} w={3.4} c={RING[q]} />}</View>
            <View style={{ flexDirection: 'row', paddingHorizontal: 10 }}>{ROMAN.map((r, i) => { const n = q * 5 + i, got = k.step !== null && n <= k.step; return <Tap key={r} label={`${rankName(n)}, ${got ? 'reached' : 'not yet'}`} onPress={() => setLook(n)} style={{ flex: 1, alignItems: 'center' }}><Chip step={n} size={Math.min(110, (win.width - 20) / 5)} dim={!got} /><T w={n === k.step ? 'b' : 's'} size={15} c={got ? '#FFFFFF' : 'rgba(255,255,255,0.72)'}>{r}</T></Tap>; })}</View>
          </View>)}
        </View>
        <View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          {k.ups.length > 0 && <><H>Your climb</H>{[...k.ups].reverse().slice(0, 12).map((u, i) => <Tap key={`${u.t}${u.to}`} label={`${rankName(u.to)}. Play it again`} onPress={() => setPlay(u)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, justifyContent: 'flex-start', borderTopWidth: i ? 1 : 0, borderColor: t.line, minHeight: 62 }}><Chip step={u.to} size={52} /><View style={{ flex: 1 }}><T w="b" size={17}>{rankName(u.to)}</T><T size={15} c={t.sub}>{new Date(u.t).toLocaleDateString('en-CA', { month: 'long', day: 'numeric', year: 'numeric' })}{u === first ? ', your first rank' : ''}</T></View><Icon name="play" size={20} c={t.sub} /></Tap>)}</>}
          <H>How it works</H>
          {['Your best sets are turned into an estimated one-rep max. Anything over 12 reps counts as 12, so you never need to test a single heavy rep.', 'That is compared with typical lifters of your size, using published averages. Machines differ from gym to gym, so treat those as rough.', 'Moving into a new tier takes two workouts at that level. Inside a tier, one is enough.', 'Your rank never drops. Not for a missed week, an injury, or a holiday. Losing weight does not lift it either.', 'Push-ups and bodyweight leg work count up to a point. Pull-ups count all the way.'].map((q) => <View key={q} style={{ flexDirection: 'row', gap: 12, paddingVertical: 7 }}><Icon name="check" size={20} w={3} c={t.green} /><T size={16} style={{ flex: 1 }}>{q}</T></View>)}
        </View>
      </ScrollView>
      <ActiveBar inset={ins.bottom} />
      <Sheet open={look !== null} onClose={() => setLook(null)} title={look === null ? '' : rankName(look)}>{look !== null && <View style={{ paddingBottom: 6 }}>
        <View style={{ backgroundColor: STAGE[tierOf(look)], borderRadius: 26, alignItems: 'center', paddingVertical: 10 }}><RankBadge key={look} step={look} size={Math.min(290, win.width - 70)} /></View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}><Btn title="Before" icon="back" style={{ flex: 1 }} disabled={look === 0} onPress={() => setLook(Math.max(0, look - 1))} /><Btn title="After" icon="next" style={{ flex: 1 }} disabled={look === 39} onPress={() => setLook(Math.min(39, look + 1))} /></View>
        <T size={16} c={t.sub} center style={{ marginTop: 14 }}>{k.step !== null && look <= k.step ? 'You have this one.' : look === 0 ? 'Where everyone starts.' : `Reached when your lifts average ${Math.round(MARK[look] * 100)}% of a solid intermediate lifter your size.`}</T>
      </View>}</Sheet>
      {play && <RankUpShow up={play} onClose={() => setPlay(null)} />}
    </View>
  );
}
function LiftItem({ l, first }: { l: LiftRank; first: boolean }) {
  const nav = useNavigation<Nav>(), t = useTheme(), hi = l.step === 39 ? l.score : MARK[l.step + 1], lo = MARK[l.step];
  return <Tap label={`${BY_ID[l.ex].name}, ${rankName(l.step)}`} onPress={() => nav.navigate('Exercise', { id: l.ex })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, justifyContent: 'flex-start', borderTopWidth: first ? 0 : 1, borderColor: t.line, paddingVertical: 9 }}><View style={{ backgroundColor: STAGE[tierOf(l.step)], borderRadius: 16 }}><Chip step={l.step} size={64} /></View><View style={{ flex: 1 }}><T w="b" size={17}>{BY_ID[l.ex].name}</T><T size={15} c={t.sub} style={{ marginBottom: 6 }}>{rankName(l.step)}, from {setText(l.ex, l.w, l.r)}</T><Bar value={l.step === 39 ? 1 : (l.score - lo) / (hi - lo)} h={7} color={RING[tierOf(l.step)]} bg={t.panel} /></View></Tap>;
}

// ---------- The moment you move up
const SHARDS = Array.from({ length: 22 }, (_, i) => ({ a: (i / 22) * Math.PI * 2 + (i % 3) * 0.21, d: 0.62 + (i % 5) * 0.16, w: 5 + (i % 3) * 3, r: (i * 53) % 180 }));
function Shard({ i, k, size, c }: { i: number; k: { value: number }; size: number; c: string }) {
  const q = SHARDS[i], st = useAnimatedStyle(() => ({ opacity: k.value <= 0 || k.value >= 1 ? 0 : 1 - k.value * k.value, transform: [{ translateX: Math.cos(q.a) * q.d * size * k.value }, { translateY: Math.sin(q.a) * q.d * size * k.value + size * 0.25 * k.value * k.value }, { rotate: `${q.r + k.value * 300}deg` }] }));
  return <Animated.View style={[{ position: 'absolute', width: q.w, height: q.w * 2.4, borderRadius: 2, backgroundColor: c }, st]} />;
}
/** Charge, flash, slam. New tiers get the full version, levels a quicker one. */
export function RankUpShow({ up, onClose }: { up: RankUp; onClose: () => void }) {
  const ins = useSafeAreaInsets(), win = useWindowDimensions(), calm = useReducedMotion(), tier = tierOf(up.to), jump = up.first || tier > tierOf(up.from), [open, setOpen] = useState(calm), size = Math.min(380, win.width * 0.94, win.height * 0.46), pals = useApp((s) => s.pals);
  const shake = useSharedValue(0), slam = useSharedValue(1), flash = useSharedValue(0), ring = useSharedValue(0), bits = useSharedValue(0), glow = useSharedValue(0), close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    if (calm) { cheer(); return; }
    const wait = jump ? 1500 : 800, hits: ReturnType<typeof setTimeout>[] = [];
    shake.value = withRepeat(withSequence(withTiming(1, { duration: 45 }), withTiming(-1, { duration: 45 })), Math.ceil(wait / 90)); glow.value = withTiming(1, { duration: wait, easing: Easing.in(Easing.quad) });
    (jump ? [250, 600, 880, 1100, 1260, 1390] : [250, 520]).forEach((q) => hits.push(setTimeout(thump, q)));
    hits.push(setTimeout(() => {
      setOpen(true); cheer(); shake.value = 0;
      flash.value = withSequence(withTiming(0.85, { duration: 70 }), withTiming(0, { duration: 520 })); slam.value = 2.3; slam.value = withSpring(1, { damping: 11, stiffness: 190 });
      ring.value = 0; ring.value = withTiming(1, { duration: 800, easing: Easing.out(Easing.cubic) }); bits.value = 0; bits.value = withDelay(40, withTiming(1, { duration: 1300, easing: Easing.out(Easing.quad) }));
    }, wait));
    return () => hits.forEach(clearTimeout);
  }, [calm, jump, shake, slam, flash, ring, bits, glow]);
  const box = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value * 7 * glow.value }, { rotate: `${shake.value * 2.5 * glow.value}deg` }, { scale: slam.value }] })), white = useAnimatedStyle(() => ({ opacity: flash.value }));
  const wave = useAnimatedStyle(() => ({ opacity: ring.value <= 0 || ring.value >= 1 ? 0 : 0.9 * (1 - ring.value), transform: [{ scale: 0.3 + ring.value * 1.7 }] })), halo = useAnimatedStyle(() => ({ opacity: 0.25 + 0.45 * glow.value, transform: [{ scale: 0.6 + 0.4 * glow.value }] }));
  const shown = open ? up.to : up.first ? 0 : up.from, c = RING[tier];
  return (
    <Modal visible transparent={false} animationType="fade" onRequestClose={() => close.current()} statusBarTranslucent navigationBarTranslucent>
      <View style={{ flex: 1, backgroundColor: STAGE[open ? tier : tierOf(shown)], paddingTop: ins.top + 10, paddingBottom: ins.bottom + 16, overflow: 'hidden' }} accessibilityViewIsModal>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
            <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size * 1.7, height: size * 1.7 }, halo]}><Svg width="100%" height="100%" viewBox="0 0 100 100"><Defs><RadialGradient id="halo" cx="0.5" cy="0.5" r="0.5"><Stop offset="0" stopColor={c} stopOpacity="1" /><Stop offset="0.45" stopColor={c} stopOpacity="0.5" /><Stop offset="1" stopColor={c} stopOpacity="0" /></RadialGradient></Defs><Circle cx={50} cy={50} r={50} fill="url(#halo)" /></Svg></Animated.View>
            {open && <Beams step={Math.max(14, tier * 5 + 4)} size={size * 1.75} />}
            <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size, borderRadius: size, borderWidth: 12, borderColor: c }, wave]} />
            <Animated.View style={box}>{up.first && !open ? <Chip step={0} size={size * 0.8} dim /> : <RankBadge key={shown} step={shown} size={size} still={!open} />}</Animated.View>
            <View pointerEvents="none" style={{ position: 'absolute', left: '50%', top: '50%' }}>{SHARDS.map((_, i) => <Shard key={i} i={i} k={bits} size={size} c={[c, LOOKS[tier].metal.hi, LOOKS[tier].gem.mid, '#FFFFFF'][i % 4]} />)}</View>
          </View>
          {open && pals && jump && win.height > 640 && <Pop by="up" style={{ marginTop: -size * 0.2 }}><Crew who="atlas" mood="hoist" size={Math.min(170, win.height * 0.2)} on="dark" /></Pop>}
          {open && <Pop style={{ alignItems: 'center', paddingHorizontal: 24, marginTop: 6 }}>
            <T w="b" size={19} c="#FFFFFF">{up.first ? 'Your first rank' : jump ? 'New tier' : 'Level up'}</T>
            <T w="x" size={88} c="#FFFFFF" center accessibilityRole="header" style={{ letterSpacing: -1, marginVertical: -4 }}>{rankName(up.to)}</T>
            <T size={17} c="#FFFFFF" center>{up.first ? 'This is where your climb starts.' : jump ? `Proved twice, so it is really yours. ${tier === 7 ? 'There is no higher tier.' : `${TIERS[tier + 1]} is next.`}` : up.to === 39 ? 'The very top. Nothing left above you.' : levelOf(up.to) === 5 ? 'Last level of the tier. The next step is a new one.' : `${5 - levelOf(up.to)} more ${levelOf(up.to) === 4 ? 'level' : 'levels'} in ${TIERS[tier]}.`}</T>
          </Pop>}
        </View>
        <View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 560, alignSelf: 'center' }}><Btn title={open ? 'Keep climbing' : 'Skip'} h={62} bg={open ? '#FFFFFF' : 'transparent'} c={open ? '#101114' : '#FFFFFF'} onPress={() => close.current()} /></View>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#FFFFFF' }, white]} />
      </View>
    </Modal>
  );
}
