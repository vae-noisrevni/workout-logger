const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// React Three Fiber использует require('three'), а вход CJS вызывает Node.js process.emitWarning.
const threeEntry = require.resolve('three').replace(/three\.cjs$/, 'three.module.js');
const resolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
    const resolve = resolveRequest ?? context.resolveRequest;
    return resolve(context, moduleName === 'three' ? threeEntry : moduleName, platform);
};

// SQLite в браузере загружает WebAssembly и использует SharedArrayBuffer.
config.resolver.assetExts.push('wasm', 'glb');
config.server.enhanceMiddleware = (middleware) => (req, res, next) => {
    res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    return middleware(req, res, next);
};

module.exports = config;
