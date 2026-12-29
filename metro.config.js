const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// expo-sqlite ships its web engine as a .wasm asset.
config.resolver.assetExts.push('wasm');

// SharedArrayBuffer (used by the SQLite web worker) needs these headers.
config.server.enhanceMiddleware = (middleware) => {
  return (req, res, next) => {
    res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    middleware(req, res, next);
  };
};

// inlineRem 16 keeps NativeWind's rem-based utilities identical on native and
// web (the default 14 shrinks every size/spacing by ~12.5% on device).
module.exports = withNativeWind(config, { input: './global.css', inlineRem: 16 });
