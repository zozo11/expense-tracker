// Compose Metro config with NativeWind to ensure className transforms and resolver composition
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);
module.exports = withNativeWind(config, { input: './src/css/global.css' });
