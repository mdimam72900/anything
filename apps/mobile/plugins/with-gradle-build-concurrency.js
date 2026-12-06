const { withGradleProperties } = require('expo/config-plugins');

// Android builds on the EAS worker were dying with the Gradle daemon
// "disappearing unexpectedly" and no named compile error (2026-11-11: seven
// consecutive failures on one project). A daemon that vanishes without a
// Java OOM is the container killing it, which means the JVMs the build runs
// in parallel -- the Gradle daemon, the Kotlin daemon, and the per-module
// workers -- add up to more than the runner has. Raising -Xmx makes that
// worse, so cap the concurrency and the Kotlin daemon's heap instead and
// leave Expo's own org.gradle.jvmargs alone.
//
// This trades build time for headroom. If builds still die here, the next
// lever is a larger EAS resourceClass, not a bigger heap.
const TAG = 'anything-gradle-build-concurrency';

const PROPERTIES = {
  'org.gradle.parallel': 'false',
  'org.gradle.workers.max': '2',
  'kotlin.daemon.jvmargs': '-Xmx1g -XX:MaxMetaspaceSize=512m',
};

/**
 * Drop whatever `expo prebuild` wrote for these keys and re-append them under
 * a marker comment, so the generated gradle.properties says where they came
 * from and running twice over its own output changes nothing. Every other
 * item prebuild produced is passed through untouched.
 */
function applyProperties(items) {
  const kept = items.filter((item) => {
    if (item.type === 'comment') {
      return item.value !== TAG;
    }
    return !(item.key in PROPERTIES);
  });
  const owned = Object.entries(PROPERTIES).map(([key, value]) => ({
    type: 'property',
    key,
    value,
  }));
  return [...kept, { type: 'comment', value: TAG }, ...owned];
}

const withGradleBuildConcurrency = (config) =>
  withGradleProperties(config, (gradleConfig) => ({
    ...gradleConfig,
    modResults: applyProperties(gradleConfig.modResults),
  }));

module.exports = withGradleBuildConcurrency;
module.exports.applyProperties = applyProperties;
module.exports.PROPERTIES = PROPERTIES;
module.exports.TAG = TAG;
