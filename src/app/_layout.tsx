import { Stack, ThemeProvider } from 'expo-router';
import { PaperProvider } from 'react-native-paper';
import { StatusBar } from 'expo-status-bar';
import { NewsProvider } from '../data/news-context';
import { useGrapeTheme } from '../theme';
import { LanguageProvider, useLanguage } from '../localization/language-context';
import { TodayProvider } from '../data/today-context';
import { UpdateProvider } from '../data/update-context';
import { UpdateNotifier } from '../components/update-controls';
import { CloudProvider } from '../data/cloud-context';
import { OnboardingProvider, useOnboarding } from '../data/onboarding-context';
import { ProviderDebugPreference } from '../data/provider-debug-context';

function AppLayout() {
  const theme = useGrapeTheme();
  const { t } = useLanguage();
  const dark = theme.dark;
  const { stage } = useOnboarding();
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
        {stage === 'done' ? <UpdateNotifier /> : null}
        <Stack screenOptions={{ contentStyle: { backgroundColor: theme.colors.background }, headerStyle: { backgroundColor: theme.colors.surface }, headerTintColor: theme.colors.onSurface }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="welcome" options={{ headerShown: false, gestureEnabled: false }} />
          <Stack.Screen name="tutorial" options={{ headerShown: false, gestureEnabled: false }} />
          <Stack.Screen name="reader" options={{ title: t('readerHeader') }} />
          <Stack.Screen name="updates" options={{ title: t('updatesHeader') }} />
          <Stack.Screen name="settings/today" options={{ title: t('sectionToday') }} />
          <Stack.Screen name="settings/account" options={{ title: t('seedAccount') }} />
          <Stack.Screen name="settings/following" options={{ title: t('following') }} />
          <Stack.Screen name="settings/sources" options={{ title: t('sectionSources') }} />
          <Stack.Screen name="settings/language" options={{ title: t('sectionLanguage') }} />
          <Stack.Screen name="settings/about" options={{ title: t('sectionAbout') }} />
        </Stack>
      </PaperProvider>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return <CloudProvider><LanguageProvider><ProviderDebugPreference><OnboardingProvider><NewsProvider><TodayProvider><UpdateProvider><AppLayout /></UpdateProvider></TodayProvider></NewsProvider></OnboardingProvider></ProviderDebugPreference></LanguageProvider></CloudProvider>;
}
