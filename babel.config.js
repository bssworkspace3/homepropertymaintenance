module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      'nativewind/babel',
    ],
    overrides: [
      {
        // NativeWind's jsxImportSource intercepts every JSX call — including
        // inside react-native-screens and @react-navigation, where it converts
        // boolean props (gestureEnabled, freezeOnBlur, etc.) to strings.
        // React Native Fabric rejects those on iOS New Architecture.
        // Using a function test (not a regex) handles Windows backslash paths
        // reliably. Resetting importSource to 'react' for these packages fixes it.
        test: (filename) =>
          filename.includes('react-native-screens') ||
          filename.includes('@react-navigation'),
        plugins: [
          ['@babel/plugin-transform-react-jsx', { runtime: 'automatic', importSource: 'react' }],
        ],
      },
    ],
  };
};
