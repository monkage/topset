import { Platform } from 'react-native';
const c = Platform.constants as { Brand?: string; Model?: string; Release?: string };
/** The kind of phone and its Android version, for finding bugs. Nothing here points at one phone. */
export const device = (): string => { const brand = c.Brand ?? '', model = c.Model ?? 'Android phone'; return `${brand && !model.toLowerCase().startsWith(brand.toLowerCase()) ? `${brand[0].toUpperCase()}${brand.slice(1)} ` : ''}${model}, Android ${c.Release ?? '?'}`.slice(0, 60); };
