const { withAppBuildGradle } = require('expo/config-plugins');

const start = '// Grape provider debug: isolated experimental APK';
const end = '// End Grape provider debug';

function configureGradle(contents, enabled) {
  const clean = contents.replace(
    /\n\/\/ Grape provider debug: (?:debug APKs only|isolated experimental APK)\n[\s\S]*?\/\/ End Grape provider debug\n?/g, '');
  if (!enabled) return clean;
  return clean + `
${start}
gradle.taskGraph.whenReady { graph ->
    if (android.defaultConfig.applicationId != "lab.seedworks.grape.providerdebug" ||
        System.getenv("GRAPE_PROVIDER_DEBUG") != "1") {
        throw new GradleException("Provider debug requires its isolated package and GRAPE_PROVIDER_DEBUG=1. Regenerate with the flag off for normal Grape.")
    }
}
${end}
`;
}

module.exports = function providerDebug(config, { enabled = false } = {}) {
  return withAppBuildGradle(config, (result) => {
    // Optimized release builds are allowed only for the isolated experimental
    // identity, with the flag also present when Expo embeds the JS bundle.
    result.modResults.contents = configureGradle(result.modResults.contents, enabled);
    return result;
  });
};
module.exports.configureGradle = configureGradle;
