import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { portion, type Pick } from '../food';
import { hasCamera, Scanner } from '../lib/camera';
import { cheer } from '../lib/haptic';
import { lookup, remember } from '../lib/lookup';
import { Roof } from './shared';
import type { Nav, Routes } from '../nav';
import { useTheme } from '../theme';
import { Btn, Icon, Sheet, Stepper, T, Tap } from '../ui';
import { Field } from './Edit';
import { addFood, Portion } from './FoodParts';

const SAMPLE: Pick = portion({ name: 'Example granola bar', kcal: 0, p: 0, per: [420, 10, 62, 15] }, 40);
export function Scan() {
  const nav = useNavigation<Nav>(); const t = useTheme(); const ins = useSafeAreaInsets(); const { day, meal } = useRoute<RouteProp<Routes, 'Scan'>>().params;
  const [food, setFood] = useState<Pick | null>(null), [busy, setBusy] = useState(false), [miss, setMiss] = useState<{ code: string; why: string } | null>(null), [typed, setTyped] = useState(''), [open, setOpen] = useState(false);
  const [name, setName] = useState(''), [g, setG] = useState(40), [kcal, setKcal] = useState(150), [p, setP] = useState(5);
  const k = useSharedValue(0); useEffect(() => { k.value = withRepeat(withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.quad) }), -1, true); }, [k]);
  const line = useAnimatedStyle(() => ({ transform: [{ translateY: k.value * 128 }] }));
  const find = async (code: string) => {
    if (busy) return; setBusy(true); setOpen(false);
    const r = await lookup(code); setBusy(false);
    if ('food' in r) { cheer(); setFood(r.food); } else { setName(''); setMiss({ code, why: r.miss === 'offline' ? 'The food database could not be reached. You can type the label in, and this barcode will work from now on.' : r.miss === 'empty' ? 'This one is listed without calories. Type the label in once and it is saved for next time.' : 'This one is not listed yet. Type the label in once and it is saved for next time.' }); }
  };
  return (
    <View style={{ flex: 1, backgroundColor: '#101114' }}>
      <Roof bg="transparent" c="#FFFFFF" />
      <View style={{ flex: 1 }}>
        <Scanner paused={busy || !!food || !!miss || open} onCode={find} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: '34%', alignItems: 'center' }}>
          <View style={{ width: 280, height: 150, borderRadius: 24, borderWidth: 4, borderColor: '#FFFFFF', padding: 9 }}><Animated.View style={[{ height: 4, borderRadius: 2, backgroundColor: '#FFC400' }, line]} /></View>
          <T w="b" size={18} c="#FFFFFF" style={{ marginTop: 14 }}>{busy ? 'Looking it up' : 'Fit the barcode in the box'}</T>
        </View>
        <View style={{ position: 'absolute', top: ins.top + 6, left: 8 }}><Tap label="Back" onPress={() => nav.goBack()} style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.45)' }}><Icon name="close" c="#FFFFFF" /></Tap></View>
      </View>
      <View style={{ backgroundColor: t.bg, padding: 20, paddingBottom: ins.bottom + 16, borderTopLeftRadius: 24, borderTopRightRadius: 24, gap: 10 }}>
        {!hasCamera && <Btn title="Show me an example" bg={t.ink} c={t.bg} onPress={() => setFood(SAMPLE)} />}
        <Btn title="Type the number instead" onPress={() => { setTyped(''); setOpen(true); }} />
        <T size={14} c={t.sub} center>Products come from Open Food Facts, a free database that anyone can add to. Check the numbers against the label.</T>
      </View>
      <Sheet open={open} onClose={() => setOpen(false)} title="Barcode number"><Field label="Barcode number" value={typed} onChangeText={(v) => setTyped(v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={14} placeholder="The digits under the bars" /><Btn title="Look it up" bg={t.ink} c={t.bg} disabled={typed.length < 8} style={{ marginTop: 14 }} onPress={() => find(typed)} /></Sheet>
      <Sheet open={!!miss} onClose={() => setMiss(null)} title="Add it from the label">
        <T style={{ marginBottom: 14 }}>{miss?.why}</T><Field label="Food name" value={name} onChangeText={setName} placeholder="Name" maxLength={48} />
        <T c={t.sub} center style={{ marginTop: 16 }}>One serving weighs</T><Stepper label="Serving" unit="g" value={g} step={5} min={5} max={1000} big={44} onChange={setG} />
        <View style={{ flexDirection: 'row', gap: 16, marginTop: 12 }}><Stepper label="Calories" unit="kcal" value={kcal} step={10} max={2000} big={44} onChange={setKcal} /><Stepper label="Protein" unit="g" value={p} step={1} max={200} big={44} onChange={setP} /></View>
        <Btn title="Save and add" bg={t.ink} c={t.bg} disabled={!name.trim()} style={{ marginTop: 18 }} onPress={() => { const x: Pick = { name: name.trim(), g, kcal, p, per: [Math.round((kcal / g) * 100), Math.round((p / g) * 1000) / 10, 0, 0] }; if (miss) remember(miss.code, x); addFood(day, meal, x); setMiss(null); nav.goBack(); }} />
      </Sheet>
      <Portion food={food} meal={meal} onClose={() => setFood(null)} onAdd={(x, m) => { addFood(day, m, x); setFood(null); nav.goBack(); }} />
    </View>
  );
}
