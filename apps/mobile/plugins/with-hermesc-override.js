/**
 * Lets a local build point React Native at a Hermes compiler path without spaces.
 * React Native runs hermesc through `cmd /c` unquoted, so it fails when the repo path contains
 * spaces (e.g. "D:\VIBE CODE PRO\…"). Set VIBELY_HERMESC to a space-free path (a directory
 * junction to the hermesc folder works) and the build uses it; otherwise nothing changes.
 */
/* global require, module -- Expo loads config plugins as CommonJS */
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = '// vibely: hermesc override';
const OVERRIDE = `    ${MARKER}\n    if (System.getenv("VIBELY_HERMESC")) { hermesCommand = System.getenv("VIBELY_HERMESC") }\n`;

module.exports = function withHermescOverride(config) {
  return withAppBuildGradle(config, (gradle) => {
    const contents = gradle.modResults.contents;
    if (contents.includes(MARKER)) return gradle;
    // After Expo's own `hermesCommand = …` line, so the override wins.
    const updated = contents.replace(/(\n[ \t]*hermesCommand\s*=.*\n)/, `$1${OVERRIDE}`);
    if (updated === contents) {
      throw new Error('with-hermesc-override: hermesCommand line not found in app/build.gradle.');
    }
    gradle.modResults.contents = updated;
    return gradle;
  });
};
