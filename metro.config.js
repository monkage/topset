const { getDefaultConfig } = require('expo/metro-config');
const config = getDefaultConfig(__dirname);
// Load each screen's code when it is first needed instead of all at launch.
config.transformer.getTransformOptions = async () => ({ transform: { experimentalImportSupport: false, inlineRequires: true } });
module.exports = config;
