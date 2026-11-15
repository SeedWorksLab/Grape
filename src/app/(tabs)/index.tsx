import { useRouter } from 'expo-router';
import { Image } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { Page } from '../../components/page';
import { useNews } from '../../data/news-context';
import { useLanguage } from '../../localization/language-context';
import { LOCALES } from '../../localization/translations';

export default function Today() {
  const router = useRouter();
  const { language, t } = useLanguage();
  const { articles, decidedIds, queue, enabled, error, refreshing, refresh } = useNews();
  const remaining = articles.filter((article) => !decidedIds.has(article.id)).length;
  const selected = Object.values(enabled).some(Boolean);
  return (
    <Page eyebrow={new Date().toLocaleDateString(LOCALES[language], { weekday: 'long', month: 'long', day: 'numeric' })}
      title={`${t(new Date().getHours() < 12 ? 'greetingMorning' : new Date().getHours() < 18 ? 'greetingAfternoon' : 'greetingEvening')}.`}>
      <Image source={require('../../../assets/grape-logo.jpg')}
        style={{ width: 64, height: 64, borderRadius: 16, marginBottom: 18 }}
        accessibilityLabel={t('logo')} accessibilityRole="image" />
      <Text variant="titleLarge" style={{ fontFamily: 'serif', marginBottom: 12 }}>{t('dailyEdition')}</Text>
      <Text variant="bodyLarge">{selected
        ? t('todayOverview', { headlines: remaining, saved: queue.length })
        : t('todayNoSources')}</Text>
      <Text variant="bodyMedium" style={{ marginTop: 20 }}>{t('todayDisclaimer')}</Text>
      {error ? <Text accessibilityRole="alert" style={{ marginTop: 16 }}>
        {t(error === 'feed' ? 'feedError' : error === 'cache' ? 'cacheError' : 'storageError')}
      </Text> : null}
      <Button style={{ marginTop: 28 }} mode="contained" onPress={() => router.push(selected ? '/discover' : '/settings')}>
        {t(selected ? 'reviewHeadlines' : 'choosePublishers')}
      </Button>
      <Button onPress={() => router.push('/queue')}>{t('openQueue')}</Button>
      {selected ? <Button loading={refreshing} disabled={refreshing} onPress={() => void refresh()}>{t('refreshSources')}</Button> : null}
    </Page>
  );
}
