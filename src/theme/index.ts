import { useColorScheme } from 'react-native';
import { MD3DarkTheme, MD3LightTheme } from 'react-native-paper';

const LIGHT = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#59451F',
    onPrimary: '#FFFFFF',
    primaryContainer: '#EBDCC0',
    onPrimaryContainer: '#241B0E',
    background: '#F3EEE3',
    onBackground: '#28251F',
    surface: '#F9F5EB',
    onSurface: '#28251F',
    surfaceVariant: '#EAE2D2',
    outline: '#7B7368',
  },
};
const DARK = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#DEC89E',
    onPrimary: '#30230E',
    primaryContainer: '#473716',
    onPrimaryContainer: '#F2E1BE',
    background: '#211F1B',
    onBackground: '#EEE7DB',
    surface: '#2B2924',
    onSurface: '#EEE7DB',
    surfaceVariant: '#3B3831',
    outline: '#AFA596',
  },
};

export function useGrapeTheme() {
  return useColorScheme() === 'dark' ? DARK : LIGHT;
}
