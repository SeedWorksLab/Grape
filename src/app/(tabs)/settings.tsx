import { useRouter } from 'expo-router';
import { Card, Divider, List, Text } from 'react-native-paper';
import { Page } from '../../components/page';
import { useLanguage } from '../../localization/language-context';
import { UpdateSettings } from '../../components/update-controls';
import { SeedAccountRow } from '../../components/seed-account';
import { supportsProviderDebug } from '../../database/provider-debug';
import { ProviderDebugSetting } from '../../components/provider-debug-setting';

export default function Settings() {
  const router = useRouter();
  const { t } = useLanguage();

  return (
    <Page eyebrow={t('settingsEyebrow')} title={t('settingsTitle')}>
      <SeedAccountRow />
      <Card mode="contained" testID="settings-preferences-group" style={{ marginBottom: 20 }}>
        <List.Item title={t('sectionToday')}
          titleNumberOfLines={2} descriptionNumberOfLines={3}
          left={(props) => <List.Icon {...props} icon="weather-partly-cloudy" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => router.push('/settings/today')}
          accessibilityRole="button" accessibilityLabel={t('sectionToday')} testID="settings-today" />
        <Divider />
        <List.Item title={t('following')}
          titleNumberOfLines={2}
          left={(props) => <List.Icon {...props} icon="bookmark-multiple-outline" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => router.push('/settings/following')}
          accessibilityRole="button" accessibilityLabel={t('following')} testID="settings-following" />
        <Divider />
        <List.Item title={t('sectionSources')}
          titleNumberOfLines={2} descriptionNumberOfLines={3}
          left={(props) => <List.Icon {...props} icon="newspaper-variant-outline" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => router.push('/settings/sources')}
          accessibilityRole="button" accessibilityLabel={t('sectionSources')} testID="settings-sources" />
        <Divider />
        <List.Item title={t('sectionLanguage')}
          titleNumberOfLines={2} descriptionNumberOfLines={3}
          left={(props) => <List.Icon {...props} icon="translate" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => router.push('/settings/language')}
          accessibilityRole="button" accessibilityLabel={t('sectionLanguage')} testID="settings-language" />
      </Card>
      <Card mode="contained" testID="settings-information-group">
        <List.Item title={t('tutorial')}
          left={(props) => <List.Icon {...props} icon="gesture-swipe" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => router.push('/tutorial')}
          accessibilityRole="button" accessibilityLabel={t('tutorial')} testID="settings-tutorial" />
        <Divider />
        <UpdateSettings />
        <List.Item title={t('aboutUpdates')}
          titleNumberOfLines={2} descriptionNumberOfLines={3}
          left={(props) => <List.Icon {...props} icon="gift-outline" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => router.push('/updates')}
          accessibilityRole="button" accessibilityLabel={t('aboutUpdates')} testID="settings-updates" />
        <Divider />
        <List.Item title={t('sectionAbout')}
          titleNumberOfLines={2} descriptionNumberOfLines={3}
          left={(props) => <List.Icon {...props} icon="information-outline" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => router.push('/settings/about')}
          accessibilityRole="button" accessibilityLabel={t('sectionAbout')} testID="settings-about" />
        {supportsProviderDebug() ? <ProviderDebugSetting /> : null}
      </Card>
      <Text variant="labelMedium" style={{ marginTop: 24, textAlign: 'center' }}>Grape · SeedWorks Lab</Text>
    </Page>
  );
}
