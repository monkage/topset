import { CameraView, useCameraPermissions } from 'expo-camera';
import React, { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Btn, T } from '../ui';

export const hasCamera = true;
export function Scanner({ paused, onCode }: { paused: boolean; onCode: (c: string) => void }) {
  const [ok, ask] = useCameraPermissions(); const [light, setLight] = useState(false); const busy = useRef(0);
  if (!ok) return null;
  if (!ok.granted) return <View style={{ flex: 1, justifyContent: 'center', padding: 28 }}><T w="x" size={38} c="#FFFFFF" center>Let the camera read barcodes</T><T c="#FFFFFF" center style={{ marginTop: 8, marginBottom: 18 }}>Nothing is recorded. It only looks for the code.</T><Btn title={ok.canAskAgain ? 'Allow camera' : 'Turn it on in phone settings'} disabled={!ok.canAskAgain} bg="#FFFFFF" c="#101114" onPress={ask} /></View>;
  return (
    <>
      <CameraView style={StyleSheet.absoluteFill} facing="back" enableTorch={light} barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
        onBarcodeScanned={paused ? undefined : ({ data }) => { if (Date.now() - busy.current < 1500) return; busy.current = Date.now(); onCode(data); }} />
      <Btn title={light ? 'Light off' : 'Light on'} h={46} bg="rgba(0,0,0,0.55)" c="#FFFFFF" style={{ position: 'absolute', right: 18, bottom: 18 }} onPress={() => setLight(!light)} />
    </>
  );
}
