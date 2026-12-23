import { File, Paths } from 'expo-file-system';
import { startActivityAsync } from 'expo-intent-launcher';
import { LATEST, readRelease, type Release } from '../update';

export const canUpdate = true;
export async function latest(): Promise<Release | null> {
  const stop = new AbortController(), k = setTimeout(() => stop.abort(), 10000);
  try { const r = await fetch(LATEST, { signal: stop.signal, headers: { Accept: 'application/vnd.github+json' } }); if (!r.ok) throw new Error(String(r.status)); return readRelease(await r.json()); } finally { clearTimeout(k); }
}
/** Downloads the new version and hands it to Android, which asks the person before it installs anything. */
export async function install(r: Release, onProgress: (p: number) => void): Promise<void> {
  const to = new File(Paths.cache, `topset-${r.version}.apk`);
  if (to.exists) to.delete();
  const f = await File.downloadFileAsync(r.url, to, { onProgress: ({ bytesWritten, totalBytes }) => onProgress(Math.min(1, bytesWritten / (totalBytes > 0 ? totalBytes : r.mb * 1e6))) });
  onProgress(1);
  // The flag lets Android's installer read this one file.
  await startActivityAsync('android.intent.action.VIEW', { data: f.contentUri, type: 'application/vnd.android.package-archive', flags: 1 });
}
