import { heap, lift, LU, luWord } from '../units';
import * as Clipboard from 'expo-clipboard';
import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, useWindowDimensions, View } from 'react-native';
import { bodyBack } from 'react-native-body-highlighter/dist/assets/bodyBack';
import { bodyFront } from 'react-native-body-highlighter/dist/assets/bodyFront';
import { BY_ID, MUSCLE_LABEL } from '../data/exercises';
import { bestMax, lasted, oneRepMax, perHand, weekStreak, type Session } from '../engine';
import { Paper } from '../form/Show';
import { photoOnce, shareImage } from '../lib/files';
import { rankNow, useWho } from './Ranks';
import { tagOf, useApp } from '../store';
import { FIELD, useTheme } from '../theme';
import { Btn, Choice, Sheet, T } from '../ui';
import { shade } from './shared';

type Style = 'rank' | 'muscles' | 'best' | 'photo';
const LINK = 'https://monkage.github.io/topset/';
type Part = { slug?: string; path?: { left?: string[]; right?: string[]; common?: string[] } };
const paths = (body: Part[], fills: Record<string, string>, base: string) => body.flatMap((p) => [...(p.path?.common ?? []), ...(p.path?.left ?? []), ...(p.path?.right ?? [])].map((d) => [d, fills[p.slug ?? ''] ?? base]));
/** Everything a story picture says about one workout. Only what is drawn is in here. */
function useStory(s: Session) {
  const all = useApp((q) => q.sessions), list = useApp((q) => q.workouts), goal = useApp((q) => q.weekGoal), aims = useApp((q) => q.aims), who = useWho();
  return useMemo(() => {
    const here = all.filter((q) => q.start <= s.start), tag = tagOf(s, list), f = FIELD[tag.color], before = here.filter((q) => q.id !== s.id), k = rankNow(all, who), up = k.ups.find((q) => q.id === s.id), run = weekStreak(here, goal, s.start, aims);
    const lifts = s.items.filter((i) => BY_ID[i.ex]?.kind === 'weight' && i.sets.some((q) => q.w > 0)).map((i) => { const top = i.sets.reduce((a, b) => (oneRepMax(b) > oneRepMax(a) ? b : a)), old = bestMax(i.ex, before); return { n: BY_ID[i.ex].name, w: top.w, r: top.r, fresh: old > 0 && oneRepMax(top) > old * 1.002, m: oneRepMax(top) }; }).sort((a, b) => Number(b.fresh) - Number(a.fresh) || b.m - a.m), b = lifts[0];
    const reps = s.items.flatMap((i) => (BY_ID[i.ex]?.kind === 'reps' ? i.sets.map((q) => ({ n: BY_ID[i.ex].name, r: q.r })) : [])).sort((x, y) => y.r - x.r)[0];
    const fills = shade(s.items.map((i) => i.ex), f.worked, f.helped) as Record<string, string>, worked = [...new Set(s.items.flatMap((i) => BY_ID[i.ex]?.main ?? []))].map((m) => MUSCLE_LABEL[m]);
    return {
      name: tag.name, date: new Date(s.start).toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' }), sets: s.items.reduce((n, i) => n + i.sets.length, 0), min: Math.max(1, Math.round(lasted(s) / 60000)),
      lb: heap(s.items.reduce((n, i) => n + i.sets.reduce((a, q) => a + q.w * q.r * (BY_ID[i.ex] && perHand(BY_ID[i.ex]) ? 2 : 1), 0), 0)), unit: LU(), step: k.step ?? 0, field: { bg: f.bg, ink: f.ink, body: f.body },
      tag: here.length === 1 ? 'First workout' : up && !up.first ? 'Ranked up' : lifts.some((q) => q.fresh) ? 'New best' : run >= 3 ? `${run} weeks in a row` : '', worked: worked.slice(0, 4).join(', '),
      best: b ? { n: b.n, a: `${lift(b.w)}`, u: `${LU()} × ${b.r}`, fresh: b.fresh } : reps ? { n: reps.n, a: `${reps.r}`, u: 'reps', fresh: false } : null, front: paths(bodyFront as Part[], fills, f.body), back: paths(bodyBack as Part[], fills, f.body),
    };
  }, [s, all, list, goal, aims, who]);
}
/** One workout as a picture for a story, in four styles. It is made on the phone and goes only where you send it. */
export function ShareSheet({ s, open, onClose }: { s: Session; open: boolean; onClose: () => void }) { return <Sheet open={open} onClose={onClose} title="Put it on your story">{open && <Story s={s} />}</Sheet>; }
function Story({ s }: { s: Session }) {
  const t = useTheme(), win = useWindowDimensions(), story = useStory(s), [style, setStyle] = useState<Style>('rank'), [photo, setPhoto] = useState<string | null>(null), [jpg, setJpg] = useState<string | null>(null), [msg, setMsg] = useState(''), [copied, setCopied] = useState(false);
  const w = Math.min(win.width - 40, ((win.height * 0.86 - 330) * 9) / 16, 340), q = useMemo(() => ({ ...story, style, ...(photo && style === 'photo' ? { photo } : {}) }), [story, style, photo]);
  const pick = async () => { setMsg(''); try { const p = await photoOnce(); if (p) { setJpg(null); setPhoto(p); } } catch (e) { setMsg(e instanceof Error && /too big/.test(e.message) ? e.message : 'That photo could not be opened.'); } };
  const go = (v: Style) => { if (v === style) return; setStyle(v); setJpg(null); setMsg(''); };
  const bad = useCallback((p: boolean) => { if (p) setPhoto(null); setMsg(p ? 'That kind of photo does not open here. Try a JPEG, or a screenshot of it.' : 'The picture could not be made. A screenshot works too.'); }, []);
  const empty = style === 'photo' && !photo;
  return (
    <View>
      <Choice value={style} onChange={go} options={[{ v: 'rank', t: 'Rank' }, { v: 'muscles', t: 'Muscles' }, { v: 'best', t: 'Best set' }, { v: 'photo', t: 'Photo' }]} />
      <View style={{ alignItems: 'center', marginTop: 14 }} accessible accessibilityRole="image" accessibilityLabel={`${story.name}, ${story.sets} sets, ${story.lb} ${luWord()}, ${story.min} minutes`}><Paper q={q} w={w} onShot={setJpg} onBad={bad} /></View>
      {!!msg && <T w="b" size={16} center style={{ marginTop: 10 }} accessibilityLiveRegion="polite">{msg}</T>}
      {empty ? <Btn title="Choose a photo" icon="camera" bg={t.ink} c={t.bg} style={{ marginTop: 14 }} onPress={pick} /> : jpg ? <Btn title="Share picture" icon="out" bg={t.ink} c={t.bg} style={{ marginTop: 14 }} onPress={() => { shareImage(jpg, `topset-${new Date(s.start).toLocaleDateString('en-CA')}.jpg`).catch(() => setMsg('The picture could not be shared. A screenshot works too.')); }} /> : <View style={{ height: 58, marginTop: 14, justifyContent: 'center' }}><ActivityIndicator color={t.ink} /></View>}
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>{style === 'photo' && photo && <Btn title="Other photo" h={48} style={{ flex: 1 }} onPress={pick} />}<Btn title={copied ? 'Copied' : style === 'photo' && photo ? 'Copy link' : 'Copy link for a sticker'} h={48} style={{ flex: 1 }} onPress={() => { Clipboard.setStringAsync(LINK).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }).catch(() => {}); }} /></View>
    </View>
  );
}
