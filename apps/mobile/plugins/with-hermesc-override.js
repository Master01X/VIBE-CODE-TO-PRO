/**
 * Lets a local build on Windows work from a deep path with spaces.
 *
 * Hermes: React Native runs hermesc through `cmd /c` unquoted.
 * React Native runs hermesc through `cmd /c` unquoted, so it fails when the repo path contains
 * spaces (e.g. "D:\VIBE CODE PRO\…"). Set VIBELY_HERMESC to a space-free path (a directory
 * junction to the hermesc folder works) and the build uses it.
 *
 * Short root: native builds fail on paths over 260 characters, so the repo can be built from a
 * drive letter made with `subst`. Node then finds the Expo CLI under the real path, which the
 * bundler refuses ("different roots"). With VIBELY_REAL_ROOT (the repo folder) and
 * VIBELY_SHORT_ROOT (the drive, such as W:\\) set, that path is moved onto the short drive.
 * Without these variables nothing changes.
 */
/* global require, module -- Expo loads config plugins as CommonJS */
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = '// vibely: hermesc override';
const OVERRIDE = `    ${MARKER}\n    if (System.getenv("VIBELY_HERMESC")) { hermesCommand = System.getenv("VIBELY_HERMESC") }\n`;

const ROOT_MARKER = '// vibely: short root';
const ROOT_OVERRIDE = `    ${ROOT_MARKER}\n    if (System.getenv("VIBELY_SHORT_ROOT") && System.getenv("VIBELY_REAL_ROOT")) { cliFile = new File(cliFile.get().asFile.path.replace(System.getenv("VIBELY_REAL_ROOT"), System.getenv("VIBELY_SHORT_ROOT"))) }\n`;

/** Puts `override` after the first line that sets `setting`, so the override wins. */
const after = (contents, setting, override) => {
  const updated = contents.replace(new RegExp(`(\\n[ \\t]*${setting}\\s*=.*\\n)`), `$1${override}`);
  if (updated === contents) {
    throw new Error(`with-hermesc-override: ${setting} line not found in app/build.gradle.`);
  }
  return updated;
};

module.exports = function withHermescOverride(config) {
  return withAppBuildGradle(config, (gradle) => {
    let contents = gradle.modResults.contents;
    if (!contents.includes(MARKER)) contents = after(contents, 'hermesCommand', OVERRIDE);
    if (!contents.includes(ROOT_MARKER)) contents = after(contents, 'cliFile', ROOT_OVERRIDE);
    gradle.modResults.contents = contents;
    return gradle;
  });
};
