const path = require('path');
const fs = require('fs');
const {getDefaultConfig} = require('expo/metro-config');

/**
 * Metro configuration for Expo
 * https://docs.expo.dev/guides/customizing-metro/
 */
const config = getDefaultConfig(__dirname);

const expoVectorIconsPath = path.join(
  __dirname,
  'node_modules',
  'expo',
  'node_modules',
  '@expo',
  'vector-icons',
);

if (fs.existsSync(expoVectorIconsPath)) {
  config.resolver = config.resolver || {};
  config.resolver.extraNodeModules = {
    ...(config.resolver.extraNodeModules || {}),
    'react-native-vector-icons': expoVectorIconsPath,
  };
}

module.exports = config;
