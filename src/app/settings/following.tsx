import { useLocalSearchParams } from 'expo-router';
import { Page } from '../../components/page';
import { FollowedTopicsSettings } from '../../components/settings-following';
import { useLanguage } from '../../localization/language-context';

export default function FollowingSettings() {
  const { t } = useLanguage();
  const { title } = useLocalSearchParams<{ title?: string | string[] }>();
  const seed = (typeof title === 'string' ? title : '').slice(0, 200);
  return <Page eyebrow={t('tabSettings')} title={t('following')}>
    <FollowedTopicsSettings key={seed} initialTitle={seed} />
  </Page>;
}
