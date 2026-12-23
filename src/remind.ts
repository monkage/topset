import { useEffect } from 'react';
import { reminderList } from './health';
import { setReminders } from './lib/remind';
import { get, useApp } from './store';

/** Keeps the phone's reminders in step with the split. */
export function useReminders() {
  const ready = useApp((s) => s.ready), r = useApp((s) => s.remind), split = useApp((s) => s.split), mob = useApp((s) => s.mobPlan), names = useApp((s) => s.workouts.map((w) => w.id + w.name).join());
  useEffect(() => { if (!ready) return; const k = setTimeout(() => setReminders(r.on ? reminderList(get()) : [], r.hour, r.minute), 800); return () => clearTimeout(k); }, [ready, r, split, mob, names]);
}
