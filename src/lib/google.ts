import { requireNativeModule } from 'expo';
import { LOCAL } from '../net';

export interface Pass { token: string; /** Which account, only to show on screen. */ mail: string | null }
const N = () => requireNativeModule<{ ask(): Promise<Pass | null>; quiet(): Promise<Pass | null> }>('TopsetGoogle');
/** On a phone the answer comes straight back, so nothing is ever waiting. */
export const returned = (): { pass: Pass | null } | null => null;
export const ask = async (_client: string): Promise<Pass | null> => {
  if (!LOCAL) return N().ask();
  // The test phone has no Google account. It still goes through the real screens, and then uses the stand-in server.
  return (await N().ask().catch((e) => { console.log('google said', String(e)); return null; })) ?? { token: 'test', mail: null };
};
export const quiet = (): Promise<Pass | null> => (LOCAL ? Promise.resolve({ token: 'test', mail: null }) : N().quiet().catch(() => null));
/** Only a browser holds on to a pass. */
export const forget = () => {};
