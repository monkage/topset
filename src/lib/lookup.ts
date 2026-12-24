import { Platform } from 'react-native';
import { fromLabel, readHits, type Pick } from '../food';
import { get, set } from '../store';

export type Found = { food: Pick; from: 'phone' | 'web' } | { miss: 'unknown' | 'offline' | 'empty' };
/** Finds a barcode. Anything scanned before comes from the phone; the rest from Open Food Facts, which is free. */
export async function lookup(code: string): Promise<Found> {
  const known = get().scanned[code]; if (known) return { food: known, from: 'phone' };
  const stop = new AbortController(), k = setTimeout(() => stop.abort(), 9000);
  try {
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,brands,serving_quantity,nutriments`, { signal: stop.signal, headers: { 'User-Agent': 'Topset/1.9 (https://github.com/monkage/topset)' } });
    if (r.status === 404) return { miss: 'unknown' };
    if (!r.ok) return { miss: 'offline' };
    const d = await r.json(); if (!d?.product) return { miss: 'unknown' };
    const food = fromLabel(code, d); if (!food) return { miss: 'empty' };
    remember(code, food); return { food, from: 'web' };
  } catch { return { miss: 'offline' }; } finally { clearTimeout(k); }
}
/** Packaged food by name. Returns null when the database could not be reached. */
export async function brands(q: string): Promise<Pick[] | null> {
  const stop = new AbortController(), k = setTimeout(() => stop.abort(), 12000);
  try {
    const r = await fetch(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(q.trim().slice(0, 80))}&page_size=30&fields=code,product_name,brands,serving_quantity,nutriments`, { signal: stop.signal, ...(Platform.OS === 'web' ? {} : { headers: { 'User-Agent': 'Topset/1.13 (https://github.com/monkage/topset)' } }) });
    return r.ok ? readHits(await r.json()) : null;
  } catch { return null; } finally { clearTimeout(k); }
}
export const remember = (code: string, food: Pick) => set((s) => ({ scanned: { ...s.scanned, [code]: { ...food, code } } }));
