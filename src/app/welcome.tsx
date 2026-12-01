import { useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, RadioButton, Text } from 'react-native-paper';
import { Page } from '../components/page';
import { useLanguage } from '../localization/language-context';
import { LANGUAGES, LANGUAGE_NAMES, type AppLanguage } from '../localization/translations';
import { useOnboarding } from '../data/onboarding-context';
import { useCloud } from '../data/cloud-context';

export default function Welcome() {
  const { language, changeLanguage, t } = useLanguage();
  const { advance } = useOnboarding();
  const { user } = useCloud();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const lock = useRef(false);
  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true); setError(false);
    try { await action(); } catch { setError(true); }
    finally { lock.current = false; setBusy(false); }
  }
  return <SafeAreaView style={{ flex: 1 }}>
    <Page eyebrow="Grape · SeedWorks Lab" title={t('welcomeTitle')}>
      <Text variant="bodyLarge" style={{ marginBottom: 28 }}>{t('welcomeBody')}</Text>
      <RadioButton.Group value={language} onValueChange={(value) =>
        void run(() => changeLanguage(value as AppLanguage))}>
        {LANGUAGES.map((code) => <RadioButton.Item key={code} value={code}
          label={LANGUAGE_NAMES[code]} disabled={busy} />)}
      </RadioButton.Group>
      <Button mode="outlined" icon="account-outline" disabled={busy} style={{ marginTop: 28 }}
        onPress={() => router.push('/settings/account')}>{t(user ? 'seedAccount' : 'welcomeAccount')}</Button>
      <Text variant="bodySmall" style={{ marginVertical: 12 }}>{t('welcomeOptional')}</Text>
      <Button mode="contained" loading={busy} disabled={busy} onPress={() => void run(async () => {
        await advance('tutorial');
        router.replace('/tutorial');
      })}>{t('welcomeContinue')}</Button>
      {error ? <Text accessibilityRole="alert">{t('tourError')}</Text> : null}
    </Page>
  </SafeAreaView>;
}
