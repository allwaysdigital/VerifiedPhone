module.exports = {
  assets: ['./src/assets/fonts'],
  dependencies: {
    // Android only for now: iOS would also need its own Info.plist keys, an App
    // Tracking Transparency prompt and new App Store privacy answers.
    'react-native-fbsdk-next': { platforms: { ios: null } },
  },
};
