export interface Told { title: string; body: string }
export type Leave = 'yes' | 'no' | 'ask';
export const canAlert = false;
export const listen = (_check: () => Promise<void>) => {};
export const watchFights = async (_on: boolean) => {};
export const leave = async (): Promise<Leave> => 'no';
export const askLeave = async () => false;
export const say = async (_q: Told) => false;
export const sayMail = async (_n: number) => false;
export const hushMail = async () => {};
export const hush = async () => {};
export const onTap = (_go: (to: 'Friends' | 'Inbox') => void) => () => {};
