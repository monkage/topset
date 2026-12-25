import React, { useEffect, useMemo, useRef } from 'react';
import { ScrollView, View } from 'react-native';
import Svg, { Path, Text as SvgT } from 'react-native-svg';
import { tick } from './lib/haptic';
import { F, PLATE, useTheme } from './theme';
import { T } from './ui';

const GAP = 10;
/** Slide to set a number, like the dial on a scale. */
export function Ruler({ value, onChange, step, unit, span = 40, label, say }: { value: number; onChange: (n: number) => void; step: number; unit: string; span?: number; label: string; /** Another way to write the number, like stone. */ say?: (n: number) => string }) {
  const t = useTheme(); const mid = useRef(value).current, lo = Math.max(1, Math.floor(mid - span)), n = Math.round((span * 2) / step);
  const ref = useRef<React.ComponentRef<typeof ScrollView>>(null), last = useRef(value); const [w, setW] = React.useState(0);
  useEffect(() => { if (w) { const k = setTimeout(() => ref.current?.scrollTo({ x: ((mid - lo) / step) * GAP, animated: false }), 30); return () => clearTimeout(k); } }, [w, mid, lo, step]);
  const per = Math.round(1 / step);
  const { small, large, marks } = useMemo(() => { let a = '', b = ''; const m: number[] = []; for (let i = 0; i <= n; i++) { const x = i * GAP + 1; if (i % per === 0) { b += `M${x} 0V34`; m.push(i); } else a += `M${x} 0V18`; } return { small: a, large: b, marks: m }; }, [n, per]);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} accessible accessibilityRole="adjustable" accessibilityLabel={`${label}, ${say ? say(value) : `${value} ${unit}`}`} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => onChange(Math.round((value + (e.nativeEvent.actionName === 'increment' ? step : -step)) * 10) / 10)}>
      <T w="x" size={84} center>{say ? say(value) : value.toFixed(step < 1 ? 1 : 0)}{!say && <T w="s" size={20} c={t.sub}> {unit}</T>}</T>
      <View style={{ height: 74, marginTop: 6 }}>
        {w > 0 && <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} snapToInterval={GAP} decelerationRate="fast" scrollEventThrottle={16} contentContainerStyle={{ paddingHorizontal: w / 2 }}
          onScroll={(e) => { const v = Math.round((lo + Math.max(0, Math.min(n, Math.round(e.nativeEvent.contentOffset.x / GAP))) * step) * 10) / 10; if (v !== last.current) { last.current = v; tick(); onChange(v); } }}>
          <Svg width={n * GAP + 2} height={70}><Path d={small} stroke={t.line} strokeWidth={2} /><Path d={large} stroke={t.sub} strokeWidth={2.5} />{marks.map((i) => <SvgT key={i} x={i * GAP + 1} y={60} textAnchor="middle" fontFamily={F.x} fontSize={20} fill={t.sub}>{Math.round(lo + i * step)}</SvgT>)}</Svg>
        </ScrollView>}
        <View pointerEvents="none" style={{ position: 'absolute', left: w / 2 - 2, top: -4, width: 4, height: 46, borderRadius: 2, backgroundColor: PLATE.red }} />
      </View>
    </View>
  );
}
