import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { lift, LU } from '../units';
import { useNavigation } from '@react-navigation/native';
import { BackupNote } from './Backup';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { startWorkout } from '../actions';
import { BY_ID, MUSCLE_LABEL, type Muscle } from '../data/exercises';
import { buildDay, homeGap, minutesFor, perHand, rangeFor, repsText, startOfWeek, suggest, wantsEasyWeek, weekStreak } from '../engine';
import type { Nav } from '../nav';
import { Crew } from '../crew/Crew';
import { FriendsButton, FriendsRow } from './Friends';
import { RankRow } from './Ranks';
import { NO_HISTORY, letterOf, nextWorkout, set, setSettings, tagOf, useApp, weekKeys } from '../store';
import { FIELD, MOB, useTheme } from '../theme';
import { BodyMap, Btn, Choice, Icon, Pop, T, Tap } from '../ui';
import { GearStrip } from '../Room';
import { dayKey } from '../food';
import { sleepNote } from '../health';
import { CardioSheet } from './Cardio';
import { adviceFor } from './Split';
import { Badge, ExRow, H, PrepRow, shade, Roof } from './shared';

export function Today() {
  const nav = useNavigation<Nav>(); const t = useTheme(); const ins = useSafeAreaInsets();
  const s = useApp((q) => q);
  const [pick, setPick] = useState<string | null>(null);
  const [short, setShort] = useState(false), [cardio, setCardio] = useState(false);
  const [m, setM] = useState<Muscle | null>(null);
  const lastId = s.sessions[s.sessions.length - 1]?.id, runId = s.active?.id;
  useEffect(() => { setPick(null); }, [lastId, runId, s.splitId]);
  const page = useRef<React.ComponentRef<typeof ScrollView>>(null);
  // A new split starts at the top of the page, where its first workout is.
  useEffect(() => { page.current?.scrollTo({ y: 0, animated: false }); }, [s.splitId]);
  const tip = useMemo(() => adviceFor(s), [s.split, s.sessions, s.workouts]); // eslint-disable-line react-hooks/exhaustive-deps
  const wk = s.workouts.find((w) => w.id === pick) ?? s.workouts.find((w) => w.id === s.active?.day) ?? s.workouts.find((w) => w.id === tip?.pick) ?? nextWorkout(s);
  const f = FIELD[wk.color];
  const slots = useMemo(() => buildDay(wk.slots, s.settings, s.place, short), [wk, s.settings, s.place, short]);
  const running = s.active?.day === wk.id ? s.active : null;
  const shown = running ? running.items.map((q) => ({ ex: q.ex, sets: q.target, pair: q.pair })) : slots;
  const ids = shown.map((q) => q.ex).join();
  const fills = useMemo(() => (m ? { [m]: f.worked } : shade(ids.split(',').filter(Boolean), f.worked, f.helped)), [ids, f, m]);
  const hits = m ? [...shown.filter((q) => BY_ID[q.ex].main.includes(m)), ...shown.filter((q) => BY_ID[q.ex].also.includes(m))] : [];

  const week = startOfWeek();
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(week); d.setDate(d.getDate() + i); const e = new Date(d); e.setDate(e.getDate() + 1); return { d, hit: s.sessions.find((q) => q.start >= d.getTime() && q.start < e.getTime()) }; });
  const tiredNote = !s.active ? sleepNote(s.sleep[dayKey()]) : null;
  const keys = weekKeys(), anyMob = s.mobPlan.some((l) => l.length) || keys.some((k) => s.mobLog[k]?.length);
  const streak = weekStreak(s.sessions, s.weekGoal, Date.now(), s.aims), done = days.filter((q) => q.hit).length;
  const size = wk.name.length <= 10 ? 84 : wk.name.length <= 15 ? 62 : 46;
  const easy = !!s.settings.easyUntil && Date.now() < s.settings.easyUntil;
  const tired = useMemo(() => (Date.now() - s.easyAsk < 14 * 86400000 ? null : wantsEasyWeek(s.sessions, s.weekGoal, s.settings.easyUntil, Date.now(), s.aims)), [s.sessions, s.weekGoal, s.easyAsk, s.settings.easyUntil]);
  const gap = s.place === 'home' && !s.active ? homeGap(wk.slots, s.settings) : null;
  const tapMuscle = (x: Muscle) => setM(m === x ? null : x);

  return (<>
    <ScrollView ref={page} style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingBottom: 32 }}>
      <View style={{ backgroundColor: f.bg, paddingTop: ins.top + 10, paddingBottom: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}><ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ gap: 8, paddingLeft: 20, paddingRight: 30 }}>
          <Tap label="All workouts" onPress={() => nav.navigate('Workouts')} style={{ width: 44, borderRadius: 22, backgroundColor: f.body, alignItems: 'center' }}><Icon name="grid" c={f.ink} size={20} /></Tap>
          {s.workouts.map((w) => { const on = w.id === wk.id; return (
            <Tap key={w.id} role="radio" on={on} label={w.name} onPress={() => { setPick(w.id); setM(null); }} style={{ paddingHorizontal: 16, borderRadius: 22, backgroundColor: on ? f.btn : f.body }}><T w="s" size={16} c={on ? f.btnInk : f.ink}>{w.name}</T></Tap>); })}
          <Tap label="New workout" onPress={() => nav.navigate('New')} style={{ width: 44, borderRadius: 22, backgroundColor: f.body, alignItems: 'center' }}><Icon name="plus" c={f.ink} /></Tap>
        </ScrollView><View style={{ paddingLeft: 2, paddingRight: 20 }}>
          <View pointerEvents="none" style={{ position: 'absolute', left: -28, top: 0, bottom: 0, width: 28 }}><Svg width={28} height={48}><Defs><LinearGradient id="fade" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={f.bg} stopOpacity={0} /><Stop offset="1" stopColor={f.bg} stopOpacity={1} /></LinearGradient></Defs><Rect width={28} height={48} fill="url(#fade)" /></Svg></View>
          <FriendsButton /></View></View>
        <View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          <Pop key={wk.id} by="up">
            <T w="x" size={size} c={f.ink} accessibilityRole="header" style={{ letterSpacing: -1, marginTop: 12, marginBottom: -4 }}>{wk.name}</T>
            <View style={{ flexDirection: 'row', marginBottom: 6 }}>
              <View style={{ flex: 1, justifyContent: 'space-between', paddingTop: 10, paddingBottom: 8 }}>
                <View>
                  <T w="b" size={18} c={f.ink}>{shown.length} {shown.length === 1 ? 'exercise' : 'exercises'}</T>
                  <T size={16} c={f.ink}>About {minutesFor(shown, s.settings.rest)} minutes</T>
                </View>
                {m
                  ? <View><T w="b" size={18} c={f.ink}>{MUSCLE_LABEL[m]}</T><T size={15} c={f.ink}>{hits.length ? hits.slice(0, 4).map((q) => BY_ID[q.ex].name).join(', ') : 'Not trained in this one'}</T></View>
                  : <T size={15} c={f.ink}>Solid muscles do the work, shaded ones help. Tap one.</T>}
              </View>
              <View style={{ flexDirection: 'row', marginRight: -10 }}>
                <BodyMap side="front" height={222} fills={fills} base={f.body} onPress={tapMuscle} />
                <View style={{ marginLeft: -22 }}><BodyMap side="back" height={222} fills={fills} base={f.body} onPress={tapMuscle} /></View>
              </View>
            </View>
          </Pop>
          {!s.active && (
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8, marginBottom: 12 }}>
              <Choice style={{ flex: 1 }} value={s.place} onChange={(v) => { set({ place: v }); if (v === 'home' && !s.homeSet) nav.navigate('Home'); }} bg={f.body} ink={f.ink} fill={f.btn} fillInk={f.btnInk} options={[{ v: 'gym', t: s.gymName.trim() || 'Gym' }, { v: 'home', t: 'Home' }]} />
              <Choice style={{ flex: 1 }} value={short ? 1 : 0} onChange={(v) => setShort(!!v)} bg={f.body} ink={f.ink} fill={f.btn} fillInk={f.btnInk} options={[{ v: 0, t: 'Full' }, { v: 1, t: 'Short' }]} />
            </View>
          )}
          {!s.active && s.place === 'home' && <View style={{ marginBottom: 12 }}><GearStrip have={s.settings.home} bg={f.body} ink={f.ink} onPress={() => nav.navigate('Home')} /></View>}
          {!s.active && tip && !pick && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>{tip.kind === 'rest' && s.pals ? <Crew who="bell" mood="sleep" on={f.ink === '#FFFFFF' ? 'dark' : 'light'} size={76} /> : <Icon name={tip.kind === 'rest' ? 'pause' : tip.late ? 'repeat' : 'check'} c={f.ink} w={3} />}<T w="b" size={16} c={f.ink} style={{ flex: 1 }}>{tip.why}</T></View>}
          <Btn title={s.active ? `Back to ${tagOf(s.active, s.workouts).name}` : tip?.kind === 'rest' && !pick ? 'Train anyway' : 'Start workout'} bg={f.btn} c={f.btnInk} h={62} disabled={!s.active && !slots.length} onPress={() => { if (!s.active) startWorkout(wk, slots); nav.navigate('Workout'); }} />
        </View>
      </View>
      <View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
        {s.example && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14 }}>
            <T size={15} c={t.sub} style={{ flex: 1 }}>The history here is made up so you can see how it works.</T>
            <Btn title="Clear it" h={44} onPress={() => set(NO_HISTORY)} />
          </View>
        )}
        <View style={{ marginTop: 16 }}><PrepRow id={wk.id} offer /></View>
        {!!tiredNote && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: t.panel, borderRadius: 18, padding: 16, marginTop: 14 }}><Icon name="moon" size={24} /><T size={15} style={{ flex: 1 }}>{tiredNote}</T></View>}
        {easy ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14 }}><T size={15} style={{ flex: 1 }}>Easy week until {new Date(s.settings.easyUntil!).toLocaleDateString('en-CA', { weekday: 'long' })}. Lighter weights, two sets each.</T><Btn title="End it" h={44} onPress={() => setSettings({ easyUntil: 0 })} /></View>
          : tired && <View style={{ backgroundColor: t.panel, borderRadius: 18, padding: 16, marginTop: 14 }}><T w="b" size={17}>Time for an easier week?</T><T size={15} c={t.sub} style={{ marginTop: 2, marginBottom: 12 }}>{tired} A light week helps you recover before pushing on.</T><View style={{ flexDirection: 'row', gap: 10 }}><Btn title="Start easy week" h={46} bg={t.ink} c={t.bg} onPress={() => { set({ easyAsk: Date.now() }); setSettings({ easyUntil: Date.now() + 7 * 86400000 }); }} /><Btn title="Not now" h={46} onPress={() => set({ easyAsk: Date.now() })} /></View></View>}
        {!s.gymAsked && s.place === 'gym' && s.sessions.length > 0 && <View style={{ backgroundColor: FIELD.blue.bg, borderRadius: 20, padding: 18, marginTop: 14 }}><T w="x" size={30} c={FIELD.blue.ink}>A better split for your gym</T><T size={16} c={FIELD.blue.ink} style={{ marginTop: 4, marginBottom: 14 }}>Tell Topset where you train and it builds one around what is there. The one you have stays.</T><View style={{ flexDirection: 'row', gap: 10 }}><Btn title="Pick my gym" h={48} bg="#FFFFFF" c="#101114" style={{ flex: 1 }} onPress={() => nav.navigate('Gym')} /><Btn title="Not now" h={48} bg="transparent" c={FIELD.blue.ink} onPress={() => set({ gymAsked: true })} /></View></View>}
        <H right={<Tap label={`Edit ${wk.name}`} onPress={() => nav.navigate('Edit', { id: wk.id })} style={{ paddingHorizontal: 4 }}><T w="s" c={t.blue}>Edit</T></Tap>}>What to lift</H>
        {shown.map((q, i) => {
          const x = BY_ID[q.ex], g = suggest(x, s.sessions, s.settings, s.place), r = rangeFor(x, s.settings);
          const pal = q.pair && shown[i + 1] ? `, paired with ${BY_ID[shown[i + 1].ex].name.toLowerCase()}` : '';
          return <ExRow key={q.ex + i} id={q.ex} first={i === 0} sub={`${q.sets} ${q.sets === 1 ? 'set' : 'sets'} of ${repsText(r)}${x.kind === 'time' ? ' seconds' : ''}${pal}`} onPress={() => nav.navigate('Exercise', { id: q.ex })}
            right={<View style={{ alignItems: 'flex-end' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                {g.dir === 'up' && <Icon name="up" size={17} c={t.green} w={3} />}{g.dir === 'down' && <Icon name="down" size={17} c={t.red} w={3} />}
                <T w="x" size={32}>{x.kind === 'weight' ? lift(g.w) : g.aim}</T>
              </View>
              <T size={14} c={t.sub}>{x.kind === 'weight' ? (perHand(x) ? `${LU()} each` : LU()) : x.kind === 'time' ? 'sec' : 'reps'}</T>
            </View>} />;
        })}
        {!shown.length && <T c={t.sub}>Nothing in here yet. Tap Edit to add exercises.</T>}
        {!!gap && <T size={15} c={t.sub} style={{ marginTop: 10 }}>{gap}</T>}
        <H right={<Tap onPress={() => nav.navigate('Split')} style={{ paddingHorizontal: 4 }}><T w="s" c={t.blue}>{s.split ? 'Your split' : 'Plan a split'}</T></Tap>}>This week</H>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {days.map(({ d, hit }, i) => {
            const now = d.toDateString() === new Date().toDateString(), ran = !hit && s.cardio.some((q) => dayKey(q.t) === keys[i]), v = s.split?.[i], w = v && !hit && !tip?.done[i] ? (v === '*' ? null : s.workouts.find((k) => k.id === v)) : undefined, col = w ? FIELD[w.color].bg : w === null ? t.ink : undefined;
            return (
              <Tap key={d.getTime()} disabled={!hit && !s.split && !ran} keep label={`${d.toLocaleDateString('en-CA', { weekday: 'long' })}${hit ? `, did ${tagOf(hit, s.workouts).name}` : w ? `, planned ${w.name}` : ''}`} onPress={hit ? () => nav.navigate('Log', { id: hit.id }) : ran ? () => nav.navigate('History') : () => nav.navigate('Split')} style={{ alignItems: 'center', gap: 6 }}>
                <View style={{ borderRadius: 22, borderWidth: 2.5, borderColor: now ? t.ink : 'transparent' }}>{hit ? <Badge s={hit} size={38} /> : <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: col ? t.bg : t.panel, borderWidth: col ? 3 : 0, borderColor: col, alignItems: 'center', justifyContent: 'center' }}>{ran ? <Icon name="heart" size={20} w={3} /> : w && <T w="x" size={19} c={t.ink}>{letterOf(w.name)}</T>}</View>}</View>
                <T size={14} w={now ? 'b' : 'r'} c={now ? t.ink : t.sub}>{d.toLocaleDateString('en-CA', { weekday: 'short' }).slice(0, 3)}</T>
                {anyMob && <View style={{ width: 12, height: 12, borderRadius: 6, borderWidth: s.mobPlan[i].length || s.mobLog[keys[i]]?.length ? 3 : 0, borderColor: MOB.bg, backgroundColor: s.mobLog[keys[i]]?.length ? MOB.bg : 'transparent' }} />}
              </Tap>
            );
          })}
        </View>
        <T size={15} c={t.sub} style={{ marginTop: 12 }}>{done} of {s.weekGoal} workouts done.{streak > 1 ? ` ${streak} full weeks in a row.` : ''}{s.split ? ' Rings are what is planned.' : ''}{anyMob ? ' Orange is mobility.' : ''}</T>
        <View style={{ marginTop: 16 }}><RankRow /><FriendsRow /></View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}><Btn title="Log cardio" icon="heart" h={50} style={{ flex: 1 }} onPress={() => setCardio(true)} /><Btn title="History" icon="clock" h={50} style={{ flex: 1 }} onPress={() => nav.navigate('History')} /></View>
        <BackupNote />
        <CardioSheet open={cardio} onClose={() => setCardio(false)} />
      </View>
    </ScrollView>
    <Roof bg={f.bg} c={f.ink} />
  </>);
}
