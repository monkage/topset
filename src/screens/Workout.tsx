import { barNow, lift, liftText, LU, unlift } from '../units';
import { useNavigation } from '@react-navigation/native';
import { useKeepAwake } from 'expo-keep-awake';
import { Crew } from '../crew/Crew';
import { noise } from '../sound';
import { missed } from '../words';
import { NewBest, type Best } from '../NewBest';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { QUIET, discardWorkout, elapsed, finishWorkout, patchActive, pauseWorkout, resumeWorkout, setSets, swapActive } from '../actions';
import { BY_ID } from '../data/exercises';
import { afterSet, bestMax, historyOf, nextSet, oneRepMax, perHand, platesPerSide, repsText, suggest, swapsFor, tuned, warmups, type Left } from '../engine';
import { cheer, thump } from '../lib/haptic';
import { cancelRest, scheduleRest } from '../lib/rest';
import type { Nav } from '../nav';
import { patchWorkout, tagOf, useApp } from '../store';
import { FIELD, useTheme, type Field } from '../theme';
import { Bar, Btn, Burst, Choice, Icon, Plates, Sheet, Stepper, Pop, T, Tap, amount, clock, shortDate, useNow } from '../ui';
import { DemoStage } from './DemoStage';
import { JumpRow, TuneSheet } from './Tune';
import { ExRow, H, PrepRow, Roof } from './shared';

function Awake() { useKeepAwake(); return null; }

export function Workout() {
  const nav = useNavigation<Nav>(); const t = useTheme(); const ins = useSafeAreaInsets(); const win = useWindowDimensions();
  const a = useApp((s) => s.active), settings = useApp((s) => s.settings), sessions = useApp((s) => s.sessions), clips = useApp((s) => s.clips), links = useApp((s) => s.links), notes = useApp((s) => s.notes), workouts = useApp((s) => s.workouts), showClock = useApp((s) => s.showClock);
  const [sheet, setSheet] = useState<'swap' | 'form' | 'list' | 'end' | 'tune' | null>(null);
  const [edit, setEdit] = useState<number | null>(null);
  const [always, setAlways] = useState(false), swapped = useRef(false); // one swap each time the list opens, even on a double tap
  const [flash, setFlash] = useState(''), [pop, setPop] = useState(0), [won, setWon] = useState<Best | null>(null);
  const now = useNow(!!a, 250);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const at = a ? Math.min(a.at, a.items.length - 1) : 0;
  const item = a?.items[at];
  const place = a?.place ?? 'gym', xid = item?.ex ?? 'db-bench';
  const x = useMemo(() => tuned(BY_ID[xid], settings, place), [xid, settings, place]);
  const sug = useMemo(() => suggest(x, sessions, settings, place), [x, sessions, settings, place]);
  const tip = useMemo(() => nextSet(x, item?.sets ?? [], sug, settings, place), [x, item?.sets, sug, settings, place]);
  const [w, setW] = useState(tip.w), [r, setR] = useState(tip.r), [left, setLeft] = useState<Left>(1);
  const count = item?.sets.length ?? 0;
  useEffect(() => { setW(tip.w); setR(tip.r); setLeft(1); setEdit(null); }, [x.id, at, count, sug.lo, sug.hi]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { scroll.current?.scrollTo({ y: 0, animated: false }); }, [at]);

  useEffect(() => nav.addListener('blur', () => setSheet(null)), [nav]);
  const restLeft = a?.restEnd ? Math.ceil((a.restEnd - now) / 1000) : 0;
  const rang = useRef(0);
  useEffect(() => { if (a?.restEnd && restLeft <= 0 && rang.current !== a.restEnd) { rang.current = a.restEnd; cheer(); noise('bell'); patchActive({ restEnd: 0 }); } }, [restLeft, a?.restEnd]);
  if (!a || !item) return <View style={{ flex: 1, backgroundColor: t.bg }} />;

  const tag = tagOf(a, workouts), f = FIELD[tag.color];
  const past = historyOf(x.id, sessions).slice(-1)[0];
  const mate = item.pair ? a.items[at + 1] : a.items[at - 1]?.pair ? a.items[at - 1] : undefined;
  const isDone = count >= item.target;
  const nextUp = a.items.findIndex((q, i) => i > at && q.sets.length < q.target);
  // Whether this exercise is on the workout's own list, so a swap can be kept for next time.
  const own = workouts.find((k) => k.id === a.day), listed = !!own?.slots.some((q) => q.ex === x.id);
  const swapTo = (ex: string) => { if (swapped.current) return; swapped.current = true; swapActive(at, ex); if (always && own && listed && !own.slots.some((q) => q.ex === ex)) patchWorkout(own.id, { slots: own.slots.map((q) => (q.ex === x.id ? { ...q, ex } : q)) }); setSheet(null); };
  const restTime = x.size === 'big' ? settings.rest : Math.min(settings.rest, 90);
  const setRest = (sec: number) => { patchActive({ restEnd: sec > 0 ? Date.now() + sec * 1000 : 0, restFor: Math.max(sec, a.restEnd ? a.restFor ?? 0 : 0) }); if (sec > 0) scheduleRest(sec, `${x.name}, ${w ? liftText(w) : 'next set'}`); else cancelRest(); };
  const go = (i: number) => { setFlash(''); patchActive({ at: i }); };

  const log = () => {
    Keyboard.dismiss();
    const s = { w: x.kind === 'weight' ? w : 0, r, left };
    if (edit !== null) { setSets(at, item.sets.map((q, i) => (i === edit ? s : q))); setEdit(null); setW(tip.w); setR(tip.r); return; }
    const before = Math.max(bestMax(x.id, sessions), ...item.sets.filter((q) => q.w).map(oneRepMax), 0);
    const pb = x.kind === 'weight' && bestMax(x.id, sessions) > 0 && oneRepMax(s) > before * 1.002;
    thump(); if (!pb) noise('pop'); if (pb) { cheer(); setPop((n) => n + 1); setWon({ n: Date.now(), name: x.name, set: amount(x.kind, w, r), up: Math.round(oneRepMax(s) - before) }); }
    setFlash(pb ? 'Best set yet on this lift.' : x.kind !== 'time' && r < sug.lo && count > 0 ? missed(`${x.id}${count}`) : '');
    const sets = [...item.sets, s];
    setSets(at, sets);
    const to = afterSet(a.items.map((q, i) => (i === at ? { ...q, sets } : q)), at);
    if (to.rest) setRest(restTime); else setRest(0);
    if (to.at !== at) patchActive({ at: to.at });
  };
  const finish = () => { setSheet(null); const id = finishWorkout(); if (id) nav.replace('Done', { id }); else nav.popToTop(); };
  const plates = x.gear === 'barbell' || x.gear === 'smith' ? platesPerSide(lift(w), x.gear === 'barbell' ? barNow() : 0) : x.gear === 'plates' ? platesPerSide(lift(w), 0) : null;
  const warm = count === 0 ? warmups(x, w) : [];
  const off = !!a.pausedAt, sets = a.items.reduce((n, q) => n + q.sets.length, 0), all = a.items.reduce((n, q) => n + q.target, 0);
  const h = count ? Math.max(120, Math.min(170, win.height * 0.19)) : Math.max(130, Math.min(200, win.height * 0.2));
  const unit = x.kind === 'time' ? 'sec' : 'reps';

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ backgroundColor: f.bg, paddingTop: ins.top }}>
        <Roof bg={f.bg} c={f.ink} />
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 }}>
          <Tap label="Leave the workout running and look around" onPress={() => nav.popToTop()} style={{ flexDirection: 'row', alignItems: 'center', gap: 2, width: 92 }}><Icon name="back" c={f.ink} /><T w="b" size={16} c={f.ink}>Home</T></Tap>
          <Tap label="See the whole workout" onPress={() => setSheet('list')} style={{ flex: 1, alignItems: 'center' }}><T w="b" size={16} c={f.ink} numberOfLines={1}>{tag.name}</T><T size={14} c={f.ink}>{showClock ? clock(elapsed(a, now)) : `${sets} of ${all} sets`}</T></Tap>
          <Tap label={off ? 'Carry on' : 'Pause'} onPress={() => (off ? resumeWorkout() : pauseWorkout())} style={{ width: 44, alignItems: 'center' }}><Icon name={off ? 'play' : 'pause'} c={f.ink} w={3.2} /></Tap>
          <Tap onPress={() => setSheet('end')} style={{ width: 62, alignItems: 'flex-end', paddingRight: 8 }}><T w="b" size={16} c={f.ink}>Finish</T></Tap>
        </View>
        <View style={{ flexDirection: 'row', gap: 4, paddingHorizontal: 14 }}>
          {a.items.map((q, i) => <Tap key={i} label={`Go to ${BY_ID[q.ex].name}`} onPress={() => go(i)} style={{ flex: 1, minHeight: 30 }}><Bar value={q.sets.length / q.target} h={i === at ? 10 : 6} color={f.worked} bg={f.body} /></Tap>)}
        </View>
      </View>
      {off ? <Paused auto={!!a.auto} sets={sets} left={a.restLeft ?? 0} time={clock(elapsed(a, now))} f={f} bottom={ins.bottom} onDrop={() => { if (sets) setSheet('end'); else { discardWorkout(); nav.popToTop(); } }} /> : <><Awake />
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 20 }}>
        <DemoStage id={x.id} clip={clips[x.id]} links={links[x.id]} h={h} bg={f.bg} ink={f.ink} base={f.body} />
        <View style={{ paddingHorizontal: 20, paddingTop: 14, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <T w="x" size={36} accessibilityRole="header">{x.name}</T>
              <Tap label={`${item.target} sets of ${repsText(sug)}. Change the reps`} onPress={() => setSheet('tune')} style={{ alignSelf: 'flex-start', minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 8 }}><T w="b" size={16}>{item.target} sets of {repsText(sug)}{x.kind === 'time' ? ' seconds' : ''}</T><Icon name="pencil" size={16} c={t.sub} /></Tap>
            </View>
            <Tap onPress={() => setSheet('form')} style={{ paddingHorizontal: 10 }}><T w="s" c={t.blue}>Form</T></Tap>
            <Tap onPress={() => { setAlways(false); swapped.current = false; setSheet('swap'); }} style={{ paddingLeft: 10 }}><T w="s" c={t.blue}>Swap</T></Tap>
          </View>
          {mate && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 }}><Icon name="link" size={18} c={t.green} /><T w="s" size={15} c={t.green}>Superset with {BY_ID[mate.ex].name.toLowerCase()}. Rest after both.</T></View>}
          {!!notes[x.id]?.trim() && <T size={15} style={{ marginTop: 10, backgroundColor: t.panel, borderRadius: 10, padding: 12 }}>{notes[x.id].trim()}</T>}
          {at === 0 && count === 0 && <View style={{ marginTop: 12 }}><PrepRow id={a.day} /></View>}
          <Tap disabled={!past} keep label="See every past session of this exercise" onPress={() => nav.navigate('Exercise', { id: x.id })} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
            <Icon name="clock" size={18} c={t.sub} /><T size={15} c={t.sub} style={{ flex: 1 }}>{past ? `${shortDate(past.t)}: ${past.sets.map((q) => amount(x.kind, q.w, q.r)).join(', ')}` : 'First time doing this one'}</T>{past && <Icon name="next" size={18} c={t.sub} />}
          </Tap>
          {item.sets.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
              {item.sets.map((q, i) => (
                <Pop key={i}><Tap label={`Edit set ${i + 1}, ${amount(x.kind, q.w, q.r)}`} onPress={() => { setEdit(i); setW(q.w); setR(q.r); setLeft(q.left); }} style={{ backgroundColor: edit === i ? t.ink : t.panel, borderRadius: 10, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                  <Icon name="check" size={16} c={edit === i ? t.bg : t.green} w={3.2} /><T w="b" size={16} c={edit === i ? t.bg : t.ink}>{amount(x.kind, q.w, q.r)}</T>
                </Tap></Pop>
              ))}
            </View>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6, marginBottom: 6, minHeight: 44 }}>
            <Burst fire={pop} />
            {edit === null && count === 0 && (sug.dir === 'up' || sug.dir === 'down') && <Icon name={sug.dir} c={sug.dir === 'up' ? t.green : t.red} w={3} />}
            <T size={16} style={{ flex: 1 }}>{edit !== null ? `Fix set ${edit + 1}, then save.` : flash ? <><T w="b" c={t.green}>{flash} </T>{isDone ? '' : tip.note}</> : isDone ? 'All sets done. Move on, or squeeze in one more.' : tip.note}</T>
          </View>
          {count === 0 && sug.next && !a.items.some((q) => q.ex === sug.next) && <Btn title={`Switch to ${BY_ID[sug.next].name.toLowerCase()}`} icon="up" h={48} style={{ marginBottom: 14 }} onPress={() => swapActive(at, sug.next!)} />}
          <View style={{ flexDirection: 'row', gap: 16 }}>
            {x.kind === 'weight' && <Stepper type signs label="Weight" unit={perHand(x) ? `${LU()} each` : LU()} value={lift(w)} step={x.step} min={0} onChange={(n) => setW(unlift(n))} />}
            <Stepper label={x.kind === 'time' ? 'Seconds' : 'Reps'} unit={unit} value={r} step={x.kind === 'time' ? 5 : 1} min={1} max={300} type onChange={setR} />
          </View>
          {x.kind === 'weight' && <JumpRow id={x.id} value={x.step} />}
          {plates && plates.length > 0 && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14 }}><Plates side={plates} /><T size={15} c={t.sub} style={{ flex: 1 }}>{plates.join(' + ')} on each side{x.gear === 'barbell' ? `, with a ${barNow()} ${LU()} bar` : ', not counting the machine'}</T></View>}
          {warm.length > 0 && <T size={15} c={t.sub} style={{ marginTop: 12 }}>Warm up first: {warm.map((q) => `${liftText(q.w)} for ${q.r}`).join(', then ')}.</T>}
          {x.kind === 'weight' && (
            <View style={{ marginTop: 16 }}>
              <T w="s" size={15} style={{ marginBottom: 6 }}>How many more could you have done?</T>
              <Choice<Left> value={left} onChange={setLeft} options={[{ v: 0, t: 'None' }, { v: 1, t: '1 or 2' }, { v: 3, t: '3 or more' }]} />
            </View>
          )}
          {at === 0 && count > 0 && <View style={{ marginTop: 18 }}><PrepRow id={a.day} /></View>}
          {edit !== null && <Btn title="Delete this set" h={46} icon="trash" style={{ marginTop: 12 }} onPress={() => { setSets(at, item.sets.filter((_, i) => i !== edit)); setEdit(null); }} />}
        </View>
      </ScrollView>
      <View style={{ paddingBottom: ins.bottom + 10, borderTopWidth: restLeft > 0 ? 0 : 1, borderColor: t.line }}>
        {restLeft > 0 && (
          <View style={{ height: 64 }}><View style={{ position: 'absolute', left: 0, right: 0 }}><Bar value={restLeft / Math.max(a.restFor ?? restTime, restLeft)} h={64} radius={0} color={f.restFill} bg={f.restBg} /></View>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, height: 64 }}>
            <T w="x" size={44} c="#FFFFFF" style={{ width: 88 }}>{clock(restLeft)}</T>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}><T w="s" size={16} c="#FFFFFF">Rest</T>{win.width >= 390 && <Crew who="bumper" mood="drink" color="yellow" on="dark" size={56} />}</View>
            <Tap label="15 seconds less" onPress={() => setRest(restLeft - 15)} style={{ width: 52, alignItems: 'center' }}><T w="b" size={18} c="#FFFFFF">−15</T></Tap>
            <Tap label="15 seconds more" onPress={() => setRest(restLeft + 15)} style={{ width: 52, alignItems: 'center' }}><T w="b" size={18} c="#FFFFFF">+15</T></Tap>
            <Tap onPress={() => setRest(0)} style={{ width: 52, alignItems: 'flex-end' }}><T w="b" size={18} c="#FFFFFF">Skip</T></Tap>
          </View></View>
        )}
        <View style={{ paddingHorizontal: 20, paddingTop: 10, flexDirection: 'row', gap: 10, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          {edit !== null
            ? <><Btn title="Cancel" onPress={() => { setEdit(null); setW(tip.w); setR(tip.r); setLeft(1); }} /><Btn style={{ flex: 1 }} title={`Save set ${edit + 1}`} bg={f.bg} c={f.ink} onPress={log} /></>
            : isDone
              ? <><Btn title="Add set" onPress={log} /><Btn style={{ flex: 1 }} title={nextUp >= 0 ? 'Next exercise' : 'Finish workout'} bg={f.bg} c={f.ink} onPress={() => (nextUp >= 0 ? go(nextUp) : a.items.every((q) => q.sets.length >= q.target) ? finish() : setSheet('end'))} /></>
              : <Btn style={{ flex: 1 }} title={`Log set ${count + 1}`} bg={f.bg} c={f.ink} onPress={log} />}
        </View>
      </View>

      </>}

      {!off && <NewBest q={won && Date.now() - won.n < 4000 ? won : null} />}
      <TuneSheet id={x.id} open={sheet === 'tune'} onClose={() => setSheet(null)} />
      <Sheet open={sheet === 'swap'} onClose={() => setSheet(null)} title={`Instead of ${x.name.toLowerCase()}`}>
        {listed && <Choice<string> value={always ? 'every' : 'today'} onChange={(v) => setAlways(v === 'every')} style={{ marginBottom: 12 }} options={[{ v: 'today', t: 'Just today' }, { v: 'every', t: 'Every time' }]} />}
        {swapsFor(x, settings, place).filter((y) => !a.items.some((q) => q.ex === y.id)).map((y, i) => {
          const g = suggest(y, sessions, settings, place);
          return <ExRow key={y.id} id={y.id} first={i === 0} onPress={() => swapTo(y.id)} right={y.kind === 'weight' ? <T w="x" size={26}>{liftText(g.w)}</T> : undefined} />;
        })}
      </Sheet>
      <Sheet open={sheet === 'form'} onClose={() => setSheet(null)} title={x.name}>
        {x.cues.map((c) => <View key={c} style={{ flexDirection: 'row', gap: 12, paddingVertical: 8 }}><Icon name="check" c={t.green} size={20} /><T size={17} style={{ flex: 1 }}>{c}</T></View>)}
        <Btn title="Clips, links and notes" icon="film" style={{ marginTop: 14 }} onPress={() => { setSheet(null); nav.navigate('Exercise', { id: x.id }); }} />
      </Sheet>
      <Sheet open={sheet === 'list'} onClose={() => setSheet(null)} title={tag.name}>
        {a.items.map((q, i) => <ExRow key={i} id={q.ex} first={i === 0} sub={q.sets.length ? q.sets.map((k) => amount(BY_ID[q.ex].kind, k.w, k.r)).join(', ') : 'Not started'} onPress={() => { go(i); setSheet(null); }} right={<T w="x" size={26} c={q.sets.length >= q.target ? t.green : t.ink}>{q.sets.length}/{q.target}</T>} />)}
        <View style={{ marginTop: 14 }}><PrepRow id={a.day} /></View>
        <Btn title="Past workouts" icon="clock" style={{ marginTop: 12 }} onPress={() => { setSheet(null); nav.navigate('History'); }} />
      </Sheet>
      <Sheet open={sheet === 'end'} onClose={() => setSheet(null)} title="Finish this workout?">
        <T style={{ marginBottom: 4 }}>{sets ? `${a.items.filter((q) => q.sets.length >= q.target).length} of ${a.items.length} exercises are complete. Every set you logged is kept.` : 'You have not logged a set yet. If this was started by accident, throw it away and nothing is saved.'}</T>
        <H>Exercises</H>
        {a.items.map((q, i) => <Tap key={i} onPress={() => { go(i); setSheet(null); }} style={{ flexDirection: 'row', alignItems: 'center', borderTopWidth: i ? 1 : 0, borderColor: t.line, minHeight: 48 }}><T style={{ flex: 1 }}>{BY_ID[q.ex].name}</T><T w="b" c={q.sets.length >= q.target ? t.green : t.sub}>{q.sets.length} of {q.target}</T></Tap>)}
        <Btn title="Finish and save" bg={f.bg} c={f.ink} style={{ marginTop: 18 }} disabled={!a.items.some((q) => q.sets.length)} onPress={finish} />
        <Btn title="Throw it away" c={t.red} style={{ marginTop: 10 }} onPress={() => { setSheet(null); discardWorkout(); nav.popToTop(); }} />
      </Sheet>
    </View>
  );
}

/** Everything stops here: clock, rest timer and alerts. */
function Paused({ auto, sets, left, time, f, bottom, onDrop }: { auto: boolean; sets: number; left: number; time: string; f: Field; bottom: number; onDrop: () => void }) {
  const pals = useApp((s) => s.pals), plate = { width: 44, height: 168, borderRadius: 14, backgroundColor: f.worked };
  return (
    <View style={{ flex: 1, backgroundColor: f.bg, paddingHorizontal: 20, paddingBottom: bottom + 14 }}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        {pals ? <Crew who="bumper" mood="drink" color={f.bg === FIELD.yellow.bg ? 'blue' : 'yellow'} on={f.ink === '#FFFFFF' ? 'dark' : 'light'} size={236} /> : <Tap label="Carry on" onPress={resumeWorkout} style={{ width: 250, height: 200, alignItems: 'center' }}>
          <View style={{ position: 'absolute', left: 0, right: 0, top: 93, height: 14, borderRadius: 7, backgroundColor: f.body }} />
          <Pop style={{ flexDirection: 'row', gap: 34 }}><View style={plate} /><View style={plate} /></Pop>
        </Tap>}
        <T w="x" size={72} c={f.ink} accessibilityRole="header" style={{ marginTop: 14 }}>Paused</T>
        <T w="b" size={18} c={f.ink} center>{auto ? `Nothing happened for ${QUIET} minutes, so it paused itself at ${time}.` : `Stopped at ${time}${left > 1000 ? `, with ${clock(Math.ceil(left / 1000))} of rest left` : ''}.`}</T>
        <T size={16} c={f.ink} center style={{ marginTop: 6 }}>{sets ? `Your ${sets === 1 ? 'set is' : `${sets} sets are`} saved. Close the app if you like.` : 'Started by accident? Throw it away and nothing is saved.'}</T>
      </View>
      <View style={{ width: '100%', maxWidth: 560, alignSelf: 'center', gap: 10 }}>
        <Btn title="Carry on" icon="play" h={64} bg={f.btn} c={f.btnInk} onPress={resumeWorkout} />
        <Btn title={sets ? 'Finish or throw away' : 'Throw it away'} h={52} bg={f.body} c={f.ink} onPress={onDrop} />
      </View>
    </View>
  );
}
