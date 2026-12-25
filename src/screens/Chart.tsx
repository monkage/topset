import React, { useId, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, Line as L, LinearGradient, Path, Rect, Stop, Text as SvgT } from 'react-native-svg';
import { tick } from '../lib/haptic';
import { F, PLATE, useTheme } from '../theme';
import { T, shortDate } from '../ui';

type P = { t: number; v: number };
/** Gentle curve that never overshoots the points. */
function curve(p: [number, number][]) { let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [x, y] = p[i], m = (a + x) / 2; d += `C${m.toFixed(1)} ${b.toFixed(1)} ${m.toFixed(1)} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`; } return d; }
/** One measure over time. Drag across it to read any day. */
export function Line({ points, unit, label, h = 210, color, say, plain }: { points: P[]; unit: string; label: string; h?: number; color?: string; /** The number in words, unit and all. */ say?: (v: number) => string; /** Leaves out the change since the start. */ plain?: boolean }) {
  const t = useTheme(); const [w, setW] = useState(0), [at, setAt] = useState<number | null>(null);
  const vs = points.map((p) => p.v), lo = Math.min(...vs), hi = Math.max(...vs), pad = Math.max((hi - lo) * 0.18, 1), t0 = points[0].t, t1 = points[points.length - 1].t;
  const X = (q: number) => 10 + ((q - t0) / (t1 - t0 || 1)) * (w - 20), Y = (v: number) => 16 + (1 - (v - lo + pad) / (hi - lo + 2 * pad)) * (h - 56);
  const c = color ?? (t.dark ? t.blue : PLATE.blue), i = at ?? points.length - 1, cur = points[i], diff = Math.round((cur.v - points[0].v) * 10) / 10, top = vs.lastIndexOf(hi), xy = points.map((p) => [X(p.t), Y(p.v)] as [number, number]), line = w ? curve(xy) : '';
  const move = (x: number) => { let b = 0; points.forEach((p, k) => { if (Math.abs(X(p.t) - x) < Math.abs(X(points[b].t) - x)) b = k; }); if (b !== at) { tick(); setAt(b); } };
  const id = `g${useId()}`.replace(/\W/g, '');
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} accessible accessibilityLabel={say ? `${label}: ${say(points[0].v)} to ${say(points[points.length - 1].v)}` : `${label}: ${points[0].v} to ${points[points.length - 1].v} ${unit}`}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginBottom: 6 }}><View style={{ flex: 1 }}><T size={15} c={t.sub}>{label}{at !== null ? `, ${shortDate(cur.t)}` : ''}</T><T w="x" size={54}>{say ? say(cur.v) : cur.v}{!say && <T w="s" size={17} c={t.sub}> {unit}</T>}</T></View>{!plain && <T w="b" size={15} style={{ marginBottom: 8 }}>{diff === 0 ? 'No change' : `${diff > 0 ? 'Up' : 'Down'} ${Math.abs(diff)} ${unit}`} since {shortDate(t0)}</T>}</View>
      {w > 0 && <View style={{ height: h }} onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderGrant={(e) => move(e.nativeEvent.locationX)} onResponderMove={(e) => move(e.nativeEvent.locationX)} onResponderRelease={() => setAt(null)} onResponderTerminate={() => setAt(null)}>
        <View pointerEvents="none"><Svg width={w} height={h}>
          <Defs><LinearGradient id={id} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={c} stopOpacity={0.34} /><Stop offset="1" stopColor={c} stopOpacity={0} /></LinearGradient></Defs>
          {[0, 1, 2].map((k) => { const v = lo + ((hi - lo) * k) / 2; return hi === lo && k ? null : <L key={k} x1={0} x2={w} y1={Y(v)} y2={Y(v)} stroke={t.line} strokeWidth={1} strokeDasharray={[2, 6]} />; })}
          <Path d={`${line}L${X(t1)} ${h - 28}L${X(t0)} ${h - 28}z`} fill={`url(#${id})`} /><Path d={line} stroke={c} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          {at === null && xy.length < 24 && xy.map(([x, y], k) => <Circle key={k} cx={x} cy={y} r={3.4} fill={t.bg} stroke={c} strokeWidth={2.4} />)}
          {at === null && hi > lo && top !== points.length - 1 && <SvgT x={Math.min(w - 22, Math.max(22, X(points[top].t)))} y={Y(hi) - 10} textAnchor="middle" fontFamily={F.b} fontSize={14} fill={t.ink}>{say ? say(hi) : hi}</SvgT>}
          {at !== null && <Rect x={X(cur.t) - 1} y={8} width={2} height={h - 36} fill={t.ink} />}
          <Circle cx={X(cur.t)} cy={Y(cur.v)} r={8} fill={c} stroke={t.bg} strokeWidth={3} />
          <SvgT x={2} y={h - 6} fontFamily={F.r} fontSize={14} fill={t.sub}>{shortDate(t0)}</SvgT><SvgT x={w - 2} y={h - 6} textAnchor="end" fontFamily={F.r} fontSize={14} fill={t.sub}>{shortDate(t1)}</SvgT>
        </Svg></View>
      </View>}
    </View>
  );
}
