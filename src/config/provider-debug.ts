import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { applicationId } from 'expo-application';

// Neither a runtime setting nor an ordinary development build enables this.
// Check the installed identity too, so a flagged Metro server cannot enable the
// feature in the normal Grape APK.
// Provider debug is a feature designation, not a dependency on Metro / __DEV__.
export const PROVIDER_DEBUG = Platform.OS === 'android' &&
  Constants.expoConfig?.extra?.providerDebug === true &&
  applicationId === 'lab.seedworks.grape.providerdebug';
