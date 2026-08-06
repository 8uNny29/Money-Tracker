const { withAppBuildGradle } = require('@expo/config-plugins');

module.exports = function withAndroidSplits(config) {
  return withAppBuildGradle(config, (config) => {
    const buildGradle = config.modResults.contents;
    
    // Add splits configuration
    const splitsConfig = `
    splits {
        abi {
            enable true
            reset()
            include "arm64-v8a"
            universalApk false
        }
    }
    `;
    
    // Insert after android { block
    if (!buildGradle.includes('splits {')) {
      config.modResults.contents = buildGradle.replace(
        /android\s*{/,
        `android {\n${splitsConfig}`
      );
    }
    
    return config;
  });
};