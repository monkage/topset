import { liftText } from '../units';
import { useNavigation } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BY_ID } from '../data/exercises';
import { perHand, stepOf as jumpOf } from '../engine';
import { ADDS, Badge, Form, LOOK, lookOf, onSky, Rays } from '../form/Form';
import { Show, Stage } from '../form/Show';
import type { Nav } from '../nav';
import { AREAS, LEVELS, MARK, TIERS, levelOf, rankName, rankOf, tierOf, waysUp, type LiftRank, type Rank, type RankUp, type Who } from '../rank/rank';
import { useApp } from '../store';
import { useTheme } from '../theme';
import { Bar, Btn, Icon, Sheet, T, Tap, Thumb } from '../ui';
import { ActiveBar, H, TopBar, useTop } from './shared';

export function useWho(): Who { const me = useApp((s) => s.me), about = useApp((s) => s.about), body = useApp((s) => s.body); return useMemo(() => ({ sex: me?.sex ?? about?.sex ?? null, body }), [me, about, body]); }
let last: { s: unknown; body: unknown; sex: Who['sex']; k: Rank } | null = null;
/** Worked out once and shared by every screen that shows it. */
export function rankNow(s: Parameters<typeof rankOf>[0], who: Who): Rank { if (!last || last.s !== s || last.body !== who.body || last.sex !== who.sex) last = { s, body: who.body, sex: who.sex, k: rankOf(s, who) }; return last.k; }
export function useRank(): Rank { return rankNow(useApp((q) => q.sessions), useWho()); }
const setText = (ex: string, w: number, r: number) => (w > 0 ? `${liftText(w)}${BY_ID[ex] && perHand(BY_ID[ex]) ? ' each' : ''} for ${r}` : `${r} reps`);
const LIFT = { push: 'a press', pull: 'a pull', legs: 'a leg lift' };
const START = 'Finish a workout with a press, a pull or a leg lift and you get your first rank.';

function useNext(k: Rank) { const who = useWho(), s = useApp((q) => q.settings), place = useApp((q) => q.place); return useMemo(() => waysUp(k, who, (ex) => jumpOf(BY_ID[ex], s, place)), [k, who, s, place]); }
function nextLine(k: Rank): string { return k.step === null ? START : k.proving ? `You hit the mark for ${TIERS[tierOf(k.step) + 1]}. Do it once more in another workout and it is yours.` : k.step === 39 ? 'The top. There is nothing above this.' : `${Math.round(k.share * 100)}% of the way to ${rankName(k.step + 1)}`; }
const SHADE = 'rgba(0,0,0,0.16)';

/** Your rank on one line, for other screens. */
export function RankRow() {
  const nav = useNavigation<Nav>(), k = useRank(), c = lookOf(k.step), step = k.step ?? 0;
  return (
    <Tap label={k.step === null ? `No rank yet. ${START}` : `${rankName(k.step)}. ${nextLine(k)}`} onPress={() => nav.navigate('Ranks')} style={{ backgroundColor: c.bg, borderRadius: 24, height: 148, overflow: 'hidden', paddingLeft: 130, paddingRight: 16, justifyContent: 'center', alignItems: 'stretch' }}>
      <Rays step={k.step} at={0.6} />
      <View style={{ position: 'absolute', left: 2, bottom: 2, opacity: k.step === null ? 0.55 : 1 }}><Form step={step} size={122} /></View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><T w="x" size={k.step !== null && rankName(k.step).length > 12 ? 30 : 38} c={c.ink} style={{ flex: 1 }}>{k.step === null ? 'No rank yet' : rankName(k.step)}</T>{k.step !== null && <Badge step={k.step} size={58} />}</View>
      {k.step !== null && <View style={{ marginVertical: 7 }}><Bar value={k.share} h={10} color={c.bar} bg={SHADE} /></View>}
      <T size={15} w="s" c={c.ink}>{k.proving ? 'One more like that to move up' : nextLine(k)}</T>
    </Tap>
  );
}
/** A lift's own rank, for its page and for records. */
export function LiftChip({ ex, size = 44 }: { ex: string; size?: number }) { const l = useRank().lifts.find((q) => q.ex === ex); return l ? <Badge step={l.step} size={size} /> : null; }
export function LiftLine({ ex }: { ex: string }) {
  const nav = useNavigation<Nav>(), l = useRank().lifts.find((q) => q.ex === ex); if (!l) return null; const c = lookOf(l.step);
  return <Tap label={`${rankName(l.step)} on this lift`} onPress={() => nav.navigate('Ranks')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.bg, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8, justifyContent: 'flex-start', marginTop: 14 }}><Badge step={l.step} size={74} /><View style={{ flex: 1 }}><T w="x" size={30} c={c.ink}>{rankName(l.step)}</T><T size={15} c={c.ink}>From {setText(ex, l.w, l.r)}. This lift has its own rank.</T></View><Icon name="next" c={c.ink} /></Tap>;
}
/** Push, pull and legs side by side. Used here and on a friend's page. */
export function AreaTiles({ areas }: { areas: { id: string; name: string; step: number | null; from: string; onPress?: () => void }[] }) {
  return <View style={{ flexDirection: 'row', gap: 8 }}>{areas.map((a) => { const c = lookOf(a.step); return <Tap key={a.id} disabled={!a.onPress} keep label={a.step === null ? `${a.name}: nothing yet` : `${a.name}: ${rankName(a.step)}, from ${a.from}`} onPress={a.onPress} style={{ flex: 1, backgroundColor: c.bg, borderRadius: 22, paddingVertical: 12, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'flex-start', opacity: a.step === null ? 0.6 : 1 }}><T w="b" size={17} c={c.ink}>{a.name}</T><Badge step={a.step ?? 0} size={88} dim={a.step === null} /><T w="x" size={23} c={c.ink} center>{a.step === null ? 'Not yet' : rankName(a.step)}</T><T size={14} c={c.ink} center numberOfLines={2} style={{ marginTop: 2 }}>{a.from}</T></Tap>; })}</View>;
}

const LADDER = TIERS.map((_, i) => 7 - i);
export function Ranks() {
  const nav = useNavigation<Nav>(), t = useTheme(), ins = useSafeAreaInsets(), k = useRank(), who = useWho(), top = useTop(), ways = useNext(k), win = useWindowDimensions(), [look, setLook] = useState<number | null>(null), [play, setPlay] = useState<RankUp | null>(null), [all, setAll] = useState(false);
  const c = lookOf(k.step), tall = Math.min(win.width * 1.06, win.height * 0.46), noBody = !who.sex || !who.body.length, w5 = (Math.min(600, win.width) - 24) / 5, wide = Math.min(win.width, 600) - 40;
  const lifts = all ? k.lifts : k.lifts.slice(0, 6), first = k.ups[0], seen = look === null ? null : LOOK[tierOf(look)];
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <TopBar bg={c.sky} c={onSky(k.step)} title={top.down ? (k.step === null ? 'Rank' : rankName(k.step)) : undefined} />
      <ScrollView {...top.scroll} contentContainerStyle={{ paddingBottom: ins.bottom + 40 }}>
        <View style={{ backgroundColor: c.sky }}><View style={{ opacity: k.step === null ? 0.6 : 1 }}><Stage step={k.step ?? 0} w={win.width} h={tall} still={k.step === null} /></View></View>
        <View style={{ backgroundColor: c.bg, paddingBottom: 26, overflow: 'hidden', borderTopWidth: 5, borderColor: '#14151A' }}><Rays step={k.step} at={0} /><View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
            {k.step !== null && <View style={{ marginLeft: -10 }}><Badge step={k.step} size={118} /></View>}
            <View style={{ flex: 1 }}><T w="x" size={k.step !== null && rankName(k.step).length > 12 ? 44 : 58} c={c.ink} accessibilityRole="header" style={{ letterSpacing: -0.5 }}>{k.step === null ? 'No rank yet' : rankName(k.step)}</T>{k.step !== null && <View style={{ alignSelf: 'flex-start', backgroundColor: '#14151A', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, marginTop: 8 }}><T w="b" size={15} c="#FFFFFF">{ADDS[k.step]}</T></View>}</View>
          </View>
          {k.step !== null && <View style={{ marginTop: 14 }}><Bar value={k.share} h={16} color={c.bar} bg={SHADE} /></View>}
          <T w="b" size={17} c={c.ink} style={{ marginTop: 10 }}>{nextLine(k)}</T>
          {ways.length > 0 && <View style={{ backgroundColor: SHADE, borderRadius: 20, padding: 16, marginTop: 18 }}>
            <T w="b" size={18} c={c.ink}>{levelOf(k.step!) === 5 ? `Any one of these, in two workouts, gets you ${rankName(k.step! + 1)}` : `Any one of these gets you ${rankName(k.step! + 1)}`}</T>
            {ways.map((w) => <Tap key={w.ex} label={`${BY_ID[w.ex].name}, ${setText(w.ex, w.w, w.r)}`} onPress={() => nav.navigate('Exercise', { id: w.ex })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, justifyContent: 'flex-start', minHeight: 56 }}><Thumb id={w.ex} size={48} bg="transparent" c={c.ink} /><T size={16} c={c.ink} style={{ flex: 1 }}>{BY_ID[w.ex].name}</T><T w="x" size={26} c={c.ink}>{w.reps ? `${w.r} reps` : `${liftText(w.w)} × ${w.r}`}</T></Tap>)}
            <T size={15} c={c.ink} style={{ marginTop: 6 }}>Or a little more on each. Get there over weeks, not today, and only with good form.</T>
          </View>}
        </View></View>
        <View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          {noBody && <View style={{ backgroundColor: t.panel, borderRadius: 20, padding: 16, marginTop: 18 }}><T w="b" size={17}>Make it fair</T><T size={16} c={t.sub} style={{ marginTop: 2, marginBottom: 12 }}>Ranks compare you with lifters of your size. Without your body weight and the men or women setting, this is a guess.</T><Btn title="Add them" h={48} bg={t.ink} c={t.bg} onPress={() => nav.navigate('SetUp')} /></View>}
          <H>What it is made of</H>
          <AreaTiles areas={AREAS.map(({ id, name }) => { const a = k.areas[id]; return { id, name, step: a?.step ?? null, from: a ? BY_ID[a.ex].name : 'Nothing logged', onPress: a ? () => nav.navigate('Exercise', { id: a.ex }) : undefined }; })} />
          <T size={16} c={t.sub} style={{ marginTop: 12 }}>{k.step !== null && k.need.areas.length ? `Log ${k.need.areas.map((a) => LIFT[a]).join(' and ')} too. Until then your rank is held back a little.` : 'Your best push, best pull and best leg lift, averaged. The weakest one is the quickest way up.'}</T>
          {k.lifts.length > 0 && <><H>Every lift has a rank</H>{lifts.map((l, i) => <LiftItem key={l.ex} l={l} first={i === 0} />)}{k.lifts.length > 6 && <Btn title={all ? 'Show fewer' : `Show all ${k.lifts.length}`} h={48} style={{ marginTop: 10 }} onPress={() => setAll(!all)} />}</>}
        </View>
        <View style={{ width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          <View style={{ paddingHorizontal: 20 }}><H>The whole ladder</H><T size={16} c={t.sub} style={{ marginBottom: 14 }}>Eight ranks, five levels in each. Every level adds something. Tap one to see it move.</T></View>
          {LADDER.map((q) => { const m = LOOK[q]; return <View key={q} style={{ backgroundColor: m.bg, paddingVertical: 14, paddingHorizontal: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, gap: 8 }}><T w="x" size={34} c={m.ink} style={{ flex: 1 }}>{TIERS[q]}</T>{k.step !== null && tierOf(k.step) === q && <T w="b" size={16} c={m.ink}>You are here</T>}{k.step !== null && q < tierOf(k.step) && <Icon name="check" size={22} w={3.4} c={m.ink} />}</View>
            <View style={{ flexDirection: 'row', marginTop: 4 }}>{LEVELS.map((r, i) => { const n = q * 5 + i, got = k.step !== null && n <= k.step; return <Tap key={r} label={`${rankName(n)}, ${ADDS[n]}, ${got ? 'reached' : 'not yet'}`} onPress={() => setLook(n)} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-start', borderRadius: 16, paddingVertical: 6, backgroundColor: n === k.step ? 'rgba(255,255,255,0.35)' : 'transparent' }}><Form step={n} size={w5} still /><Badge step={n} size={w5 * 0.72} /><T w={n === k.step ? 'b' : 's'} size={16} c={m.ink}>{r}</T></Tap>; })}</View>
          </View>; })}
        </View>
        <View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          {k.ups.length > 0 && <><H>Your climb</H>{[...k.ups].reverse().slice(0, 12).map((u, i) => <Tap key={`${u.t}${u.to}`} label={`${rankName(u.to)}. Play it again`} onPress={() => setPlay(u)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, justifyContent: 'flex-start', borderTopWidth: i ? 1 : 0, borderColor: t.line, minHeight: 62 }}><Badge step={u.to} size={52} /><View style={{ flex: 1 }}><T w="b" size={17}>{rankName(u.to)}</T><T size={15} c={t.sub}>{new Date(u.t).toLocaleDateString('en-CA', { month: 'long', day: 'numeric', year: 'numeric' })}{u === first ? ', your first rank' : ''}</T></View><Icon name="play" size={20} c={t.sub} /></Tap>)}</>}
          <H>How it works</H>
          {['Your best sets are turned into an estimated one-rep max. Anything over 12 reps counts as 12, so you never need to test a single heavy rep.', 'That is compared with typical lifters of your size, using published averages. Machines differ from gym to gym, so treat those as rough.', 'Your first workout gives you a rank. For the first three it can jump more than one rank at a time, while it finds out how strong you are.', 'After that, a new rank takes two workouts at that level. Inside a rank, one is enough.', 'Your rank never drops. Not for a missed week, an injury, or a holiday. Losing weight does not lift it either.', 'Push-ups and bodyweight leg work count up to a point. Pull-ups count all the way.'].map((q) => <View key={q} style={{ flexDirection: 'row', gap: 12, paddingVertical: 7 }}><Icon name="check" size={20} w={3} c={t.green} /><T size={16} style={{ flex: 1 }}>{q}</T></View>)}
        </View>
      </ScrollView>
      <ActiveBar inset={ins.bottom} />
      <Sheet open={look !== null} onClose={() => setLook(null)} title={look === null ? '' : rankName(look)}>{look !== null && seen && <View style={{ paddingBottom: 6 }}>
        <View style={{ borderRadius: 26, alignItems: 'center', overflow: 'hidden' }}><Stage step={look} w={wide} h={Math.min(wide * 0.98, win.height * 0.4)} /></View>
        <View style={{ alignItems: 'center', marginTop: -46 }} pointerEvents="none"><Badge step={look} size={92} /></View>
        <T w="b" size={19} center style={{ marginTop: 6 }}>{ADDS[look]}</T>
        <T size={16} c={t.sub} center style={{ marginTop: 4 }}>{k.step !== null && look <= k.step ? 'You have this one.' : look === 0 ? 'Where everyone starts.' : `Reached when your lifts average ${Math.round(MARK[look] * 100)}% of a solid intermediate lifter your size.`}</T>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}><Btn title="Before" icon="back" style={{ flex: 1 }} disabled={look === 0} onPress={() => setLook(Math.max(0, look - 1))} /><Btn title="After" icon="next" style={{ flex: 1 }} disabled={look === 39} onPress={() => setLook(Math.min(39, look + 1))} /></View>
      </View>}</Sheet>
      {play && <RankUpShow up={play} onClose={() => setPlay(null)} />}
    </View>
  );
}
function LiftItem({ l, first }: { l: LiftRank; first: boolean }) {
  const nav = useNavigation<Nav>(), t = useTheme(), hi = l.step === 39 ? l.score : MARK[l.step + 1], lo = MARK[l.step], c = lookOf(l.step);
  return <Tap label={`${BY_ID[l.ex].name}, ${rankName(l.step)}`} onPress={() => nav.navigate('Exercise', { id: l.ex })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, justifyContent: 'flex-start', borderTopWidth: first ? 0 : 1, borderColor: t.line, paddingVertical: 9 }}><View style={{ backgroundColor: c.bg, borderRadius: 16 }}><Badge step={l.step} size={64} /></View><View style={{ flex: 1 }}><T w="b" size={17}>{BY_ID[l.ex].name}</T><T size={15} c={t.sub} style={{ marginBottom: 6 }}>{rankName(l.step)}, from {setText(l.ex, l.w, l.r)}</T><Bar value={l.step === 39 ? 1 : (l.score - lo) / (hi - lo)} h={7} color={c.bg} bg={t.panel} /></View></Tap>;
}
/** The moment you move up. */
export function RankUpShow({ up, onClose }: { up: Pick<RankUp, 'from' | 'to' | 'first'>; onClose: () => void }) {
  // More than one new rank at once plays as one big jump.
  const jump = tierOf(up.to) - tierOf(up.from) > 1;
  return <Show q={{ kind: 'climb', from: up.first ? 0 : up.from, to: up.to, first: up.first || jump }} onClose={onClose} />;
}
