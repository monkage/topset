import { PREVIEW } from './preview';
const nav = () => navigator as Navigator & { standalone?: boolean };
const iphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standing = () => nav().standalone === true || matchMedia('(display-mode: standalone)').matches;
/** On an iPhone, a page in Safari and the same page on the Home Screen keep separate data, and Safari clears its copy after a while. So it asks to be added first. */
export const needsInstall = () => !PREVIEW && iphone() && !standing();
/** Instagram, WhatsApp and other apps open links in their own window, which cannot add to the Home Screen. */
export const insideApp = () => /Instagram|FBAN|FBAV|Snapchat|musical_ly|TikTok|Line\/|WhatsApp/i.test(navigator.userAgent);
export function settle() {
  if (PREVIEW) return;
  navigator.storage?.persist?.().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
