import { heap, lift, LU, raw } from '../units';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { LiftLine } from './Ranks';
import React, { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BY_ID, GEAR_LABEL, MUSCLE_LABEL } from '../data/exercises';
import { historyOf, oneRepMax, rangeFor, repsText, suggest, tuned } from '../engine';
import { dropFile, pickClip } from '../lib/files';
import type { Nav, Routes } from '../nav';
import { set, useApp } from '../store';
import { FIELD, PLATE, useTheme } from '../theme';
import { BodyMap, Btn, Icon, LinkTap, LinkTile, Sheet, Stepper, T, Tap, amount, cleanUrl, fillFor, shortDate, siteOf } from '../ui';
import { Line } from './Chart';
import { DemoStage } from './DemoStage';
import { Field } from './Edit';
import { ActiveBar, H, IconTap, TopBar, useTop } from './shared';
import { GoalCard, GoalSheet } from './Goal';
import { TuneSheet } from './Tune';

export function ExerciseScreen() {
  const nav = useNavigation<Nav>(); const { id } = useRoute<RouteProp<Routes, 'Exercise'>>().params;
  const t = useTheme(); const ins = useSafeAreaInsets();
  const sessions = useApp((s) => s.sessions), settings = useApp((s) => s.settings), place = useApp((s) => s.place), clip = useApp((s) => s.clips[id]), clips = useApp((s) => s.clips);
  const x = tuned(BY_ID[id], settings, place), [tune, setTune] = useState(false), [aim, setAim] = useState(false), goal = useApp((s) => s.goals.find((g) => g.ex === id)), head = useTop(290);
  const links = useApp((s) => s.links), note = useApp((s) => s.notes[id] ?? '');
  const mine = links[id] ?? [];
  const [err, setErr] = useState(''), [adding, setAdding] = useState(false), [typed, setTyped] = useState(''), [tidy, setTidy] = useState(false);
  const good = cleanUrl(typed);
  const putLinks = (l: string[]) => set({ links: { ...links, [id]: l } });
  const h = useMemo(() => historyOf(id, sessions), [id, sessions]);
  const g = suggest(x, sessions, settings, place);
  const f = FIELD.blue;
  const fills = useMemo(() => fillFor(x.main, x.also, t.dark ? '#7FA0FF' : PLATE.blue, t.dark ? '#3E58A8' : '#9DB5FF'), [id, t.dark]);
  const put = (c?: typeof clip) => { const n = { ...clips }; if (c) n[id] = c; else delete n[id]; set({ clips: n }); };
  const add = async () => {
    setErr('');
    try { const uri = await pickClip(id); if (uri) { if (clip) dropFile(clip.uri); put({ uri, from: 0, to: 0 }); } } catch { setErr('That video could not be copied. Try an MP4 file.'); }
  };
  const points = h.map((p) => ({ t: p.t, v: x.kind === 'weight' ? heap(Math.max(...p.sets.map(oneRepMax))) : Math.max(...p.sets.map((s) => s.r)) }));
  const top = x.kind === 'weight' && h.length ? raw(Math.max(...h[h.length - 1].sets.map(oneRepMax))) : 0;
  const q = encodeURIComponent(`${x.name} proper form`);
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <TopBar bg={f.bg} c={f.ink} title={head.down ? x.name : undefined} right={id.startsWith('my-') ? <IconTap name="pencil" label="Edit exercise" c={f.ink} onPress={() => nav.navigate('Create', { id })} /> : undefined} />
      <ScrollView {...head.scroll} contentContainerStyle={{ paddingBottom: ins.bottom + 40 }}>
        <DemoStage id={id} clip={clip} h={270} bg={f.bg} ink={f.ink} base={f.body} />
        <View style={{ paddingHorizontal: 20, paddingTop: 18, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          <T w="x" size={44} accessibilityRole="header">{x.name}</T>
          <T c={t.sub} style={{ marginTop: 4 }}>{GEAR_LABEL[x.gear]}</T>
          <View style={{ backgroundColor: t.panel, borderRadius: 16, padding: 16, marginTop: 16, flexDirection: 'row', gap: 16, alignItems: 'center' }}>
            <T w="x" size={52}>{x.kind === 'weight' ? lift(g.w) : g.aim}<T w="s" size={16} c={t.sub}> {x.kind === 'weight' ? LU() : x.kind === 'time' ? 'sec' : 'reps'}</T></T>
            <T size={15} style={{ flex: 1 }}>{g.why}</T>
          </View>
          <Tap label="Change the reps" onPress={() => setTune(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}><T w="s" size={16} style={{ flex: 1 }}>{repsText(rangeFor(x, settings))} {x.kind === 'time' ? 'seconds' : 'reps'} a set</T><T w="s" c={t.blue}>Change</T></Tap>
          <LiftLine ex={id} />
          {goal ? <View style={{ marginTop: 14 }}><GoalCard g={goal} onPress={() => setAim(true)} /></View> : x.kind === 'weight' && <Btn title="Set a goal" icon="star" h={48} style={{ marginTop: 10 }} onPress={() => setAim(true)} />}
          {x.kind === 'weight' && <GoalSheet key={`${id}${goal?.t ?? 0}`} id={id} open={aim} onClose={() => setAim(false)} />}
          <TuneSheet id={id} open={tune} onClose={() => setTune(false)} />
          {x.cues.length > 0 && <H>How to do it</H>}
          {x.cues.map((c) => <View key={c} style={{ flexDirection: 'row', gap: 12, paddingVertical: 7 }}><Icon name="check" c={t.green} size={20} /><T size={17} style={{ flex: 1 }}>{c}</T></View>)}
          <H>Your clip</H>
          {clip ? (
            <>
              <T c={t.sub} style={{ marginBottom: 12 }}>Pick the part to loop. Set the end to 0 to play it all.</T>
              <View style={{ flexDirection: 'row', gap: 16 }}>
                <Stepper label="Start" unit="sec" value={clip.from} step={0.5} max={600} big={44} onChange={(n) => put({ ...clip, from: n })} />
                <Stepper label="End" unit="sec" value={clip.to} step={0.5} max={600} big={44} onChange={(n) => put({ ...clip, to: n })} />
              </View>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}><Btn title="Change" h={48} style={{ flex: 1 }} onPress={add} /><Btn title="Remove" h={48} c={t.red} style={{ flex: 1 }} onPress={() => { dropFile(clip.uri); put(); }} /></View>
            </>
          ) : (
            <><T c={t.sub} style={{ marginBottom: 12 }}>Add a video from your phone and it replaces the drawing. It loops without sound and works offline.</T><Btn title="Add clip" icon="film" onPress={add} /></>
          )}
          {!!err && <T c={t.red} style={{ marginTop: 10 }}>{err}</T>}
          <H right={mine.length ? <Tap onPress={() => setTidy(!tidy)}><T w="s" c={t.blue}>{tidy ? 'Done' : 'Edit'}</T></Tap> : undefined}>Video links</H>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {mine.map((u) => <View key={u}><LinkTile url={u} />{tidy && <Tap label={`Remove the ${siteOf(u).name} link`} onPress={() => putLinks(mine.filter((k) => k !== u))} style={{ alignItems: 'center' }}><T w="s" size={15} c={t.red}>Remove</T></Tap>}</View>)}
            <Tap label="Add a link" onPress={() => { setTyped(''); setAdding(true); }} style={{ alignItems: 'center', gap: 5, width: 76 }}><View style={{ width: 60, height: 60, borderRadius: 18, borderWidth: 2.5, borderStyle: 'dashed', borderColor: t.sub, alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" size={26} c={t.sub} /></View><T size={14} c={t.sub}>Add link</T></Tap>
          </View>
          <LinkTap url={`https://www.youtube.com/results?search_query=${q}`} label="Find a form video on YouTube" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}><T w="s" c={t.blue} style={{ flex: 1 }}>Find a form video on YouTube</T><Icon name="out" size={18} c={t.blue} /></LinkTap>
          <Sheet open={adding} onClose={() => setAdding(false)} title="Add a video link">
            <T c={t.sub} style={{ marginBottom: 12 }}>Paste a link from YouTube, Instagram, TikTok or anywhere else.</T>
            <Field label="Video link" value={typed} onChangeText={setTyped} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="Paste it here" />
            {!!typed.trim() && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14 }}>{good ? <><View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: siteOf(good).color, alignItems: 'center', justifyContent: 'center' }}><Icon name={siteOf(good).icon} c="#FFFFFF" /></View><T w="b">{siteOf(good).name}</T></> : <T c={t.red}>That does not look like a web link.</T>}</View>}
            <Btn title="Save link" bg={t.ink} c={t.bg} disabled={!good} style={{ marginTop: 16 }} onPress={() => { if (good) putLinks([...mine.filter((k) => k !== good), good]); setAdding(false); }} />
          </Sheet>
          <H>Your notes</H>
          <Field label="Notes" multiline value={note} onChangeText={(v) => set((s) => ({ notes: { ...s.notes, [id]: v } }))} placeholder="Seat height, grip, anything to remember" />
          <H>Muscles</H>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <BodyMap side="front" height={200} fills={fills} base={t.body} /><BodyMap side="back" height={200} fills={fills} base={t.body} />
            <View style={{ flex: 1, gap: 10, paddingLeft: 6 }}><View><T w="b" size={15}>Works</T><T size={15}>{x.main.map((m) => MUSCLE_LABEL[m]).join(', ')}</T></View>{x.also.length > 0 && <View><T w="b" size={15}>Helps</T><T size={15} c={t.sub}>{x.also.map((m) => MUSCLE_LABEL[m]).join(', ')}</T></View>}</View>
          </View>
          {top > 0 && <><H>What you could lift</H><View style={{ flexDirection: 'row', backgroundColor: t.panel, borderRadius: 16, paddingVertical: 14 }}>{[5, 8, 10, 12].map((n) => <View key={n} style={{ flex: 1, alignItems: 'center' }}><T w="x" size={32}>{Math.max(x.step, Math.round(top / (1 + (n + 1.5) / 30) / x.step) * x.step)}</T><T size={14} c={t.sub}>{LU()} for {n}</T></View>)}</View><T size={14} c={t.sub} style={{ marginTop: 8 }}>Estimated from your last session, with a rep or two left.</T></>}
          <H>History</H>
          {h.length > 1 && <Line points={points} unit={x.kind === 'weight' ? LU() : x.kind === 'time' ? 'sec' : 'reps'} label={x.kind === 'weight' ? 'Estimated one-rep max' : 'Best set'} />}
          {h.slice(-6).reverse().map((p, i) => <View key={p.t} style={{ flexDirection: 'row', paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderColor: t.line }}><T c={t.sub} style={{ width: 76 }}>{shortDate(p.t)}</T><T w="s" style={{ flex: 1 }}>{p.sets.map((s) => amount(x.kind, s.w, s.r)).join(',  ')}</T></View>)}
          {!h.length && <T c={t.sub}>Your sets show up here after the first workout.</T>}
        </View>
      </ScrollView>
      <ActiveBar inset={ins.bottom} />
    </View>
  );
}
