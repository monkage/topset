import React from 'react';
import { View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';
import { HOME_LABEL, type HomeGear } from './data/exercises';
import { T, Tap } from './ui';

type Shape = [string, string];
const K = '#26282D', W = '#FFFFFF', R = '#DB2A24', B = '#2E6BFF', G = '#0B8A49', D = '#B26A36', S = '#8A909C';
/** Drawn on a 360 by 300 room: x, y, width, height, then the shapes in that box. */
export const THINGS: Record<HomeGear, { box: [number, number, number, number]; art: Shape[] }> = {
  bar: { box: [22, 30, 96, 44], art: [['M4 12h88v9H4z', S], ['M4 12h88v3H4z', '#D7DBE3'], ['M0 6h9v21H0zM87 6h9v21h-9z', K], ['M22 10h14v13H22zM60 10h14v13H60z', K]] },
  bands: { box: [286, 60, 46, 84], art: [['M18 0h10v12H18z', K], ['M23 8c16 14 18 58 0 70C5 66 7 22 23 8zm0 12c-8 14-9 36 0 46 9-10 8-32 0-46z', R]] },
  bed: { box: [192, 136, 160, 92], art: [['M150 8c4 0 7 3 7 7v72h-10V8z', D], ['M4 40h148v28H4z', W], ['M4 44h100c10 0 12 24 0 24H4z', B], ['M108 26h34c6 0 8 16 0 16h-34c-6 0-6-16 0-16z', '#DCE4F5'], ['M2 66h152v10H2zM6 76h8v14H6zM142 76h8v14h-8z', D]] },
  chair: { box: [124, 128, 62, 104], art: [['M10 2h8v98h-8z', D], ['M10 4h34v8H10zM10 22h34v8H10z', D], ['M44 4h8v50h-8z', D], ['M8 50h48v10H8z', R], ['M48 58h8v42h-8z', D]] },
  bench: { box: [20, 196, 118, 50], art: [['M4 6h110v13H4z', K], ['M4 6h110v4H4z', '#55585F'], ['M16 19h8v26h-8zM92 19h8v26h-8zM8 42h24v6H8zM84 42h24v6H84z', S]] },
  backpack: { box: [150, 222, 58, 66], art: [['M22 8c0-10 14-10 14 0v4h-5V9c0-4-4-4-4 0v3h-5z', K], ['M8 24C8 8 50 8 50 24v36c0 3-2 5-5 5H13c-3 0-5-2-5-5z', G], ['M14 36h30v18H14z', '#0A6B39'], ['M14 40h30v3H14z', '#FFC400']] },
  dumbbells: { box: [232, 240, 104, 44], art: [['M20 14h46v7H20z', S], ['M6 4h9v27H6zM15 0h9v35h-9zM62 0h9v35h-9zM71 4h9v27h-9z', K], ['M40 27h40v6H40z', S], ['M28 20h8v22h-8zM36 17h8v27h-8zM76 17h8v27h-8zM84 20h8v22h-8z', B]] },
};
/** Tap things in or out of the room. */
export function Room({ w, have, onTap }: { w: number; have: Record<HomeGear, boolean>; onTap: (k: HomeGear) => void }) {
  const k = w / 360;
  return (
    <View style={{ width: w, height: 300 * k, overflow: 'hidden' }}>
      <Svg width={w} height={300 * k} viewBox="0 0 360 300" style={{ position: 'absolute' }}>
        <Rect x={0} y={0} width={360} height={214} fill="#FFC400" /><Rect x={0} y={214} width={360} height={86} fill="#E3A900" /><Rect x={0} y={208} width={360} height={7} fill="#FFE27A" />
        <Path d="M26 44h88v166H26z" fill="#E3A900" /><Path d="M34 52h72v158H34z" fill="#FFF1CF" /><Path d="M34 52h72v158H34z" fill="#FFB300" opacity={0.35} /><Path d="M94 132h6v14h-6z" fill={K} />
        <Path d="M176 34h84v72h-84z" fill={W} /><Path d="M182 40h34v60h-34zM220 40h34v60h-34z" fill="#8FC4FF" /><Path d="M182 82c12-12 24-12 34 0v18h-34zM220 88c10-14 22-16 34-6v18h-34z" fill={G} />
        <Path d="M150 262h176c8 0 8 26 0 26H150c-8 0-8-26 0-26z" fill="#FF9CC2" opacity={0.55} />
      </Svg>
      {(Object.keys(THINGS) as HomeGear[]).map((g) => { const [x, y, ww, h] = THINGS[g].box, on = have[g]; return (
        <Tap key={g} role="checkbox" on={on} label={HOME_LABEL[g]} onPress={() => onTap(g)} style={{ position: 'absolute', left: x * k, top: y * k, width: ww * k, height: h * k, minHeight: 0 }}>
          <Animated.View key={on ? 'on' : 'off'} entering={on ? ZoomIn.springify().damping(12).stiffness(200) : undefined} style={{ width: ww * k, height: h * k }}>
            <Svg width={ww * k} height={h * k} viewBox={`0 0 ${ww} ${h}`}>{THINGS[g].art.map(([d, c], i) => <Path key={i} d={d} fill={on ? c : '#101114'} opacity={on ? 1 : 0.1} fillRule="evenodd" />)}</Svg>
          </Animated.View>
        </Tap>); })}
    </View>
  );
}
export function GearPic({ g, size }: { g: HomeGear; size: number }) { const [, , w, h] = THINGS[g].box, m = Math.max(w, h); return <Svg width={size} height={size} viewBox={`${(w - m) / 2} ${(h - m) / 2} ${m} ${m}`}>{THINGS[g].art.map(([d, c], i) => <Path key={i} d={d} fill={c} fillRule="evenodd" />)}</Svg>; }
export function GearStrip({ have, onPress, bg, ink }: { have: Record<HomeGear, boolean>; onPress: () => void; bg: string; ink: string }) {
  const l = (Object.keys(THINGS) as HomeGear[]).filter((g) => have[g]);
  return (
    <Tap label={`Your home gear: ${l.map((g) => HOME_LABEL[g]).join(', ') || 'nothing'}. Change it`} onPress={onPress} style={{ backgroundColor: bg, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ flex: 1, flexDirection: 'row', gap: 6 }}>{l.length ? l.slice(0, 6).map((g) => <View key={g} style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}><GearPic g={g} size={32} /></View>) : <T w="b" size={15} c={ink}>Just you and the floor</T>}</View>
      <T w="b" size={15} c={ink}>Change</T>
    </Tap>
  );
}
