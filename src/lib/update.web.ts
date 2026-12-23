import type { Release } from '../update';
export const canUpdate = false;
export async function latest(): Promise<Release | null> { return null; }
export async function install(_r: Release, _p: (p: number) => void): Promise<void> {}
