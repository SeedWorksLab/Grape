import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Avatar, Card, Icon, List } from 'react-native-paper';
import { useCloud } from '../data/cloud-context';
import { useLanguage } from '../localization/language-context';

export function SeedAccountRow() {
  const { enabled, user, profile } = useCloud();
  const { t } = useLanguage();
  const router = useRouter();
  const connected = enabled && user !== null;
  return <Card mode="contained" style={{ marginBottom: 20 }}>
    <List.Item title={connected ? profile?.username || user.email || t('seedAccount') : t('seedAccount')}
      titleNumberOfLines={2} accessibilityRole="button" accessibilityLabel={t('seedAccount')}
      onPress={() => router.push('/settings/account')} testID="settings-seed-account"
      left={(props) => connected ? <View style={{ marginLeft: 16, justifyContent: 'center' }}>
        {profile?.picture ? <Avatar.Image size={40} source={{ uri: profile.picture }} /> : <Avatar.Icon size={40} icon="account-outline" />}
        <View style={{ position: 'absolute', right: -6, bottom: 0 }}><Icon source="cloud-check-outline" size={18} /></View>
      </View> : <List.Icon {...props} icon="cloud-outline" />}
      right={(props) => <List.Icon {...props} icon="chevron-right" />} />
  </Card>;
}
