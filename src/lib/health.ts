import { aggregateGroupByPeriod, getSdkStatus, initialize, insertRecords, openHealthConnectSettings, readRecords, requestPermission, revokeAllPermissions, SdkAvailabilityStatus, type Permission } from 'react-native-health-connect';
import { dayKey, KG } from '../food';
import { CARDIO, nights, type Cardio, type HealthIn, type Weigh } from '../health';
import type { Session } from '../engine';

export const canLink = true;
const APP = 'com.monkage.topset', DAY = 86400000;
const WANT: Permission[] = [...(['Steps', 'Weight', 'Height', 'SleepSession', 'RestingHeartRate'] as const).map((recordType) => ({ accessType: 'read' as const, recordType })), ...(['ExerciseSession', 'Weight'] as const).map((recordType) => ({ accessType: 'write' as const, recordType }))];
/** Asks once for everything. The person can switch any of it off on Android's own screen, and the rest still works. */
export async function linkHealth(): Promise<'missing' | string[]> {
  if ((await getSdkStatus()) !== SdkAvailabilityStatus.SDK_AVAILABLE || !(await initialize())) return 'missing';
  const got = await requestPermission(WANT);
  return got.flatMap((p) => ('recordType' in p && 'accessType' in p ? [`${p.accessType}:${p.recordType}`] : []));
}
const soft = async <T,>(on: boolean, f: () => Promise<T>, none: T): Promise<T> => { if (!on) return none; try { return await f(); } catch { return none; } };
/** The last 30 days, which is as far back as Android lets a new app look. */
export async function readHealth(got: string[]): Promise<HealthIn | null> {
  if (!(await initialize())) return null;
  const from = new Date(); from.setHours(0, 0, 0, 0); from.setDate(from.getDate() - 29);
  const timeRangeFilter = { operator: 'between' as const, startTime: from.toISOString(), endTime: new Date().toISOString() }, can = (k: string) => got.includes(`read:${k}`);
  const [steps, weights, cm, sleep, pulse] = await Promise.all([
    soft(can('Steps'), async () => Object.fromEntries((await aggregateGroupByPeriod({ recordType: 'Steps', timeRangeFilter, timeRangeSlicer: { period: 'DAYS', length: 1 } })).map((r) => [dayKey(new Date(r.startTime).getTime()), r.result.COUNT_TOTAL ?? 0]).filter(([, n]) => (n as number) > 0)) as Record<string, number>, {}),
    soft(can('Weight'), async () => (await readRecords('Weight', { timeRangeFilter })).records.filter((r) => r.metadata?.dataOrigin !== APP).map((r) => ({ t: new Date(r.time).getTime(), lb: r.weight.inPounds })), []),
    soft<number | undefined>(can('Height'), async () => { const r = (await readRecords('Height', { timeRangeFilter, ascendingOrder: false, pageSize: 1 })).records[0]; return r ? Math.round(r.height.inMeters * 1000) / 10 : undefined; }, undefined),
    soft(can('SleepSession'), async () => nights((await readRecords('SleepSession', { timeRangeFilter })).records.map((r) => ({ start: new Date(r.startTime).getTime(), end: new Date(r.endTime).getTime() }))), {}),
    soft(can('RestingHeartRate'), async () => { const by: Record<string, number[]> = {}; (await readRecords('RestingHeartRate', { timeRangeFilter })).records.forEach((r) => (by[dayKey(new Date(r.time).getTime())] ??= []).push(r.beatsPerMinute)); return Object.fromEntries(Object.entries(by).map(([k, v]) => [k, Math.round(v.reduce((a, b) => a + b, 0) / v.length)])); }, {}),
  ]);
  return { steps, weights, cm, sleep, pulse };
}
/** Each record carries its own id, so sending one twice updates it instead of adding a copy. */
export async function sendHealth(got: string[], d: { sessions: Session[]; cardio: Cardio[]; weights: Weigh[] }): Promise<void> {
  if (!(await initialize())) return;
  const iso = (t: number) => new Date(t).toISOString(), now = Date.now(), id = (k: string) => ({ clientRecordId: `topset-${k}`, clientRecordVersion: 1, recordingMethod: 3 });
  if (got.includes('write:ExerciseSession')) {
    const rows = [
      ...d.sessions.filter((q) => q.end > q.start && q.end - q.start < DAY).map((q) => ({ recordType: 'ExerciseSession' as const, exerciseType: 70, title: q.name ?? 'Workout', startTime: iso(q.start), endTime: iso(Math.min(q.end, now)), metadata: id(q.id) })),
      ...d.cardio.map((q) => ({ recordType: 'ExerciseSession' as const, exerciseType: CARDIO[q.kind].hc, title: CARDIO[q.kind].name, startTime: iso(q.t - q.min * 60000), endTime: iso(Math.min(q.t, now)), metadata: id(q.id) })),
    ];
    if (rows.length) await insertRecords(rows);
  }
  if (got.includes('write:Weight') && d.weights.length) await insertRecords(d.weights.map((q) => ({ recordType: 'Weight' as const, time: iso(q.t), weight: { value: Math.round(q.lb * KG * 100) / 100, unit: 'kilograms' as const }, metadata: id(`w${q.t}`) })));
}
/** Gives back every permission. */
export const dropHealth = () => { initialize().then((ok) => (ok ? revokeAllPermissions() : undefined)).catch(() => {}); };
export const openHealth = () => { try { openHealthConnectSettings(); } catch { /* not installed */ } };
