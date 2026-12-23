import React from 'react';
import { View } from 'react-native';
import { T } from '../ui';

export const hasCamera = false;
export function Scanner(_: { paused: boolean; onCode: (c: string) => void }) {
  return <View style={{ position: 'absolute', left: 0, right: 0, bottom: 14 }}><T c="#FFFFFF" center style={{ paddingHorizontal: 40 }}>The camera turns on in the phone app. Try the example below to see how it works.</T></View>;
}
