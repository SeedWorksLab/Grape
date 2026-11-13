import { Tabs } from 'expo-router';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useGrapeTheme } from '../../theme';

export default function TabsLayout() {
  const theme = useGrapeTheme();
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: theme.colors.primary,
      tabBarStyle: { backgroundColor: theme.colors.surface },
    }}>
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="weather-sunny" color={color} size={size} /> }} />
      <Tabs.Screen name="discover" options={{ title: 'Discover', tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="newspaper-variant-outline" color={color} size={size} /> }} />
      <Tabs.Screen name="queue" options={{ title: 'Queue', tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="bookmark-outline" color={color} size={size} /> }} />
      <Tabs.Screen name="settings" options={{ title: 'Sources', tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="tune" color={color} size={size} /> }} />
    </Tabs>
  );
}
