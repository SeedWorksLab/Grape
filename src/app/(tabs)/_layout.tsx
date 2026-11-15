import { Tabs } from 'expo-router';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useGrapeTheme } from '../../theme';
import { useLanguage } from '../../localization/language-context';

export default function TabsLayout() {
  const theme = useGrapeTheme();
  const { t } = useLanguage();
  return (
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
  );
}
