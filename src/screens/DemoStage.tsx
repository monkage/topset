import { useVideoPlayer, VideoView } from 'expo-video';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useFileUri } from '../lib/files';
import { figureOf } from '../data/moves';
import type { Clip } from '../store';
import { ART } from '../data/images';
import { Demo, Icon, LinkTile, Tap } from '../ui';

function ClipPlayer({ clip, h }: { clip: Clip; h: number }) {
  const uri = useFileUri(clip.uri);
  return uri ? <Player uri={uri} clip={clip} h={h} /> : <View style={{ height: h }} />;
}
function Player({ uri, clip, h }: { uri: string; clip: Clip; h: number }) {
  const p = useVideoPlayer(uri, (q) => { q.muted = true; q.loop = true; q.timeUpdateEventInterval = 0.1; q.currentTime = clip.from; q.play(); });
  useEffect(() => {
    p.currentTime = clip.from;
    p.play();
    const sub = p.addListener('timeUpdate', ({ currentTime }) => {
      if ((clip.to > clip.from && currentTime >= clip.to) || currentTime < clip.from - 0.3) { p.currentTime = clip.from; p.play(); }
    });
    return () => sub.remove();
  }, [p, clip.from, clip.to]);
  return <VideoView player={p} nativeControls={false} contentFit="contain" style={{ width: '100%', height: h }} />;
}
/** Your own clip when there is one, otherwise the drawing. Saved video links sit in the corner. */
export function DemoStage({ id, clip, h, bg, ink, base, links }: { id: string; clip?: Clip; h: number; bg: string; ink: string; base: string; links?: string[] }) {
  const [play, setPlay] = useState(true);
  return (
    <View style={{ backgroundColor: clip ? '#000000' : bg, height: h, alignItems: 'center', justifyContent: 'center' }}>
      {clip ? <ClipPlayer key={clip.uri} clip={clip} h={h} /> : <Demo id={id} size={h - 16} c={ink} base={base} bg={bg} play={play} />}
      {!clip && !!(ART[id] || figureOf(id)) && <Tap label={play ? 'Pause the demo' : 'Play the demo'} onPress={() => setPlay(!play)} style={{ position: 'absolute', right: 6, bottom: 4, width: 48, height: 48, alignItems: 'center' }}><Icon name={play ? 'pause' : 'play'} c={ink} /></Tap>}
      {!!links?.length && <View style={{ position: 'absolute', left: 14, bottom: 10, flexDirection: 'row', gap: 8 }}>{links.slice(0, 3).map((u) => <LinkTile key={u} url={u} size={44} name={false} />)}</View>}
    </View>
  );
}
