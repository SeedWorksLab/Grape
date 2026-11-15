import { Stack, ThemeProvider } from 'expo-router';
import { PaperProvider } from 'react-native-paper';
import { StatusBar } from 'expo-status-bar';
import { NewsProvider } from '../data/news-context';
import { useGrapeTheme } from '../theme';
import { LanguageProvider, useLanguage } from '../localization/language-context';

function AppLayout() {
  const theme = useGrapeTheme();
  const { t } = useLanguage();
  const dark = theme.dark;
  return (
    <ThemeProvider value={{
      dark,
      colors: {
        primary: theme.colors.primary, background: theme.colors.background,
        card: theme.colors.surface, text: theme.colors.onSurface,
        border: theme.colors.outline, notification: theme.colors.error,
      },
      fonts: {
        regular: { fontFamily: 'System', fontWeight: '400' },
        medium: { fontFamily: 'System', fontWeight: '500' },
        bold: { fontFamily: 'System', fontWeight: '700' },
        heavy: { fontFamily: 'System', fontWeight: '900' },
      },
    }}>
      <PaperProvider theme={theme}>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <Stack screenOptions={{ contentStyle: { backgroundColor: theme.colors.background }, headerStyle: { backgroundColor: theme.colors.surface }, headerTintColor: theme.colors.onSurface }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="reader" options={{ title: t('readerHeader') }} />
          <Stack.Screen name="updates" options={{ title: t('updatesHeader') }} />
        </Stack>
      </PaperProvider>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return <LanguageProvider><NewsProvider><AppLayout /></NewsProvider></LanguageProvider>;
}
