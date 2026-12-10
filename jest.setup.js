/* eslint-env jest */
jest.mock('@react-navigation/native', () => {
  const actualNav = jest.requireActual('@react-navigation/native');
  const { useEffect } = require('react');
  return {
    ...actualNav,
    useFocusEffect: callback => {
      useEffect(() => callback(), [callback]);
    },
    // Screens using useDisableBackNavigation() call this directly (outside
    // any navigation prop passed in by a test) — stub it so those screens
    // don't need a real NavigationContainer just to render in a test.
    useNavigation: () => ({ setOptions: jest.fn() }),
  };
});

// Screens read the safe-area insets (e.g. to keep bottom sheets above
// Android's navigation bar); the library ships a mock for tests.
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

// Device storage (login session) has no native module in tests.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest'),
);
