import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import React from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DOCS, LIST_FIRST, type Doc } from '../data/legal';
import type { Nav, Routes } from '../nav';
import { useTheme } from '../theme';
import { Icon, LinkTap, T, Tap } from '../ui';
import { Page } from './shared';

function LegalText({ doc }: { doc: Doc }) {
  const t = useTheme(), d = DOCS[doc];
  const paras = (p?: string[]) => p?.map((q) => <T key={q} size={17} style={{ marginTop: 8 }}>{q}</T>);
  return (
    <View>
      <T c={t.sub}>Last changed {d.date}</T>
      {d.body.map((b, i) => (
        <View key={i} style={{ marginTop: b.h ? 26 : 8 }}>
          {b.h && <T w="b" size={21} accessibilityRole="header">{b.h}</T>}
          {!(b.h && LIST_FIRST.has(b.h)) && paras(b.p)}
          {b.li?.map((q) => <View key={q} style={{ flexDirection: 'row', gap: 12, marginTop: 10 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: t.blue, marginTop: 8 }} /><T size={17} style={{ flex: 1 }}>{q}</T></View>)}
          {b.h && LIST_FIRST.has(b.h) && paras(b.p)}
        </View>
      ))}
      <LinkTap url={d.url} label="Open this page on GitHub" style={{ marginTop: 18 }}><T w="b" c={t.blue}>Open this page on GitHub</T></LinkTap>
    </View>
  );
}
export function LegalScreen() {
  const nav = useNavigation<Nav>(), { doc } = useRoute<RouteProp<Routes, 'Legal'>>().params;
  return <Page title={DOCS[doc].title} onBack={() => nav.goBack()}><LegalText doc={doc} /></Page>;
}
/** The same page on its own, for before the app has opened. */
export function LegalCover({ doc, onClose }: { doc: Doc; onClose: () => void }) {
  const t = useTheme(), i = useSafeAreaInsets();
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: t.bg, paddingTop: i.top, zIndex: 10 }} accessibilityViewIsModal>
      <View style={{ alignItems: 'flex-end', paddingHorizontal: 6 }}><Tap label="Close" onPress={onClose} style={{ width: 48, height: 48, alignItems: 'center' }}><Icon name="close" /></Tap></View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: i.bottom + 40, width: '100%', maxWidth: 600, alignSelf: 'center' }}><T w="x" size={46} accessibilityRole="header" style={{ marginBottom: 6 }}>{DOCS[doc].title}</T><LegalText doc={doc} /></ScrollView>
    </View>
  );
}
