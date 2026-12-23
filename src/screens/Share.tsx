import React, { useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Svg, { Rect, Text as S } from 'react-native-svg';
import { BY_ID } from '../data/exercises';
import { lasted, oneRepMax, perHand, type Session } from '../engine';
import { canShareImage, shareImage } from '../lib/files';
import { tagOf, useApp } from '../store';
import { F, FIELD, PLATE, useTheme } from '../theme';
import { Btn, Sheet, T } from '../ui';

const PL: Record<number, [string, number]> = { 45: [PLATE.blue, 1], 35: [PLATE.yellow, 0.86], 25: [PLATE.green, 0.72], 10: ['#E4E7EC', 0.54], 5: [PLATE.red, 0.44], 2.5: ['#AEB4BF', 0.34], 1.25: ['#AEB4BF', 0.28] };
/** A poster of one workout, sized for a story or a chat. Drawn as one picture so it can be saved as an image. */
export function ShareSheet({ s, open, onClose }: { s: Session; open: boolean; onClose: () => void }) {
  const t = useTheme(), ref = useRef<Svg>(null), w = Math.min(useWindowDimensions().width - 40, 380), list = useApp((q) => q.workouts), tag = tagOf(s, list), f = FIELD[tag.color], [msg, setMsg] = useState('');
  const sets = s.items.reduce((n, i) => n + i.sets.length, 0), lb = Math.round(s.items.reduce((n, i) => n + i.sets.reduce((a, q) => a + q.w * q.r * (BY_ID[i.ex] && perHand(BY_ID[i.ex]) ? 2 : 1), 0), 0)), min = Math.max(1, Math.round(lasted(s) / 60000));
  const best = s.items.filter((i) => BY_ID[i.ex]?.kind === 'weight' && i.sets.length).map((i) => ({ n: BY_ID[i.ex].name, q: i.sets.reduce((a, b) => (oneRepMax(b) > oneRepMax(a) ? b : a)) })).sort((a, b) => oneRepMax(b.q) - oneRepMax(a.q)).slice(0, 4);
  const side = [45, 35, 25, 10, 5].slice(0, Math.min(5, 2 + Math.floor(sets / 6))), name = tag.name.length > 16 ? `${tag.name.slice(0, 15)}.` : tag.name, big = Math.min(104, 640 / Math.max(4, name.length));
  const out = () => ref.current?.toDataURL((png) => { shareImage(png.replace(/\s/g, ''), `topset-${new Date(s.start).toLocaleDateString('en-CA')}.png`).catch(() => setMsg('The picture could not be shared. A screenshot works too.')); }, { width: 1080, height: 1350 });
  const Txt = (p: { x: number; y: number; z: number; w?: keyof typeof F; c?: string; a?: 'start' | 'end'; children: string }) => <S x={p.x} y={p.y} fontSize={p.z} fontFamily={F[p.w ?? 'b']} fill={p.c ?? f.ink} textAnchor={p.a ?? 'start'}>{p.children}</S>;
  return (
    <Sheet open={open} onClose={onClose} title="Share this workout">
      <View style={{ alignItems: 'center' }} accessible accessibilityLabel={`${tag.name}, ${sets} sets, ${lb} pounds, ${min} minutes`}>
        <Svg ref={ref} width={w} height={w * 1.25} viewBox="0 0 360 450">
          <Rect x={0} y={0} width={360} height={450} fill={f.bg} />
          <Txt x={24} y={44} z={15}>{new Date(s.start).toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' })}</Txt>
          <Txt x={22} y={48 + big * 0.86} z={big} w="x">{name}</Txt>
          <Rect x={10} y={188} width={340} height={9} rx={4.5} fill={f.body} /><Rect x={112} y={189} width={136} height={7} fill={f.ink} opacity={0.9} />
          {[0, 1].map((r) => side.slice(0, 5).map((p, i) => { const [c, k] = PL[p], h = 104 * k; return <Rect key={`${r}${i}`} x={r ? 262 + i * 17 : 83 - i * 17} y={192.5 - h / 2} width={15} height={h} rx={5} fill={c} stroke={f.ink} strokeWidth={2} />; }))}
          <Rect x={102} y={172} width={8} height={41} rx={3} fill={f.ink} /><Rect x={250} y={172} width={8} height={41} rx={3} fill={f.ink} />
          {([[`${sets}`, sets === 1 ? 'set' : 'sets', 24], [lb.toLocaleString('en-CA'), 'lb lifted', 110], [`${min}`, min === 1 ? 'minute' : 'minutes', 262]] as [string, string, number][]).map(([a, b, x]) => <React.Fragment key={b}><Txt x={x} y={286} z={46} w="x">{a}</Txt><Txt x={x} y={304} z={14}>{b}</Txt></React.Fragment>)}
          {best.map((q, i) => <React.Fragment key={q.n}><Txt x={24} y={338 + i * 22} z={15} w="s">{q.n}</Txt><Txt x={336} y={338 + i * 22} z={15} a="end">{`${q.q.w} lb × ${q.q.r}`}</Txt></React.Fragment>)}
          <Txt x={24} y={434} z={18} w="x">Topset</Txt>
        </Svg>
      </View>
      {canShareImage ? <Btn title="Share picture" icon="out" bg={t.ink} c={t.bg} h={60} style={{ marginTop: 16 }} onPress={out} /> : <T c={t.sub} center style={{ marginTop: 14 }}>The installed app shares this as a picture. Here, take a screenshot.</T>}
      {!!msg && <T style={{ marginTop: 10 }}>{msg}</T>}
    </Sheet>
  );
}
