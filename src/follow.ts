import type { Slot } from './data/exercises';
import type { Active } from './store';

/** Carries a change to a workout's list over to the same workout while it is running. Sets already done always stay where they were done. */
export function follow(a: Active, before: Slot[], after: Slot[], can: (ex: string) => boolean): Active {
  const gone = before.filter((q) => !after.some((k) => k.ex === q.ex)), fresh = after.filter((q) => !before.some((k) => k.ex === q.ex) && can(q.ex) && !a.items.some((k) => k.ex === q.ex));
  let items = a.items, at = Math.min(a.at, items.length - 1);
  if (gone.length === 1 && before.length === after.length) {
    const i = items.findIndex((q) => q.ex === gone[0].ex), it = items[i], ex = fresh[0]?.ex;
    if (!it || !ex) return a;
    if (!it.sets.length) items = items.map((q, j) => (j === i ? { ...q, ex } : q));
    else if (it.sets.length < it.target) { items = [...items.slice(0, i), { ...it, pair: false, target: it.sets.length }, { ex, target: it.target - it.sets.length, sets: [] }, ...items.slice(i + 1)]; if (at >= i) at += 1; }
    return items === a.items ? a : { ...a, items, at };
  }
  for (const g of gone) { const i = items.findIndex((q) => q.ex === g.ex && !q.sets.length); if (i < 0 || items.length < 2) continue; items = items.filter((_, j) => j !== i); if (at > i) at -= 1; }
  if (fresh.length) items = [...items, ...fresh.map((q) => ({ ex: q.ex, target: q.sets, pair: q.pair, sets: [] }))];
  for (const q of after) {
    const was = before.find((k) => k.ex === q.ex); if (!was || was.sets === q.sets) continue;
    items = items.map((k) => (k.ex === q.ex && k.target === was.sets ? { ...k, target: Math.max(1, k.sets.length, q.sets) } : k));
  }
  return items === a.items ? a : { ...a, items, at: Math.min(at, items.length - 1) };
}
