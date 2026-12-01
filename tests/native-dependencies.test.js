const app = require('../package.json');
const bundled = require('expo/bundledNativeModules.json');

describe('Expo native dependency compatibility', () => {
  test.each(['react-native-reanimated', 'react-native-worklets'])(
    '%s is explicitly pinned to the Expo SDK version',
    (name) => {
      expect(app.dependencies[name]).toBe(bundled[name]);
      expect(require(`${name}/package.json`).version).toBe(bundled[name]);
    },
  );
});
