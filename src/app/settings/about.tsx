import { Image, Platform, View } from 'react-native';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { Button, List, Text } from 'react-native-paper';
import { Page } from '../../components/page';
import { useLanguage } from '../../localization/language-context';
import { Details } from '../../components/details';

export default function AboutSettings() {
  const { t } = useLanguage();
  const router = useRouter();
  return <Page eyebrow="SeedWorks Lab" title={t('sectionAbout')}>
    <View style={{ alignItems: 'center', gap: 12, marginBottom: 24 }}>
      <Image source={require('../../../assets/grape-logo.jpg')}
        style={{ width: 80, height: 80, borderRadius: 20 }}
        accessibilityLabel={t('logo')} accessibilityRole="image" />
      <Text variant="headlineMedium" style={{ fontFamily: 'serif' }}>Grape</Text>
      <Text variant="labelLarge">SeedWorks Lab</Text>
    </View>
    <Text variant="bodyLarge">{t('aboutIntro')}</Text>
    <Details><Text variant="bodyMedium">{t('aboutPrivacy')}</Text></Details>
    <Text variant="titleMedium" style={{ marginTop: 24 }}>{t('aboutBuild')}</Text>
    <List.Item title={t('aboutVersion')} description={Constants.expoConfig?.version ?? '—'} />
    <List.Item title={t('aboutBuildNumber')} description={
      Constants.appOwnership !== 'expo' && Platform.OS !== 'web' ? Constants.nativeBuildVersion ?? '—' : '—'
    } />
    <List.Item title={t('aboutPlatform')} description={Platform.OS} />
    <List.Item title={t('aboutIdentifier')} description={
      Platform.OS === 'android' ? Constants.expoConfig?.android?.package ?? '—' : Constants.expoConfig?.slug ?? '—'
    } />
    <Button style={{ marginTop: 16 }} onPress={() => router.push('/updates')}>{t('aboutUpdates')}</Button>
  </Page>;
}
