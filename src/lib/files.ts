import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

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
export function dropFile(p: string) { try { new File(Paths.document, p).delete(); } catch { /* already gone */ } }

/** Hands a text file to Android's share menu: Drive, Files, email. */
export async function shareText(text: string, name: string, mime: string): Promise<'shared' | 'copied'> {
  const f = new File(Paths.cache, name);
  if (f.exists) f.delete();
  f.create(); await f.write(text);
  await Sharing.shareAsync(f.uri, { mimeType: mime, dialogTitle: name });
  return 'shared';
}
/** Shares a PNG given as base64. */
export async function shareImage(png: string, name: string): Promise<boolean> {
  const f = new File(Paths.cache, name);
  if (f.exists) f.delete();
  f.create(); await f.write(png, { encoding: 'base64' });
  await Sharing.shareAsync(f.uri, { mimeType: 'image/png', dialogTitle: name });
  return true;
}
export const canShareImage = true;
export async function openText(): Promise<string | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain'], copyToCacheDirectory: true });
  return r.canceled ? null : new File(r.assets[0].uri).text();
}
