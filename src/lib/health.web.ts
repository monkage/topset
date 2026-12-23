import type { HealthIn, Weigh, Cardio } from '../health';
import type { Session } from '../engine';
export const canLink = false;
export async function linkHealth(): Promise<'missing' | string[]> { return 'missing'; }
export async function readHealth(_got: string[]): Promise<HealthIn | null> { return null; }
export async function sendHealth(_got: string[], _d: { sessions: Session[]; cardio: Cardio[]; weights: Weigh[] }): Promise<void> {}
export const openHealth = () => {};
export const dropHealth = () => {};
