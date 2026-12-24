// The iPhone version lives in a folder on GitHub Pages, so its files need that folder in their address.
module.exports = ({ config }) => (process.env.EXPO_PUBLIC_WEB === 'live' ? { ...config, experiments: { ...config.experiments, baseUrl: process.env.TOPSET_BASE ?? '/topset/app' } } : config);
