/** The kind of phone and its iOS version, for finding bugs. */
export const device = (): string => { const u = typeof navigator === 'undefined' ? '' : navigator.userAgent, v = /(?:OS|Version)[ /](\d+)[_.](\d+)/.exec(u); return /iPhone/.test(u) ? `iPhone${v ? `, iOS ${v[1]}.${v[2]}` : ''}` : /iPad|Macintosh/.test(u) ? 'iPad or Mac' : /Android/.test(u) ? 'Android browser' : 'Browser'; };
