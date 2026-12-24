import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Share } from 'react-native';

async function keep(type: string, folder: string, name: string, fallback: string): Promise<string | null> {
  const r = await DocumentPicker.getDocumentAsync({ type, copyToCacheDirectory: true });
  if (r.canceled) return null;
  const a = r.assets[0], dir = new Directory(Paths.document, folder);
  if (!dir.exists) dir.create();
  const to = new File(dir, `${name}-${Date.now()}${/\.\w{2,4}$/.exec(a.name)?.[0] ?? fallback}`);
  await new File(a.uri).copy(to);
  return `${folder}/${to.name}`;
}
/** Copies a video or photo into the app's own storage, so it works offline and survives the original being deleted. */
export const pickClip = (id: string) => keep('video/*', 'clips', id, '.mp4');
export const pickPhoto = () => keep('image/*', 'photos', 'photo', '.jpg');
/** Stored paths are relative because Android can move the app folder on update. */
export const useFileUri = (p: string): string | null => new File(Paths.document, p).uri;
/** False when a restore brought back the list but not the file itself. */
export const hasFile = (p: string) => { try { return new File(Paths.document, p).exists; } catch { return false; } };
export async function wipeFiles() { for (const f of ['clips', 'photos']) { const d = new Directory(Paths.document, f); try { if (d.exists) d.delete(); } catch { /* nothing there */ } } try { for (const q of Paths.cache.list()) q.delete(); } catch { /* Android clears this itself */ } }
export function dropFile(p: string) { try { new File(Paths.document, p).delete(); } catch { /* already gone */ } }

/** Opens any file for reading. */
/** `onPick` runs once a file is chosen, so the screen can say what is happening. */
export async function openAny(onPick?: (name: string) => void): Promise<{ name: string; bytes: Uint8Array } | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true }); if (r.canceled) return null;
  onPick?.(r.assets[0].name); await new Promise((ok) => setTimeout(ok, 80));
  const f = new File(r.assets[0].uri); if (f.size > 40 * 1024 * 1024) throw new Error('That file is too big.');
  const bytes = await f.bytes(); try { f.delete(); } catch { /* Android clears it later */ }
  return { name: r.assets[0].name, bytes };
}
/** Opens the share menu with a message. */
export const shareWords = async (text: string): Promise<'shared' | 'copied'> => { await Share.share({ message: text }); return 'shared'; };
/** Hands a text file to Android's share menu: Drive, Files, email. */
export async function shareText(text: string, name: string, mime: string): Promise<'shared' | 'copied' | 'saved'> {
  const f = new File(Paths.cache, name);
  if (f.exists) f.delete();
  f.create(); await f.write(text);
  await Sharing.shareAsync(f.uri, { mimeType: mime, dialogTitle: name });
  return 'shared';
}
/** A photo for a story picture. It is read once, and no copy is kept. */
export async function photoOnce(): Promise<string | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: 'image/*', copyToCacheDirectory: true }); if (r.canceled) return null;
  const a = r.assets[0], f = new File(a.uri); try { if (f.size > 30 * 1024 * 1024) throw new Error('That photo is too big.'); return `data:${a.mimeType ?? 'image/jpeg'};base64,${await f.base64()}`; } finally { try { f.delete(); } catch { /* Android clears it later */ } }
}
/** Shares a JPEG given as base64. */
export async function shareImage(png: string, name: string): Promise<boolean> {
  const f = new File(Paths.cache, name);
  if (f.exists) f.delete();
  f.create(); await f.write(png, { encoding: 'base64' });
  await Sharing.shareAsync(f.uri, { mimeType: 'image/jpeg', dialogTitle: name });
  return true;
}
