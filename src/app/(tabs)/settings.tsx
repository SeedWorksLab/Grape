import { useState } from 'react';
import { Platform, View } from 'react-native';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { Button, List, RadioButton, SegmentedButtons, Text } from 'react-native-paper';
import { Page } from '../../components/page';
import { SettingsSources } from '../../components/settings-sources';
import { useLanguage } from '../../localization/language-context';
import { LANGUAGES, LANGUAGE_NAMES, type AppLanguage } from '../../localization/translations';

type Section = 'sources' | 'language' | 'about';

export default function Settings() {
  const router = useRouter();
  const { language, changeLanguage, t } = useLanguage();
  const [section, setSection] = useState<Section>('sources');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  async function selectLanguage(next: AppLanguage) {
    if (saving || language === next) return;
    setSaving(true);
    try {
      await changeLanguage(next);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Page eyebrow={t('settingsEyebrow')} title={t('settingsTitle')}>
      <SegmentedButtons value={section} onValueChange={(value) => setSection(value as Section)}
        buttons={[
          { value: 'sources', label: t('sectionSources') },
          { value: 'language', label: t('sectionLanguage') },
          { value: 'about', label: t('sectionAbout') },
        ]} style={{ marginBottom: 24 }} />
      {section === 'sources' ? <SettingsSources /> : null}
      {section === 'language' ? (
        <View>
          <Text variant="bodyMedium">{t('languageIntro')}</Text>
          <RadioButton.Group value={language} onValueChange={(value) => void selectLanguage(value as AppLanguage)}>
            {LANGUAGES.map((code) => (
              <RadioButton.Item key={code} label={LANGUAGE_NAMES[code]} value={code} disabled={saving} />
            ))}
          </RadioButton.Group>
          {error ? <Text accessibilityRole="alert">{t('languageSaveError')}</Text> : null}
        </View>
      ) : null}
      {section === 'about' ? (
        <View>
          <Text variant="bodyMedium">{t('aboutIntro')}</Text>
          <Text variant="titleMedium" style={{ marginTop: 24 }}>{t('aboutBuild')}</Text>
          <List.Item title={t('aboutVersion')} description={Constants.expoConfig?.version ?? '—'} />
          <List.Item title={t('aboutBuildNumber')} description={
            Constants.appOwnership !== 'expo' && Platform.OS !== 'web' ? Constants.nativeBuildVersion ?? '—' : '—'
          } />
          <List.Item title={t('aboutPlatform')} description={Platform.OS} />
          <List.Item title={t('aboutIdentifier')} description={
            Platform.OS === 'android' ? Constants.expoConfig?.android?.package ?? '—' : Constants.expoConfig?.slug ?? '—'
          } />
          <Text variant="bodySmall" style={{ marginTop: 12 }}>{t('aboutDevelopment')}</Text>
          <Button style={{ marginTop: 16 }} onPress={() => router.push('/updates')}>{t('aboutUpdates')}</Button>
        </View>
      ) : null}
    </Page>
  );
}
