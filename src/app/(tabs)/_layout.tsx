import { Redirect, Tabs } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivityIndicator, Button, Text } from 'react-native-paper';
import { useOnboarding } from '../../data/onboarding-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useGrapeTheme } from '../../theme';
import { useLanguage } from '../../localization/language-context';

export default function TabsLayout() {
  const theme = useGrapeTheme();
  const { t } = useLanguage();
  const { stage, error, reload } = useOnboarding();
  if (!stage) return <SafeAreaView style={{ flex: 1, padding: 36 }}>
    {error ? <><Text accessibilityRole="alert">{t('tourError')}</Text>
      <Button onPress={reload}>{t('tourRetry')}</Button></> : <ActivityIndicator />}
  </SafeAreaView>;
  if (stage !== 'done') return <Redirect href={stage === 'welcome' ? '/welcome' : '/tutorial'} />;
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <Tabs screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarStyle: { backgroundColor: theme.colors.surface },
      }}>
        <Tabs.Screen name="index" options={{ title: t('tabToday'), tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="weather-sunny" color={color} size={size} /> }} />
        <Tabs.Screen name="discover" options={{ title: t('tabDiscover'), tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="newspaper-variant-outline" color={color} size={size} /> }} />
        <Tabs.Screen name="queue" options={{ title: t('tabQueue'), tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="bookmark-outline" color={color} size={size} /> }} />
        <Tabs.Screen name="settings" options={{ title: t('tabSettings'), tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="cog-outline" color={color} size={size} /> }} />
      </Tabs>
    </SafeAreaView>
  );
}
