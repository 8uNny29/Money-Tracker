const { withAppBuildGradle } = require("expo/config-plugins");

module.exports = function withAndroidSplits(config) {
  return withAppBuildGradle(config, (props) => {
    const content = props.modResults.contents;
    if (content.includes("arm64-v8a")) return props;

    props.modResults.contents = content.replace(
      /defaultConfig\s*\{/,
      (match) => `${match}
        splits {
            abi {
                enable true
                reset()
                include "arm64-v8a"
                universalApk false
            }
        }
`
    );

    return props;
  });
};