/**
 * Android settings that app.json has no field for:
 * - the app opens on Vibely's dark background instead of the template's white start screen;
 * - a smaller download: the app ships as one file outside a store, so its native code is stored
 *   compressed, unused resources are removed and the unused GIF and WebP decoders are left out.
 */
/* global require, module -- Expo loads config plugins as CommonJS */
// eslint-disable-next-line @typescript-eslint/no-require-imports
const plugins = require('expo/config-plugins');

const { AndroidConfig, withAndroidColors, withAndroidStyles, withGradleProperties } = plugins;

const GRADLE = {
  'expo.useLegacyPackaging': 'true',
  'android.enableShrinkResourcesInReleaseBuilds': 'true',
  'expo.gif.enabled': 'false',
  'expo.webp.enabled': 'false',
};

module.exports = function withVibelyAndroid(config) {
  let next = withAndroidColors(config, (colors) => {
    colors.modResults = AndroidConfig.Colors.assignColorValue(colors.modResults, {
      name: 'splashscreen_background',
      value: config.backgroundColor,
    });
    return colors;
  });
  next = withAndroidStyles(next, (styles) => {
    const theme = styles.modResults.resources.style.find(
      (style) => style.$.name === 'Theme.App.SplashScreen',
    );
    const background = theme?.item.find((item) => item.$.name === 'android:windowBackground');
    if (!background) throw new Error('with-vibely-android: start screen style not found.');
    background._ = '@color/splashscreen_background';
    return styles;
  });
  return withGradleProperties(next, (gradle) => {
    gradle.modResults = [
      ...gradle.modResults.filter((item) => item.type !== 'property' || !(item.key in GRADLE)),
      ...Object.entries(GRADLE).map(([key, value]) => ({ type: 'property', key, value })),
    ];
    return gradle;
  });
};
