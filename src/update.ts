/** A newer version waiting on the releases page. */
export interface Release { version: string; notes: string[]; url: string; page: string; mb: number }
export const REPO = 'monkage/topset';
export const LATEST = `https://api.github.com/repos/${REPO}/releases/latest`, PAGE = `https://github.com/${REPO}/releases/latest`;
const HOME = `https://github.com/${REPO}/releases/`;

/** True when a is a later version than b. */
export function newer(a: string, b: string): boolean {
  const p = (v: string) => v.replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0), x = p(a), y = p(b);
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0);
  return false;
}
interface Raw { tag_name?: unknown; draft?: unknown; prerelease?: unknown; body?: unknown; html_url?: unknown; assets?: { name?: unknown; size?: unknown; browser_download_url?: unknown }[] }
/** Reads GitHub's answer. Only a finished release with an APK from this project counts. */
export function readRelease(raw: unknown): Release | null {
  const r = raw as Raw | null; if (!r || typeof r.tag_name !== 'string' || !/^v?\d+\.\d+\.\d+$/.test(r.tag_name) || r.draft || r.prerelease || !Array.isArray(r.assets)) return null;
  const a = r.assets.find((q) => typeof q.name === 'string' && q.name.endsWith('.apk') && typeof q.browser_download_url === 'string' && q.browser_download_url.startsWith(`${HOME}download/`)); if (!a) return null;
  const notes = typeof r.body === 'string' ? r.body.split(/\r?\n/).map((l) => /^[-*]\s+(.+)$/.exec(l.trim())?.[1]).filter((l): l is string => !!l).slice(0, 6) : [];
  return { version: r.tag_name.replace(/^v/, ''), notes, url: a.browser_download_url as string, page: typeof r.html_url === 'string' && r.html_url.startsWith(HOME) ? r.html_url : PAGE, mb: Math.max(1, Math.round((typeof a.size === 'number' ? a.size : 0) / 1e6)) };
}
