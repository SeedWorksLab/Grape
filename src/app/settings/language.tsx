import { useRef, useState } from 'react';
import { RadioButton, Text } from 'react-native-paper';
import { Page } from '../../components/page';
import { useLanguage } from '../../localization/language-context';
import { LANGUAGES, LANGUAGE_NAMES, type AppLanguage } from '../../localization/translations';
import { Details } from '../../components/details';

export default function LanguageSettings() {
  const { language, changeLanguage, t } = useLanguage();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const lock = useRef(false);

  async function selectLanguage(next: AppLanguage) {
    if (lock.current || language === next) return;
    lock.current = true;
    setSaving(true);
    setError(false);
    try { await changeLanguage(next); }
    catch { setError(true); }
    finally { lock.current = false; setSaving(false); }
  }

  return <Page eyebrow={t('tabSettings')} title={t('sectionLanguage')}>
    <Details><Text variant="bodyMedium">{t('languageIntro')}</Text></Details>
    <RadioButton.Group value={language} onValueChange={(value) => void selectLanguage(value as AppLanguage)}>
      {LANGUAGES.map((code) => (
        <RadioButton.Item key={code} label={LANGUAGE_NAMES[code]} value={code} disabled={saving} />
      ))}
    </RadioButton.Group>
    {error ? <Text accessibilityRole="alert">{t('languageSaveError')}</Text> : null}
  </Page>;
}
