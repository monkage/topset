import type { Reminder } from '../health';
export const canRemind = false;
export async function setReminders(_list: Reminder[], _hour: number, _minute: number): Promise<boolean> { return true; }
