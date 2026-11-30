import { useRouter } from 'expo-router';
import { Button, Text } from 'react-native-paper';
import { useMemo, useState } from 'react';
import { Page } from '../../components/page';
import { useNews } from '../../data/news-context';
import { useLanguage } from '../../localization/language-context';
import { LOCALES } from '../../localization/translations';
import { WeatherWidget } from '../../components/weather';
import { FollowingSection } from '../../components/following';
import { Headline } from '../../components/headline';
import { suggestedHeadlines } from '../../services/topics';
import { useToday } from '../../data/today-context';

export default function Today() {
  const router = useRouter();
  const { language, t } = useLanguage();
  const { articles, decidedIds, queue, enabled, error, refreshing, refresh } = useNews();
  const remaining = articles.filter((article) => !decidedIds.has(article.id)).length;
  const selected = Object.values(enabled).some(Boolean);
  const { storageError } = useToday();
  const [showReason, setShowReason] = useState(false);
  const headlines = useMemo(() => suggestedHeadlines(articles, decidedIds), [articles, decidedIds]);
  return (
    <Page eyebrow={new Date().toLocaleDateString(LOCALES[language], { weekday: 'long', month: 'long', day: 'numeric' })}
      title={`${t(new Date().getHours() < 12 ? 'greetingMorning' : new Date().getHours() < 18 ? 'greetingAfternoon' : 'greetingEvening')}.`}>
      <WeatherWidget />
      <Text variant="titleLarge" style={{ fontFamily: 'serif', marginBottom: 12 }}>{t('dailyEdition')}</Text>
      {headlines.map((article, index) => <Headline key={article.id} article={article} lead={index === 0} />)}
      {headlines.length ? <>
        <Button accessibilityState={{ expanded: showReason }}
          onPress={() => setShowReason(!showReason)}>{t('headlineWhy')}</Button>
        {showReason ? <Text variant="bodySmall" style={{ marginVertical: 12 }}>{t('headlineReason')}</Text> : null}
      </> : selected ? <Text style={{ marginBottom: 16 }}>{t('headlinesEmpty')}</Text> : null}
      <Text variant="bodyLarge">{selected
        ? t('todayOverview', { headlines: remaining, saved: queue.length })
        : t('todayNoSources')}</Text>
      {error ? <Text accessibilityRole="alert" style={{ marginTop: 16 }}>
        {t(error === 'feed' ? 'feedError' : error === 'cache' ? 'cacheError' : 'storageError')}
      </Text> : null}
      <Button style={{ marginTop: 28 }} mode="contained" onPress={() => router.push(selected ? '/discover' : '/settings/sources')}>
        {t(selected ? 'reviewHeadlines' : 'choosePublishers')}
      </Button>
      <Button onPress={() => router.push('/queue')}>{t('openQueue')}</Button>
      {selected ? <Button loading={refreshing} disabled={refreshing} onPress={() => void refresh()}>{t('refreshSources')}</Button> : null}
      {storageError ? <Text accessibilityRole="alert">{t('todayStorageError')}</Text> : null}
      <FollowingSection />
    </Page>
  );
}
