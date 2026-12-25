import { useNavigation } from '@react-navigation/native';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Crew } from '../crew/Crew';
import { hushMail } from '../lib/alerts';
import { device } from '../lib/device';
import type { Nav } from '../nav';
import { NetError } from '../net';
import { dropFeedback, readFeedback, sendFeedback, serverOn, type Letter } from '../online';
import { noise } from '../sound';
import { useApp } from '../store';
import { FIELD, useTheme } from '../theme';
import { VERSION } from '../UpdatePopup';
import { Btn, Choice, Icon, T, Tap } from '../ui';
import { Field } from './Edit';
import { H, Page } from './shared';

const why = (e: unknown) => (e instanceof NetError ? e.message : 'That did not work. Try again.');
const Oops = ({ text }: { text: string }) => (text ? <View style={{ backgroundColor: FIELD.yellow.bg, borderRadius: 16, padding: 14, marginTop: 12 }}><T w="b" c="#101114" accessibilityLiveRegion="polite">{text}</T></View> : null);
const ASK: Record<Letter['kind'], string> = { broken: 'What did you do, and what happened?', idea: 'What should it do?', good: 'What do you like?', other: '' };

/** Anyone can write to the maker of Topset. No account needed. */
export function FeedbackScreen() {
  const nav = useNavigation<Nav>(), t = useTheme(), [kind, setKind] = useState<Letter['kind']>('broken'), [text, setText] = useState(''), [name, setName] = useState(''), [busy, setBusy] = useState(false), [msg, setMsg] = useState(''), [done, setDone] = useState(false);
  const go = async () => { setBusy(true); setMsg(''); try { await sendFeedback(kind, text, name, VERSION); noise('level'); setDone(true); setText(''); } catch (e) { setMsg(why(e)); } setBusy(false); };
  if (done) return (
    <Page title="Got it" onBack={() => nav.goBack()}>
      <View style={{ alignItems: 'center', marginTop: 40 }}><Crew who="bumper" mood="party" size={190} /></View>
      <T size={19} center style={{ marginTop: 20 }}>Thank you. It goes straight to the person who makes Topset.</T>
      <Btn title="Send another" style={{ marginTop: 26 }} onPress={() => setDone(false)} /><Btn title="Done" bg={t.ink} c={t.bg} style={{ marginTop: 10 }} onPress={() => nav.goBack()} />
    </Page>
  );
  return (
    <Page title="Send feedback" onBack={() => nav.goBack()}>
      <T size={17} style={{ marginBottom: 16 }}>It goes straight to the person who makes Topset. Be honest, that is the point.</T>
      <Choice value={kind} onChange={setKind} options={[{ v: 'broken', t: 'It broke' }, { v: 'idea', t: 'Idea' }, { v: 'good', t: 'I like it' }]} />
      <Field label="Your feedback" value={text} onChangeText={(v) => { setText(v); setMsg(''); }} multiline maxLength={2000} placeholder={ASK[kind]} style={{ height: 180, marginTop: 14 }} />
      <H>Want an answer?</H>
      <Field label="Your name or username" value={name} onChangeText={setName} maxLength={40} placeholder="Name or @username, or leave it empty" autoCorrect={false} />
      <Oops text={msg} />
      <Btn title={busy ? 'Sending' : 'Send'} bg={t.ink} c={t.bg} disabled={busy || text.trim().length < 3} style={{ marginTop: 18 }} onPress={go} />
      <T size={15} c={t.sub} style={{ marginTop: 14 }}>It is anonymous. Your account is not attached, so nobody can tell who wrote it unless you say so. It is sent with this, to help find bugs: Topset {VERSION}, {device()}.</T>
    </Page>
  );
}
/** The way in, for Settings. The keeper sees what came in instead. */
export function FeedbackRow() {
  const nav = useNavigation<Nav>(), mail = useApp((s) => s.online?.mail); if (!serverOn) return null;
  return <>{mail && <Btn title={mail.n ? `Feedback inbox, ${mail.n} new` : 'Feedback inbox'} icon="bell" bg={mail.n ? FIELD.yellow.bg : undefined} c={mail.n ? FIELD.yellow.ink : undefined} onPress={() => nav.navigate('Inbox')} />}{mail && <Btn title="Your numbers" icon="chart" onPress={() => nav.navigate('Numbers')} />}<Btn title="Send feedback" icon="pencil" onPress={() => nav.navigate('Feedback')} /></>;
}

const TAG: Record<Letter['kind'], { t: string; f: (typeof FIELD)['red'] }> = { broken: { t: 'It broke', f: FIELD.red }, idea: { t: 'Idea', f: FIELD.blue }, good: { t: 'I like it', f: FIELD.green }, other: { t: 'Other', f: FIELD.black } };
const when = (at: string) => { const d = Math.floor((Date.now() - new Date(at).getTime()) / 86400000); return !(d >= 1) ? 'today' : d === 1 ? 'yesterday' : d < 14 ? `${d} days ago` : new Date(at).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' }); };
/** Everything people sent, newest first. Only the keeper gets an answer from the server here. */
export function Inbox() {
  const nav = useNavigation<Nav>(), t = useTheme(), [all, setAll] = useState<Letter[] | null>(null), [msg, setMsg] = useState(''), [sure, setSure] = useState<number | null>(null), [only, setOnly] = useState<'all' | Letter['kind']>('all');
  const load = useCallback(async () => { setMsg(''); try { setAll(await readFeedback()); void hushMail(); } catch (e) { setMsg(why(e)); } }, []);
  useEffect(() => { void load(); }, [load]);
  const drop = async (id: number) => { if (sure !== id) { setSure(id); return; } setSure(null); try { await dropFeedback(id); setAll((q) => q && q.filter((x) => x.id !== id)); } catch (e) { setMsg(why(e)); } };
  const show = all?.filter((q) => only === 'all' || q.kind === only) ?? [];
  return (
    <Page title="Feedback" onBack={() => nav.goBack()}>
      {!!all?.length && <Choice value={only} onChange={setOnly} options={[{ v: 'all', t: `All ${all.length}` }, { v: 'broken', t: 'Broke' }, { v: 'idea', t: 'Ideas' }, { v: 'good', t: 'Likes' }]} style={{ marginBottom: 14 }} />}
      {!all && !msg && <ActivityIndicator color={t.ink} style={{ marginTop: 40 }} />}<Oops text={msg} />{!!msg && <Btn title="Try again" style={{ marginTop: 10 }} onPress={load} />}
      {all && !show.length && <View style={{ alignItems: 'center', marginTop: 40 }}><Crew who="bumper" mood="sleep" size={170} /><T c={t.sub} style={{ marginTop: 16 }}>{all.length ? 'Nothing of that kind.' : 'Nothing yet.'}</T></View>}
      {show.map((q) => { const g = TAG[q.kind]; return <View key={q.id} style={{ backgroundColor: t.panel, borderRadius: 22, padding: 16, marginBottom: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ backgroundColor: g.f.bg, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 }}><T w="b" size={14} c={g.f.ink}>{g.t}</T></View>{q.fresh && <View style={{ backgroundColor: FIELD.yellow.bg, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 }}><T w="b" size={14} c="#101114">New</T></View>}<T size={14} c={t.sub} style={{ flex: 1, textAlign: 'right' }}>{when(q.at)}</T></View>
        <T size={18} selectable style={{ marginTop: 10 }}>{q.text}</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}><View style={{ flex: 1 }}>{!!q.name && <T w="b" size={16} selectable>From {q.name}</T>}<T size={14} c={t.sub}>{[q.app && `Topset ${q.app}`, q.phone].filter(Boolean).join(', ')}</T></View><Tap label={sure === q.id ? 'Tap again to delete' : 'Delete'} onPress={() => drop(q.id)} style={{ minWidth: 48, height: 48, alignItems: 'center', paddingHorizontal: 6 }}>{sure === q.id ? <T w="b" size={15} c={t.red}>Delete?</T> : <Icon name="trash" c={t.sub} />}</Tap></View>
      </View>; })}
    </Page>
  );
}
