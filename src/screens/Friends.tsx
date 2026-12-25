import { liftText } from '../units';
import { useIsFocused, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, Linking, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Bout, Card, Friend, Mate } from '../card';
import { Crew } from '../crew/Crew';
import { MUSCLE_LABEL } from '../data/exercises';
import { Badge, Form, LOOK, lookOf, onSky, Rays } from '../form/Form';
import { HEAD } from '../form/pictures';
import { Show, Stage } from '../form/Show';
import { askLeave, canAlert, leave, type Leave } from '../lib/alerts';
import { shareWords } from '../lib/files';
import { pretty } from '../lock';
import type { Nav, Routes } from '../nav';
import { NetError, serverOn } from '../net';
import { boardOf, comeBack, fightThem, find, friendOf, join, joinGroup, leaveGroup, myCard, newGroup, pastFights, rename, seenNews, setAlerts, setShow, signOut, useNews, type Waiting } from '../online';
import { noise } from '../sound';
import { AREAS, rankName, tierOf } from '../rank/rank';
import { set, useApp } from '../store';
import { FIELD, PLATE, useTheme } from '../theme';
import { BodyMap, Btn, Icon, Sheet, T, Tap } from '../ui';
import { SaveSplit, SplitLook } from './Bring';
import { deleteAll, googleOn } from '../google';
import { Field } from './Edit';
import { GoogleBtn } from './Google';
import { AreaTiles, useRank } from './Ranks';
import { ActiveBar, H, Page, Switch, TopBar, useTop } from './shared';

const SITE = 'https://monkage.github.io/topset';
const why = (e: unknown) => (e instanceof NetError ? e.message : 'That did not work. Try again.');
const ago = (at: string | number) => { const d = Math.floor((Date.now() - new Date(at).getTime()) / 86400000); return !(d >= 0) ? '' : d === 0 ? 'today' : d === 1 ? 'yesterday' : d < 14 ? `${d} days ago` : d < 60 ? `${Math.round(d / 7)} weeks ago` : `${Math.round(d / 30)} months ago`; };
export const fightScene = (b: Bout, me: string, theirs = false) => ({ kind: 'fight' as const, id: b.id, won: b.won, theirs, me: { name: me, step: b.mine }, foe: { name: b.name, step: b.theirs }, rounds: b.rounds });
/** A line of news when something went wrong or right. */
const Note = ({ text }: { text: string }) => (text ? <View style={{ backgroundColor: FIELD.yellow.bg, borderRadius: 16, padding: 14, marginTop: 12 }}><T w="b" c="#101114" accessibilityLiveRegion="polite">{text}</T></View> : null);

/** One line for Today and Progress. Only there when this version has a server. */
export function FriendsRow() {
  const nav = useNavigation<Nav>(), t = useTheme(), o = useApp((s) => s.online), news = useNews(), k = useRank(); if (!serverOn) return null; const c = lookOf(k.step);
  return <Tap label={news.length ? `${news[0].name} started a fight with you` : 'Friends'} onPress={() => nav.navigate('Friends')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, justifyContent: 'flex-start', backgroundColor: news.length ? c.bg : t.panel, borderRadius: 24, paddingVertical: 10, paddingLeft: 10, paddingRight: 16, marginTop: 12 }}><Image source={HEAD[tierOf(k.step ?? 0)]} style={{ width: 62, height: 62, borderRadius: 18 }} fadeDuration={0} /><View style={{ flex: 1 }}><T w="b" size={18} c={news.length ? c.ink : t.ink}>{news.length ? `${news[0].name} came for you` : 'Friends'}</T><T size={15} c={news.length ? c.ink : t.sub}>{news.length ? 'Tap to see how it went' : o ? (o.groups.length ? `${o.groups.length === 1 ? o.groups[0].name : `${o.groups.length} groups`}. ${o.wins} won, ${o.losses} lost.` : 'Start a group or join one') : 'Compare ranks, copy splits, settle it with a fight'}</T></View><Icon name="next" c={news.length ? c.ink : t.sub} /></Tap>;
}

/** The way in from the top of Today, with a number when somebody started a fight. */
export function FriendsButton() {
  const ink = '#FFFFFF', bg = '#101114';
  const nav = useNavigation<Nav>(), n = useNews().length, inIt = useApp((s) => !!s.online); if (!serverOn) return null;
  // It says what it is until you are in.
  return <Tap label={n ? `Friends, ${n} new` : 'Friends'} onPress={() => nav.navigate('Friends')} style={{ minWidth: 48, height: 48, borderRadius: 24, backgroundColor: bg, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: inIt ? 11 : 15 }}><Icon name="friends" c={ink} size={25} />{!inIt && <T w="b" size={16} c={ink}>Friends</T>}{n > 0 && <View style={{ position: 'absolute', right: -3, top: -3, minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 5, backgroundColor: PLATE.red, borderWidth: 2, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}><T w="b" size={12} c="#FFFFFF" style={{ lineHeight: 16 }}>{n}</T></View>}</Tap>;
}

/** Making an account: a name, and nothing else. */
export function Join() {
  // Friends shows this page itself until there is an account, and then there is nowhere to go.
  const nav = useNavigation<Nav>(), here = useRoute().name, t = useTheme(), k = useRank(), wide = Math.min(useWindowDimensions().width, 600) - 40, [name, setName] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [weights, setWeights] = useState(false), [split, setSplit] = useState(false), ok = /^[A-Za-z0-9_]{3,15}$/.test(name.trim());
  // Google login happens on a page of its own on top of this one.
  const viaGoogle = useApp((s) => !!s.online?.google); useEffect(() => { if (viaGoogle && here === 'Join') nav.replace('Friends'); }, [viaGoogle]); // eslint-disable-line react-hooks/exhaustive-deps
  const go = async () => { setBusy(true); setMsg(''); try { await join(name, { weights, split }); noise('level'); if (here === 'Join') nav.replace('Friends'); } catch (e) { setMsg(why(e)); } setBusy(false); };
  return (
    <Page title="Train with friends" onBack={() => nav.goBack()}>
      <View style={{ borderRadius: 26, overflow: 'hidden' }}><Stage step={k.step ?? 0} w={wide} h={Math.min(300, wide * 0.8)} /></View>
      <T size={17} style={{ marginTop: 14 }}>Your friends can see your rank and your workouts. You can see theirs, and start a fight. No email and no password.</T>
      <GoogleBtn bg={t.ink} c={t.bg} style={{ marginTop: 16 }} />
      {googleOn && <T size={15} c={t.sub} style={{ marginTop: 8 }}>Google brings everything back when you change phones.</T>}
      <H>{googleOn ? 'Or join without Google' : 'Your name'}</H>
      <Field label="Your name" value={name} onChangeText={(v) => { setName(v.replace(/\s/g, '_')); setMsg(''); }} maxLength={15} placeholder="iron_ihsan" autoCapitalize="none" autoCorrect={false} />
      <T size={15} c={t.sub} style={{ marginTop: 8 }}>3 to 15 letters, numbers or underscores. Your real name is not needed.</T>
      <H>Do you want to show these too?</H>
      <Switch first label="Show friends the weights I lift" on={weights} onPress={() => setWeights(!weights)} />
      <Switch label="Let friends see and copy my split" on={split} onPress={() => setSplit(!split)} />
      <T size={15} c={t.sub} style={{ marginTop: 8 }}>Both are off unless you turn them on. You can change this any time.</T>
      <Note text={msg} />
      <Btn title={busy ? 'One moment' : 'Join'} {...(googleOn ? {} : { bg: t.ink, c: t.bg })} disabled={!ok || busy} style={{ marginTop: 16 }} onPress={go} />
      <Btn title="I have a recovery code" h={50} style={{ marginTop: 10 }} onPress={() => nav.navigate('Recover')} />
      <H>What friends see</H>
      {['Your rank, streak, medals and fights', 'Your last eight workouts, what you trained this week and which lifts are going up', 'The weights you lift and your split, only if you turn them on'].map((q) => <View key={q} style={{ flexDirection: 'row', gap: 12, paddingVertical: 6 }}><Icon name="check" size={20} w={3} c={t.green} /><T style={{ flex: 1 }}>{q}</T></View>)}
      {['Your body weight, age, food, notes and photos. Those are never shown to anyone.'].map((q) => <View key={q} style={{ flexDirection: 'row', gap: 12, paddingVertical: 6 }}><Icon name="close" size={20} w={3} c={t.red} /><T style={{ flex: 1 }}>{q}</T></View>)}
      <T size={15} c={t.sub} style={{ marginTop: 10 }}>Only people in a group with you can see it. Joining also turns on an online backup, locked so that only you can open it. You can delete all of it whenever you like.</T>
      <Btn title="Privacy policy" h={48} style={{ marginTop: 12 }} onPress={() => nav.navigate('Legal', { doc: 'privacy' })} />
    </Page>
  );
}

/** Whether the phone may say that someone started a fight. The phone's own permission has the last word. */
function useAlerts() {
  const on = useApp((s) => s.online?.alerts !== false), chosen = useApp((s) => s.online?.alerts !== undefined), [may, setMay] = useState<Leave | null>(null);
  useEffect(() => { if (canAlert) void leave().then(setMay); }, []);
  const turn = async (to: boolean) => { if (to && may !== 'yes') { const ok = await askLeave(); setMay(ok ? 'yes' : 'no'); setAlerts(true); return; } setAlerts(to); };
  return { on: on && may === 'yes', blocked: on && chosen && may === 'no', ask: !chosen && may === 'ask', turn };
}
function AlertSwitch() {
  const t = useTheme(), a = useAlerts(); if (!canAlert) return null;
  return <><Switch label="Tell me when someone fights me" on={a.on} onPress={() => void a.turn(!a.on)} />{a.blocked && <View style={{ marginBottom: 8 }}><T size={15} c={t.sub}>Notifications are off for Topset in your phone's settings.</T><Btn title="Open phone settings" h={44} style={{ marginTop: 8 }} onPress={() => void Linking.openSettings()} /></View>}</>;
}
function AlertOffer() {
  const t = useTheme(), a = useAlerts(); if (!canAlert || !a.ask) return null;
  return <View style={{ backgroundColor: t.panel, borderRadius: 18, padding: 16, marginTop: 14 }}><T w="b" size={17}>Want to know when someone fights you?</T><T size={15} c={t.sub} style={{ marginTop: 2, marginBottom: 12 }}>Topset looks every few hours and stays quiet at night.</T><View style={{ flexDirection: 'row', gap: 10 }}><Btn title="Tell me" h={46} bg={t.ink} c={t.bg} style={{ flex: 1 }} onPress={() => void a.turn(true)} /><Btn title="No thanks" h={46} style={{ flex: 1 }} onPress={() => void a.turn(false)} /></View></View>;
}

/** Getting an account and everything in it back on a new phone. */
export function Recover() {
  const nav = useNavigation<Nav>(), t = useTheme(), [code, setCode] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [w, setW] = useState<Waiting | null>(null), mine = useApp((s) => (s.example ? 0 : s.sessions.length));
  const look = async () => { setBusy(true); setMsg(''); try { setW(await find(code)); } catch (e) { setMsg(e instanceof Error ? e.message : why(e)); } setBusy(false); };
  const go = (text: string | null) => { if (!w) return; comeBack(w, text); noise('level'); nav.popToTop(); nav.navigate('Friends'); };
  const each = (b: Waiting['now'], label: string, main?: boolean) => b && <Btn key={label} title={`${label}: ${b.n} ${b.n === 1 ? 'workout' : 'workouts'}`} bg={main ? t.ink : undefined} c={main ? t.bg : undefined} style={{ marginTop: 10 }} onPress={() => go(b.text)} />;
  return (
    <Page title="Get it all back" onBack={() => nav.goBack()}>
      {!w ? <><T style={{ marginBottom: 14 }}>Type the recovery code you wrote down. It brings back your name, your groups and every workout.</T>
        <Field label="Recovery code" value={code} onChangeText={(v) => { setCode(v); setMsg(''); }} placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX" autoCapitalize="characters" autoCorrect={false} multiline maxLength={60} />
        <Note text={msg} /><Btn title={busy ? 'Looking' : 'Find it'} bg={t.ink} c={t.bg} disabled={busy || code.replace(/[^A-Za-z0-9]/g, '').length < 28} style={{ marginTop: 14 }} onPress={look} />
        <T size={15} c={t.sub} style={{ marginTop: 14 }}>Nobody can look a code up or reset it, not even the person who made Topset. That is what keeps your backup private.</T></>
        : <><T w="x" size={44}>Hi {w.online.name}</T><T style={{ marginTop: 4 }}>{w.now || w.old ? `Pick what to put on this phone.${mine ? ` It replaces the ${mine} ${mine === 1 ? 'workout' : 'workouts'} here now.` : ''}` : 'There is no backup for this account yet.'}</T>
          {each(w.now, `Backup from ${ago(w.now?.at ?? '')}`, true)}{w.old && w.old.n !== w.now?.n && each(w.old, `The one before, ${ago(w.old.at)}`, !w.now)}
          <Btn title={mine ? `Keep the ${mine} on this phone` : 'Only sign in'} style={{ marginTop: 10 }} onPress={() => go(null)} /></>}
    </Page>
  );
}
/** The recovery code, with a push to put it somewhere safe. */
function CodeCard() {
  const t = useTheme(), key = useApp((s) => s.online!.key), noted = useApp((s) => !!s.online!.noted), [seen, setSeen] = useState(false), [ok, setOk] = useState(false);
  const f = noted ? { bg: t.panel, ink: t.ink } : { bg: FIELD.yellow.bg, ink: '#101114' };
  return <View style={{ backgroundColor: f.bg, borderRadius: 22, padding: 16, marginTop: 14 }}><T w="b" size={19} c={f.ink}>{noted ? 'Your recovery code' : 'Save your recovery code'}</T><T c={f.ink} style={{ marginTop: 2 }}>{noted ? 'It brings your account back on another phone.' : 'It is the only way back into your account if you lose this phone. Nobody can reset it.'}</T>
    {seen && <T w="x" size={30} c={f.ink} selectable style={{ marginTop: 12, letterSpacing: 1 }}>{pretty(key)}</T>}
    {!noted && googleOn && <><GoogleBtn title="Keep it safe with Google" h={52} bg={f.ink} c="#FFFFFF" style={{ marginTop: 12 }} /><T w="b" size={16} c={f.ink} style={{ marginTop: 14 }}>Or save the code yourself</T></>}
    <View style={{ flexDirection: 'row', gap: 8, marginTop: googleOn && !noted ? 8 : 12 }}><Btn title={seen ? 'Hide' : 'Show it'} h={48} bg={noted || !googleOn ? f.ink : 'rgba(20,21,26,0.12)'} c={noted ? t.bg : googleOn ? f.ink : '#FFFFFF'} style={{ flex: 1 }} onPress={() => setSeen(!seen)} /><Btn title={ok ? 'Copied' : 'Copy it'} h={48} bg={noted || !googleOn ? f.ink : 'rgba(20,21,26,0.12)'} c={noted ? t.bg : googleOn ? f.ink : '#FFFFFF'} style={{ flex: 1 }} onPress={async () => { await Clipboard.setStringAsync(`Topset recovery code: ${pretty(key)}`).catch(() => {}); setOk(true); setTimeout(() => setOk(false), 2000); }} /></View>
    {!noted && <Btn title="I saved it" h={48} bg="transparent" c={f.ink} style={{ marginTop: 4 }} onPress={() => set((s) => (s.online ? { online: { ...s.online, noted: true } } : {}))} />}
    {!noted && <T size={14} c={f.ink}>Keep it private. A note to yourself or a password manager works well.</T>}
  </View>;
}

export function Friends() {
  const nav = useNavigation<Nav>(), t = useTheme(), o = useApp((s) => s.online), k = useRank(), news = useNews(), here = useIsFocused();
  const [at, setAt] = useState<string | null>(null), [rows, setRows] = useState<Record<string, Mate[]>>({}), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [sheet, setSheet] = useState<'new' | 'join' | 'more' | 'past' | 'name' | 'bye' | null>(null), [text, setText] = useState(''), [play, setPlay] = useState<Bout | null>(null), [past, setPast] = useState<Bout[] | null>(null), [told, setTold] = useState('');
  const group = o?.groups.find((g) => g.id === at) ?? o?.groups[0], list = group ? rows[group.id] : undefined;
  const load = useCallback(async (id: string) => { try { const r = await boardOf(id); setRows((q) => ({ ...q, [id]: r })); setMsg(''); } catch (e) { setMsg(why(e)); } }, []);
  useEffect(() => { if (here && group) void load(group.id); }, [here, group?.id, load]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!o) return <Join />;
  const act = async (f: () => Promise<void>) => { if (busy) return; setBusy(true); setTold(''); try { await f(); setSheet(null); setText(''); } catch (e) { setTold(why(e)); } setBusy(false); };
  const invite = async () => { if (!group) return; const r = await shareWords(`Join my gym group on Topset. The code is ${group.code}\n\nGet the app here, it is free: ${SITE}\nThen open Friends and tap Join a group.`).catch(() => null); if (r === 'copied') setMsg('The invite is copied. Paste it to your friends.'); };
  const c = lookOf(k.step), open = (s: typeof sheet) => { setTold(''); setText(s === 'name' ? o.name : ''); setSheet(s); };
  return (
    <Page title="Friends" onBack={() => nav.goBack()} right={<Tap label="Your account" onPress={() => open('more')} style={{ width: 48, alignItems: 'center' }}><Icon name="gear" /></Tap>}>
      {news.map((b) => { const f = LOOK[tierOf(b.theirs)]; return <Tap key={b.id} label={`${b.name} came for you. See the fight`} onPress={() => setPlay(b)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 10, backgroundColor: f.bg, borderRadius: 22, padding: 12, marginBottom: 10 }}><Form step={b.theirs} size={70} /><View style={{ flex: 1 }}><T w="x" size={30} c={f.ink}>{b.name} came for you</T><T c={f.ink}>Tap to see how it went</T></View><Icon name="play" c={f.ink} /></Tap>; })}
      <Tap label={`${o.name}, ${k.step === null ? 'no rank yet' : rankName(k.step)}. See your profile`} onPress={() => nav.navigate('Friend', { id: o.id, name: o.name })} style={{ backgroundColor: c.bg, borderRadius: 26, height: 150, overflow: 'hidden', paddingLeft: 132, paddingRight: 14, justifyContent: 'center', alignItems: 'stretch' }}><Rays step={k.step} at={0.6} /><View style={{ position: 'absolute', left: 4, bottom: 2 }}><Form step={k.step ?? 0} size={124} /></View><T w="x" size={o.name.length > 10 ? 32 : 40} c={c.ink} numberOfLines={1}>{o.name}</T><T w="b" size={17} c={c.ink}>{k.step === null ? 'No rank yet' : rankName(k.step)}</T><T c={c.ink}>{o.wins} won, {o.losses} lost</T></Tap>
      {!o.noted && <CodeCard />}
      {o.groups.length > 0 ? <>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, marginTop: 18 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>{o.groups.map((g) => { const on = g.id === group?.id; return <Tap key={g.id} role="radio" on={on} label={g.name} onPress={() => setAt(g.id)} style={{ paddingHorizontal: 16, borderRadius: 22, backgroundColor: on ? t.ink : t.panel }}><T w="s" c={on ? t.bg : t.ink}>{g.name}</T></Tap>; })}<Tap label="New group or join one" onPress={() => open('join')} style={{ width: 46, borderRadius: 23, backgroundColor: t.panel, alignItems: 'center' }}><Icon name="plus" /></Tap></ScrollView>
        <H right={<T c={t.sub}>{new Date().toLocaleDateString('en-CA', { month: 'long' })}</T>}>{group!.name}</H>
        {!list && !msg && <ActivityIndicator color={t.ink} style={{ marginVertical: 30 }} />}
        {list?.map((m, i) => { const q = lookOf(m.step); return <Tap key={m.id} label={`${i + 1}. ${m.name}, ${rankName(m.step)}, ${m.points} points`} onPress={() => nav.navigate('Friend', { id: m.id, name: m.name })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, justifyContent: 'flex-start', paddingVertical: 7, borderTopWidth: i ? 1 : 0, borderColor: t.line }}>
          <T w="x" size={30} style={{ width: 30 }} center c={i < 3 ? t.ink : t.sub}>{i + 1}</T><Image source={HEAD[tierOf(m.step)]} style={{ width: 62, height: 62, borderRadius: 18 }} fadeDuration={0} />
          <View style={{ flex: 1 }}><T w="b" size={18} numberOfLines={1}>{m.name}{m.me ? ' (you)' : ''}</T><T size={15} c={t.sub}>{rankName(m.step)}{m.streak > 1 ? `, ${m.streak} week streak` : ''}</T></View><View style={{ alignItems: 'flex-end' }}><T w="x" size={34}>{m.points}</T><T size={13} c={t.sub}>points</T></View></Tap>; })}
        <Note text={msg} />
        {list && list.length < 2 && <T c={t.sub} style={{ marginTop: 10 }}>Just you so far. Send the code around.</T>}
        <Btn title="Invite friends" icon="out" bg={PLATE.blue} style={{ marginTop: 16 }} onPress={invite} />
        <T size={15} c={t.sub} center style={{ marginTop: 8 }}>Or give them this code: <T w="b" size={17} selectable>{group!.code}</T></T>
        <T size={15} c={t.sub} style={{ marginTop: 16 }}>Points start over each month. 10 for a workout, 1 for every hard set, 5 for beating a best and 15 for a full week.</T>
        <Btn title={group!.mine && group!.size > 1 ? 'Leave this group. The next person takes over' : 'Leave this group'} h={48} style={{ marginTop: 12 }} onPress={() => act(async () => { await leaveGroup(group!.id); setAt(null); })} />
      </> : <View style={{ marginTop: 46 }}><View style={{ alignItems: 'center' }}><Crew who="hundo" mood="cheer" size={150} /></View><T w="b" size={20} center style={{ marginTop: 8 }}>Start a group for your friends</T><T c={t.sub} center style={{ marginBottom: 14 }}>You get a code to share. Everyone with it lands on the same board.</T><Btn title="New group" icon="plus" bg={t.ink} c={t.bg} onPress={() => open('new')} /><Btn title="Join a group" style={{ marginTop: 10 }} onPress={() => open('join')} /></View>}
      <Btn title="Past fights" icon="repeat" h={52} style={{ marginTop: 10 }} onPress={async () => { open('past'); try { setPast(await pastFights()); } catch (e) { setTold(why(e)); } }} />
      {o.groups.length > 0 && <AlertOffer />}

      <Sheet open={sheet === 'new' || sheet === 'join'} onClose={() => setSheet(null)} title={sheet === 'new' ? 'New group' : 'Join a group'}><Field key={sheet} label={sheet === 'new' ? 'Group name' : 'Group code'} value={text} onChangeText={(v) => { setText(v); setTold(''); }} maxLength={24} placeholder={sheet === 'new' ? 'Gym rats of Scarborough' : 'Six letters and numbers'} autoCapitalize={sheet === 'new' ? 'sentences' : 'characters'} autoCorrect={false} /><Note text={told} />
        <Btn title={busy ? 'One moment' : sheet === 'new' ? 'Make it' : 'Join'} bg={t.ink} c={t.bg} disabled={busy || text.trim().length < 2} style={{ marginTop: 12 }} onPress={() => act(async () => { const g = sheet === 'new' ? await newGroup(text) : await joinGroup(text); if (g) setAt(g.id); noise('level'); })} /><Btn title={sheet === 'new' ? 'I have a code' : 'Make a new group instead'} h={50} style={{ marginTop: 8 }} onPress={() => open(sheet === 'new' ? 'join' : 'new')} /></Sheet>
      <Sheet open={sheet === 'past'} onClose={() => setSheet(null)} title="Past fights">{!past && !told && <ActivityIndicator color={t.ink} />}<Note text={told} />{past?.length === 0 && <T c={t.sub}>None yet. Open a friend and tap Fight.</T>}{past?.map((b, i) => <Tap key={b.id} label={`${b.won ? 'Won' : 'Lost'} against ${b.name}. Watch it again`} onPress={() => { setSheet(null); setTimeout(() => setPlay(b), 350); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: i ? 1 : 0, borderColor: t.line, minHeight: 60 }}><Badge step={b.theirs} size={46} /><View style={{ flex: 1 }}><T w="b" size={17}>{b.won ? 'Beat' : 'Lost to'} {b.name}</T><T size={15} c={t.sub}>{ago(b.at)}</T></View><Icon name="play" size={20} c={t.sub} /></Tap>)}</Sheet>
      <Sheet open={sheet === 'more'} onClose={() => setSheet(null)} title={o.name}>
        <Switch first label="Friends see my weights" on={o.show.weights} onPress={() => setShow({ weights: !o.show.weights })} /><Switch label="Friends can see and copy my split" on={o.show.split} onPress={() => setShow({ split: !o.show.split })} /><Switch label="Friends can start fights with me" on={o.show.fights} onPress={() => setShow({ fights: !o.show.fights })} /><AlertSwitch />
        {o.google ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 }}><Icon name="check" size={22} w={3.4} c={t.green} /><T w="b" size={17} style={{ flex: 1 }}>Google login is on</T></View> : <GoogleBtn title="Add Google login" h={50} style={{ marginTop: 12 }} first={() => setSheet(null)} />}
        {o.noted && <CodeCard />}
        <Btn title="Change my name" h={50} style={{ marginTop: 12 }} onPress={() => open('name')} /><Btn title="Sign out or delete" h={50} c={t.red} style={{ marginTop: 8 }} onPress={() => open('bye')} /></Sheet>
      <Sheet open={sheet === 'name'} onClose={() => setSheet(null)} title="Change my name"><Field label="Your name" value={text} onChangeText={(v) => { setText(v.replace(/\s/g, '_')); setTold(''); }} maxLength={15} autoCapitalize="none" autoCorrect={false} /><Note text={told} /><Btn title={busy ? 'One moment' : 'Save'} bg={t.ink} c={t.bg} disabled={busy || !/^[A-Za-z0-9_]{3,15}$/.test(text)} style={{ marginTop: 12 }} onPress={() => act(() => rename(text))} /></Sheet>
      <Sheet open={sheet === 'bye'} onClose={() => setSheet(null)} title="Sign out or delete"><T>Your workouts stay on this phone either way.</T><Note text={told} /><Btn title="Sign out on this phone" style={{ marginTop: 14 }} onPress={() => { if (!o.noted) { setTold('Save your recovery code first. Without it there is no way back in.'); return; } setSheet(null); signOut(); nav.goBack(); }} /><T size={15} c={t.sub} style={{ marginTop: 6 }}>{o.google ? 'You can come back with Google.' : 'You can come back with your recovery code.'}</T><Btn title={busy ? 'Deleting' : 'Delete my account for good'} bg={PLATE.red} disabled={busy} style={{ marginTop: 16 }} onPress={() => act(async () => { await deleteAll(); nav.goBack(); })} /><T size={15} c={t.sub} style={{ marginTop: 6 }}>Removes your name, your profile, your fights and your online backup from the server right away.</T></Sheet>
      {play && <Show q={fightScene(play, o.name, news.some((n) => n.id === play.id))} onClose={() => { seenNews(play.id); setPlay(null); }} />}
    </Page>
  );
}

const Big = ({ n, label, c }: { n: string | number; label: string; c: string }) => <View style={{ flex: 1, alignItems: 'center' }}><T w="x" size={36} c={c} numberOfLines={1}>{n}</T><T size={13} c={c} center>{label}</T></View>;
/** Someone's profile. Your own shows exactly what friends get to see. */
export function FriendScreen() {
  const nav = useNavigation<Nav>(), t = useTheme(), ins = useSafeAreaInsets(), top = useTop(), win = useWindowDimensions(), { id, name } = useRoute<RouteProp<Routes, 'Friend'>>().params, o = useApp((s) => s.online);
  const [d, setD] = useState<{ who: Friend; card: Card | null } | null>(null), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [play, setPlay] = useState<Bout | null>(null), [copy, setCopy] = useState(false), [open, setOpen] = useState<number | null>(null), [said, setSaid] = useState('');
  const load = useCallback(async () => { try { const r = await friendOf(id); setD(r.who.me ? { ...r, card: myCard() } : r); setMsg(''); } catch (e) { setMsg(why(e)); } }, [id]);
  useEffect(() => { void load(); }, [load]);
  const w = d?.who, card = d?.card, c = lookOf(w?.step ?? null), me = !!w?.me, wide = Math.min(win.width, 600), mine = me ? null : myCard(), most = Math.max(1, ...(card?.weeks ?? [1])), sets = card ? Object.entries(card.muscles).sort((a, b) => b[1]! - a[1]!) : [];
  const fight = async () => { setBusy(true); setSaid(''); noise('charge'); try { setPlay(await fightThem(id)); } catch (e) { setSaid(why(e)); } setBusy(false); };
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <TopBar bg={c.sky} c={onSky(w?.step ?? null)} title={top.down ? w?.name ?? name : undefined} />
      <ScrollView {...top.scroll} contentContainerStyle={{ paddingBottom: ins.bottom + 40 }}>
        <View style={{ height: Math.min(win.width * 1.02, win.height * 0.42), backgroundColor: c.sky }}>{w && <Stage step={w.step} w={win.width} h={Math.min(win.width * 1.02, win.height * 0.42)} />}</View>
        <View style={{ backgroundColor: c.bg, overflow: 'hidden', paddingBottom: 18, paddingTop: 8, borderTopWidth: 5, borderColor: '#14151A' }}><Rays step={w?.step ?? null} at={0} /><View style={{ width: '100%', maxWidth: 600, alignSelf: 'center', paddingHorizontal: 20 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>{w && <View style={{ marginLeft: -8 }}><Badge step={w.step} size={92} /></View>}<View style={{ flex: 1 }}><T w="x" size={(w?.name ?? name).length > 11 ? 42 : 56} c={c.ink} numberOfLines={1} accessibilityRole="header">{w?.name ?? name}</T>{w && <T w="b" size={18} c={c.ink}>{card && card.n ? rankName(w.step) : 'No rank yet'}</T>}</View></View>
          {w && <View style={{ flexDirection: 'row', marginTop: 12, backgroundColor: 'rgba(0,0,0,0.14)', borderRadius: 20, paddingVertical: 12 }}><Big n={`${w.wins} to ${w.losses}`} label="fights" c={c.ink} /><Big n={card?.streak ?? w.streak} label="week streak" c={c.ink} /><Big n={card?.n ?? 0} label="workouts" c={c.ink} /><Big n={card?.medals ?? 0} label="medals" c={c.ink} /></View>}
        </View></View>
        <View style={{ paddingHorizontal: 20, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          {!d && !msg && <ActivityIndicator color={t.ink} style={{ marginTop: 40 }} />}<Note text={msg} />{!!msg && <Btn title="Try again" h={48} style={{ marginTop: 10 }} onPress={load} />}
          {me && <T c={t.sub} style={{ marginTop: 14 }}>This is what your friends see. Change it with the gear on the Friends page.</T>}
          {w && !me && <><View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}><Btn title={busy ? 'Here we go' : w.today ? 'Fought today' : 'Fight'} bg={PLATE.red} disabled={busy || w.today || !w.fights} style={{ flex: 1 }} onPress={fight} />{card?.split && <Btn title="Copy split" bg={t.ink} c={t.bg} style={{ flex: 1 }} onPress={() => setCopy(true)} />}</View><T size={15} c={t.sub} style={{ marginTop: 8 }}>{!w.fights ? `${w.name} is not taking fights right now.` : w.won + w.lost ? `Between you two: ${w.won} won, ${w.lost} lost.` : 'Compares your last four weeks: showing up, effort, getting stronger, and strength for your size.'}</T><Note text={said} /></>}
          {card && card.n > 0 && <>
            <H>Trained this week</H>
            {sets.length ? <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: t.panel, borderRadius: 24, paddingVertical: 12, paddingRight: 14 }}><View style={{ flexDirection: 'row' }}><BodyMap side="front" height={190} base={t.body} fills={Object.fromEntries(sets.map(([m, n]) => [m, n! >= 6 ? PLATE.blue : t.dark ? '#4C64AD' : '#9DB5FF']))} /><View style={{ marginLeft: -22 }}><BodyMap side="back" height={190} base={t.body} fills={Object.fromEntries(sets.map(([m, n]) => [m, n! >= 6 ? PLATE.blue : t.dark ? '#4C64AD' : '#9DB5FF']))} /></View></View><View style={{ flex: 1 }}>{sets.slice(0, 6).map(([m, n]) => <View key={m} style={{ flexDirection: 'row', paddingVertical: 3 }}><T w="s" style={{ flex: 1 }}>{LABEL[m] ?? m}</T><T w="b">{n}</T></View>)}<T size={13} c={t.sub}>sets</T></View></View> : <T c={t.sub}>Nothing yet this week.</T>}
            <H>Last twelve weeks</H>
            <View accessible accessibilityLabel={`Workouts a week: ${card.weeks.join(', ')}`} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 104 }}>{card.weeks.map((n, i) => <View key={i} style={{ flex: 1, alignItems: 'center', gap: 4 }}><T size={13} w="b" c={n ? t.ink : t.sub}>{n}</T><View style={{ alignSelf: 'stretch', height: 6 + (n / most) * 72, borderRadius: 7, backgroundColor: n ? (i === card.weeks.length - 1 ? PLATE.red : t.blue) : t.line }} /></View>)}</View>
            <H>Push, pull and legs</H>
            <AreaTiles areas={AREAS.map(({ id: a, name: n }) => ({ id: a, name: n, step: card.areas[a]?.k ?? null, from: card.areas[a]?.n ?? 'Nothing logged' }))} />
            {mine && mine.lifts.length > 0 && card.lifts.length > 0 && (() => { const both = card.lifts.filter((l) => mine.lifts.some((q) => q.n === l.n)).slice(0, 6); return both.length ? <><H right={<T c={t.sub}>you, then {w?.name}</T>}>Side by side</H>{both.map((l, i) => { const m = mine.lifts.find((q) => q.n === l.n)!; return <View key={l.n} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: i ? 1 : 0, borderColor: t.line, paddingVertical: 8 }}><T w="s" style={{ flex: 1 }}>{l.n}</T><Badge step={m.k ?? 0} size={46} dim={(m.k ?? 0) < (l.k ?? 0)} /><Badge step={l.k ?? 0} size={46} dim={(l.k ?? 0) < (m.k ?? 0)} /></View>; })}</> : null; })()}
            {card.gains.length > 0 && <><H>Getting stronger</H>{card.gains.map((g, i) => <View key={g.n} style={{ flexDirection: 'row', alignItems: 'center', borderTopWidth: i ? 1 : 0, borderColor: t.line, paddingVertical: 9 }}><T w="s" size={17} style={{ flex: 1 }}>{g.n}</T><T w="x" size={28} c={t.green}>+{g.p}%</T></View>)}<T size={14} c={t.sub}>Best of the last six weeks against the three months before.</T></>}
            <H>Best lifts</H>{card.lifts.slice(0, 8).map((l, i) => <View key={l.n} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: i ? 1 : 0, borderColor: t.line, paddingVertical: 6 }}><View style={{ backgroundColor: lookOf(l.k ?? 0).bg, borderRadius: 14 }}><Badge step={l.k ?? 0} size={52} /></View><View style={{ flex: 1 }}><T w="b" size={17}>{l.n}</T><T size={15} c={t.sub}>{rankName(l.k ?? 0)}{l.r ? `, ${l.w ? `${liftText(l.w)} for ` : ''}${l.r}${l.w ? '' : ' reps'}` : ''}</T></View></View>)}
            <H>Lately</H>{card.recent.map((r, i) => { const f = FIELD[r.c], on = open === i; return <Tap key={`${r.t}${i}`} label={`${r.n}, ${ago(r.t)}`} onPress={() => setOpen(on ? null : i)} style={{ borderTopWidth: i ? 1 : 0, borderColor: t.line, paddingVertical: 9, alignItems: 'stretch' }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: f.bg, alignItems: 'center', justifyContent: 'center' }}><T w="x" size={24} c={f.ink}>{(r.n.trim()[0] ?? '?').toUpperCase()}</T></View><View style={{ flex: 1 }}><T w="b" size={17}>{r.n}</T><T size={15} c={t.sub}>{ago(r.t)}, {r.s} sets, {r.m} min</T></View><Icon name={on ? 'up' : 'down'} size={18} c={t.sub} /></View>{on && <View style={{ paddingLeft: 56, paddingTop: 6 }}>{r.l.map((l, j) => <T key={j} size={15}>{l.s} × {l.n}{l.r ? `, best ${l.w ? `${liftText(l.w)} × ` : ''}${l.r}` : ''}</T>)}</View>}</Tap>; })}
            {card.split && <><H>{me ? 'Your split' : 'Their split'}</H><SplitLook q={card.split} />{!me && <Btn title="Copy this split" bg={t.ink} c={t.bg} style={{ marginTop: 12 }} onPress={() => setCopy(true)} />}</>}
          </>}
          {card && !card.n && <T c={t.sub} style={{ marginTop: 20 }}>No workouts yet.</T>}
        </View>
      </ScrollView>
      <ActiveBar inset={ins.bottom} />
      <Sheet open={copy} onClose={() => setCopy(false)} title="Copy their split">{card?.split && <SaveSplit q={card.split} by={w?.name} onDone={() => { setCopy(false); nav.navigate('Split'); }} />}</Sheet>
      {play && o && <Show q={fightScene(play, o.name)} onClose={() => { setPlay(null); void load(); }} />}
    </View>
  );
}
const LABEL: Record<string, string> = MUSCLE_LABEL;
