import { Page } from '../../components/page';
import { SettingsSources } from '../../components/settings-sources';
import { useLanguage } from '../../localization/language-context';

export default function SourcesSettings() {
  const { t } = useLanguage();
  return <Page eyebrow={t('tabSettings')} title={t('sectionSources')}>
    <SettingsSources />
  </Page>;
}
