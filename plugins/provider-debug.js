const { withAppBuildGradle } = require('expo/config-plugins');

const start = '// Grape provider debug: debug APKs only';
const end = '// End Grape provider debug';

function configureGradle(contents, enabled) {
  const clean = contents.replace(
    /\n\/\/ Grape provider debug: debug APKs only\n[\s\S]*?\/\/ End Grape provider debug\n?/g, '');
  if (!enabled) return clean;
  return clean + `
${start}
gradle.taskGraph.whenReady { graph ->
    if (graph.allTasks.any { it.project == project && it.name.toLowerCase().contains("release") }) {
        throw new GradleException("Provider debug mode cannot be built as a release APK. Regenerate without GRAPE_PROVIDER_DEBUG for official builds.")
    }
}
${end}
`;
}

module.exports = function providerDebug(config, { enabled = false } = {}) {
  return withAppBuildGradle(config, (result) => {
    // Persist the restriction in generated native code, even if the build-time
    // environment variable is later omitted when invoking Gradle directly.
    result.modResults.contents = configureGradle(result.modResults.contents, enabled);
    return result;
  });
};
module.exports.configureGradle = configureGradle;
