import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Crew } from './crew/Crew';
import { noise } from './sound';
import { T } from './ui';

export interface Best { n: number; name: string; set: string; up: number }
/** Drops in from the top for a new best, then gets out of the way. Taps go straight through it. */
export function NewBest({ q }: { q: Best | null }) {
  const top = useSafeAreaInsets().top, still = useReducedMotion(), k = useSharedValue(0), n = q?.n;
  useEffect(() => { if (!n) return; noise('crit'); k.value = 0; k.value = still ? 1 : withSpring(1, { damping: 22, stiffness: 240, mass: 1 }); const h = setTimeout(() => { k.value = still ? 0 : withTiming(0, { duration: 260 }); }, 2600); return () => clearTimeout(h); }, [n, still, k]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: -(190 + top) * (1 - k.value) }] }));
  if (!q) return null;
  return (
    <Animated.View pointerEvents="none" accessibilityLiveRegion="polite" style={[{ position: 'absolute', left: 12, right: 12, top: top + 6, zIndex: 20, maxWidth: 560, alignSelf: 'center' }, st]}>
      <View style={{ backgroundColor: '#2B1E06', borderRadius: 26, borderWidth: 3, borderColor: '#FFC61A', flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingHorizontal: 14 }}>
        <Crew key={q.n} who="hundo" mood="lift" on="dark" size={104} />
        <View style={{ flex: 1 }}><T w="x" size={40} c="#FFC61A">New best</T><T w="b" size={18} c="#FFFFFF">{q.set}</T><T size={15} c="#FFFFFF" numberOfLines={1}>{q.name}</T></View>
      </View>
    </Animated.View>
  );
}
