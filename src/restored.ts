import { hasFile } from './lib/files';
import { allowed, canKeep, phoneStatus, seenRestore } from './lib/keep';
import { get, set } from './store';

/** Tidies up after Android put a backup back: permissions, files and access from the old phone do not come along. True when that just happened. */
export function afterRestore(): boolean {
  if (!canKeep) return false;
  const { keep, sessions } = get();
  if (keep.file && !allowed(keep.file.uri)) set({ keep: { ...keep, file: { ...keep.file, bad: true } } });
  if (!phoneStatus().restored) return false;
  seenRestore();
  set((s) => ({
    // Asked for again, and only new workouts are sent, so nothing shows up twice.
    health: { on: false, got: [], last: 0, sent: s.health.sent ? Date.now() : 0 },
    clips: Object.fromEntries(Object.entries(s.clips).filter(([, c]) => hasFile(c.uri))), photos: s.photos.filter((p) => hasFile(p.uri)),
    agreed: null,
  }));
  return sessions.length > 0;
}
