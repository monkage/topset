import { AppState } from 'react-native';
import { pack, whereOf, wrap } from './backup';
import { allowed, canKeep, pickNew, pickOld, readFrom, release, writeTo } from './lib/keep';
import { get, restore, set, watch } from './store';

export const FILE_NAME = 'Topset backup.json';
let last = '', busy = false, tried = 0;
const patchFile = (p: Partial<NonNullable<ReturnType<typeof get>['keep']['file']>>) => set((s) => (s.keep.file ? { keep: { ...s.keep, file: { ...s.keep.file, ...p } } } : {}));

/** Writes the backup file, if one was chosen and something changed. */
export async function saveFile(force = false): Promise<boolean> {
  const f = get().keep.file; if (!f || busy || !get().ready || get().trouble) return false;
  const text = pack(get()); if (!force && text === last && !f.bad) return true;
  busy = true; tried = Date.now();
  const n = get().sessions.length;
  try {
    if (!allowed(f.uri)) throw new Error('not allowed');
    await writeTo(f.uri, wrap(text)); last = text;
    if (get().keep.file?.uri === f.uri) patchFile({ at: Date.now(), n, bad: undefined });
    return true;
  } catch (e) { console.warn('backup file', String(e)); if (get().keep.file?.uri === f.uri) patchFile({ bad: true }); return false; } finally { busy = false; }
}
/** Lets the person pick where the file goes, then fills it. */
export async function chooseFile(): Promise<'ok' | 'none' | 'failed'> {
  const p = await pickNew(FILE_NAME); if (!p) return 'none';
  if (!p.lasting) return 'failed';
  const old = get().keep.file; if (old && old.uri !== p.uri) release(old.uri);
  set((s) => ({ keep: { ...s.keep, file: { uri: p.uri, name: p.name, where: whereOf(p.app), at: 0, n: 0 } } }));
  return (await saveFile(true)) ? 'ok' : 'failed';
}
export function stopFile() { const f = get().keep.file; if (f) { release(f.uri); last = ''; set((s) => ({ keep: { ...s.keep, file: null } })); } }
/** Opens a backup file, puts it in the app and keeps using that same file from then on. Returns the number of workouts, or null when nothing was picked. */
export async function bringBack(): Promise<number | null> {
  const p = await pickOld(); if (!p) return null;
  const n = restore(await readFrom(p.uri));
  if (canKeep && p.lasting) {
    const old = get().keep.file; if (old && old.uri !== p.uri) release(old.uri);
    set((s) => ({ keep: { ...s.keep, file: { uri: p.uri, name: p.name, where: whereOf(p.app), at: Date.now(), n } } }));
  }
  return n;
}
/** Saves after each workout, and when the app is left after other changes. */
export function startKeeping(): () => void {
  if (!canKeep) return () => {};
  let count = get().sessions.length, k: ReturnType<typeof setTimeout> | undefined;
  const off = watch(() => { const n = get().sessions.length; if (n === count) return; count = n; clearTimeout(k); k = setTimeout(() => saveFile(), 4000); });
  const sub = AppState.addEventListener('change', (s) => { if (get().active) return; if (s === 'background' ? Date.now() - tried > 10 * 60000 || !!k : s === 'active' && get().keep.file?.bad && Date.now() - tried > 60000) { clearTimeout(k); k = undefined; saveFile(); } });
  if (get().keep.file) k = setTimeout(() => saveFile(), 8000);
  return () => { off(); sub.remove(); clearTimeout(k); };
}
