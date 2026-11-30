import { Page } from '../../components/page';
import { WeatherSettingsPanel } from '../../components/weather';
import { useLanguage } from '../../localization/language-context';

export default function TodaySettings() {
  const { t } = useLanguage();
  return <Page eyebrow={t('tabSettings')} title={t('sectionToday')}>
    <WeatherSettingsPanel />
  </Page>;
}
