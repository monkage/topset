import React, { useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bring, cameBack, go, googleOn, link, mailOf, setStep, showGoogle, start, stepNow, type Next } from '../google';
import { NetError } from '../net';
import { noise } from '../sound';
import { useApp } from '../store';
import { useTheme } from '../theme';
import { Btn, Icon, T, Tap } from '../ui';
import { Field } from './Edit';

const why = (e: unknown) => (e instanceof NetError ? e.message : 'That did not work. Try again.');
const when = (at: string) => { const d = Math.floor((Date.now() - new Date(at).getTime()) / 86400000); return !(d >= 1) ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`; };
const count = (n: number) => `${n} ${n === 1 ? 'workout' : 'workouts'}`;

/** The way in. Nothing is drawn when this version has no Google login. */
export function GoogleBtn({ title = 'Continue with Google', ...p }: { title?: string; h?: number; bg?: string; c?: string; disabled?: boolean; style?: React.ComponentProps<typeof Btn>['style']; first?: () => void }) {
  const { first, ...rest } = p; if (!googleOn) return null;
  return <Btn title={title} {...rest} onPress={() => { first?.(); showGoogle(true); }} />;
}

/** Logging in, on top of everything else, so it works before the app is set up and after a browser comes back from Google. */
export function GoogleCover() {
  const t = useTheme(), i = useSafeAreaInsets(), signed = useApp((s) => !!s.online), mine = useApp((s) => (s.example ? 0 : s.sessions.length));
  const [q, show] = useState<Next | null>(stepNow), setQ = (n: Next) => { setStep(n); show(n); }, [msg, setMsg] = useState(cameBack() && !cameBack()!.ok && !stepNow() ? 'Google login did not finish. Try again.' : ''), [busy, setBusy] = useState(false), [name, setName] = useState('');
  const close = () => showGoogle(false), ok = /^[A-Za-z0-9_]{3,15}$/.test(name.trim());
  const run = async (f: () => Promise<Next | null>) => { if (busy) return; setBusy(true); setMsg(''); try { const r = await f(); if (r) { setQ(r); if (r.at === 'linked') noise('level'); } } catch (e) { setMsg(why(e)); } setBusy(false); };
  useEffect(() => { if (cameBack()?.ok && !stepNow()) void run(go); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const sub = BackHandler.addEventListener('hardwareBackPress', () => { close(); return true; }); return () => sub.remove(); }, []);
  const big = { bg: t.ink, c: t.bg, style: { marginTop: 14 } }, H1 = ({ children }: { children: string }) => <T w="x" size={46} accessibilityRole="header" style={{ marginTop: 8, marginBottom: 10 }}>{children}</T>;
  const put = (text: string | null) => { if (q?.at !== 'found') return; setStep({ at: 'linked' }); bring(q.w, text); noise('level'); setQ({ at: 'linked' }); };
  const w = q?.at === 'found' ? q.w : null, mail = mailOf();
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: t.bg, paddingTop: i.top, zIndex: 9 }} accessibilityViewIsModal>
      <View style={{ alignItems: 'flex-end', paddingHorizontal: 6 }}><Tap label="Close" onPress={close} style={{ width: 48, height: 48, alignItems: 'center' }}><Icon name="close" /></Tap></View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: i.bottom + 40, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
        {!q && <><H1>{signed ? 'Add Google login' : 'Log in with Google'}</H1>
          <T size={18}>{signed ? 'Then a new phone needs no code. You log in with Google and everything is there.' : 'Get your account and workouts back, or start a new account.'}</T>
          <View style={{ marginTop: 16 }}>{([['check', 'Topset asks for one thing: its own hidden folder in your Google Drive. Your login is kept there.'], ['close', 'It cannot open your other files, your photos or your email.'], ['close', 'Your Google name and email are never sent to Topset.']] as const).map(([icon, x]) => <View key={x} style={{ flexDirection: 'row', gap: 12, paddingVertical: 7 }}><Icon name={icon} size={20} w={3} c={icon === 'check' ? t.green : t.sub} /><T style={{ flex: 1 }}>{x}</T></View>)}</View>
          <Btn title={busy ? 'One moment' : 'Continue with Google'} h={60} disabled={busy} {...big} onPress={() => void run(go)} />{busy && <ActivityIndicator color={t.ink} style={{ marginTop: 18 }} />}</>}
        {w && <><H1>{`Hi ${w.online.name}`}</H1><T size={18}>{w.now || w.old ? `Pick what to put on this phone.${mine ? ` It replaces the ${count(mine)} here now.` : ''}` : 'You are back. There is no backup for this account yet.'}</T>
          {w.now && <Btn title={w.now.n ? `Bring back ${count(w.now.n)}, saved ${when(w.now.at)}` : 'Bring back my splits and settings'} h={60} {...big} onPress={() => put(w.now!.text)} />}
          {!!w.old?.n && w.old.n !== w.now?.n && <Btn title={`The one before: ${count(w.old.n)}, ${when(w.old.at)}`} h={54} {...(w.now ? { style: { marginTop: 10 } } : big)} onPress={() => put(w.old!.text)} />}
          <Btn title={mine ? `Keep the ${mine} on this phone` : w.now || w.old ? 'Start empty' : 'Carry on'} h={54} style={{ marginTop: 10 }} onPress={() => put(null)} /></>}
        {q?.at === 'name' && <><H1>Pick a name</H1><T size={18} style={{ marginBottom: 14 }}>This Google account is new here. Friends you add will see this name, so your real one is not needed.</T>
          <Field label="Your name" value={name} onChangeText={(v) => { setName(v.replace(/\s/g, '_')); setMsg(''); }} maxLength={15} placeholder="iron_ihsan" autoCapitalize="none" autoCorrect={false} />
          <T size={15} c={t.sub} style={{ marginTop: 8 }}>3 to 15 letters, numbers or underscores.</T>
          <Btn title={busy ? 'One moment' : 'Make my account'} h={60} disabled={!ok || busy} {...big} onPress={() => void run(async () => { await start(name); return { at: 'linked' }; })} />
          <T size={15} c={t.sub} style={{ marginTop: 14 }}>Your workouts are backed up online, locked so that only you can open them. Nobody sees the weights you lift unless you turn that on in Friends.</T></>}
        {q?.at === 'clash' && <><H1>Two accounts</H1><T size={18}>{`This phone is ${q.mine}. This Google account already keeps the login for ${q.theirs}.`}</T>
          <Btn title="Leave both as they are" h={58} {...big} onPress={close} />
          <Btn title={`Keep ${q.mine} in Google instead`} h={54} c={t.red} style={{ marginTop: 10 }} disabled={busy} onPress={() => void run(async () => { await link(); return { at: 'linked' }; })} />
          <T size={15} c={t.sub} style={{ marginTop: 10 }}>{`After that, only its recovery code opens ${q.theirs}. To use ${q.theirs} here, sign out of ${q.mine} first.`}</T></>}
        {q?.at === 'linked' && <><H1>You are logged in</H1><T size={18}>{`On a new phone, install Topset and tap Continue with Google.${mail ? ` Your login is kept in ${mail}.` : ''}`}</T>
          <T size={16} c={t.sub} style={{ marginTop: 10 }}>Anyone who can open your Google account can open this too, so keep that one safe.</T>
          <Btn title="Done" h={60} {...big} onPress={close} /></>}
        {!!msg && <View style={{ backgroundColor: '#FFD21F', borderRadius: 16, padding: 14, marginTop: 14 }}><T w="b" c="#101114" accessibilityLiveRegion="polite">{msg}</T></View>}
      </ScrollView>
    </View>
  );
}
