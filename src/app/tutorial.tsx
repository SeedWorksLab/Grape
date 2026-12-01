import { useRef, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, List, Switch, Text } from 'react-native-paper';
import { Page } from '../components/page';
import { NewsCard } from '../components/news-card';
import { useLanguage } from '../localization/language-context';
import { useOnboarding } from '../data/onboarding-context';
import type { Decision } from '../models/news';

const pages = [
  ['tourSourcesTitle', 'tourSourcesBody'],
  ['tourDiscoverTitle', 'tourDiscoverBody'],
  ['tourQueueTitle', 'tourQueueBody'],
  ['tourTodayTitle', 'tourTodayBody'],
] as const;

export default function Tutorial() {
  const { t } = useLanguage();
  const { advance } = useOnboarding();
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(false);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const lock = useRef(false);
  async function finish() {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(false);
    try { await advance('done'); router.replace('/'); }
    catch { setError(true); }
    finally { lock.current = false; setBusy(false); }
  }
  const page = pages[index];
  return <SafeAreaView style={{ flex: 1 }}>
    <Page key={index} eyebrow={`${t('tutorial')} · ${index + 1} / ${pages.length}`} title={t(page[0])}>
      <Text variant="bodyLarge" style={{ marginBottom: 24 }}>{t(page[1])}</Text>
      {index === 0 ? <List.Item title={t('tourDemoSource')}
        right={() => <Switch value={selected} onValueChange={setSelected}
          accessibilityLabel={t('tourDemoSource')} />} /> : null}
      {index === 1 ? <>
        <Text variant="labelMedium" style={{ marginBottom: 12 }}>{t('tourDemo')}</Text>
        <NewsCard practice busy={false} onChoose={setDecision} article={{
          id: 'tutorial', sourceId: 'tutorial', sourceName: t('tourDemoSource'),
          title: t('tourDemoTitle'), excerpt: t('tourDemoExcerpt'),
          url: 'https://example.com/', publishedAt: null,
        }} />
        {decision ? <Text accessibilityLiveRegion="polite" style={{ marginTop: 16 }}>
          {t(decision === 'skip' ? 'tourSkipped' : decision === 'excerpt' ? 'tourExcerptSaved' : 'tourLinkSaved')}
        </Text> : null}
      </> : null}
      {index === 2 ? decision && decision !== 'skip' ? <Card mode="contained">
        <Card.Content>
          <Text variant="labelMedium">{t('tourDemo')}</Text>
          <Text variant="titleLarge" style={{ marginVertical: 12 }}>{t('tourDemoTitle')}</Text>
          <Text>{t(decision === 'excerpt' ? 'tourDemoExcerpt' : 'publisherArticle')}</Text>
        </Card.Content>
      </Card> : <Text>{t('tourQueueEmpty')}</Text> : null}
      {index === 3 ? <List.Item title={t('tabToday')} left={(props) =>
        <List.Icon {...props} icon="weather-sunny" />} /> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 32, gap: 12 }}>
        <Button disabled={busy || index === 0} onPress={() => setIndex(index - 1)}>{t('tourBack')}</Button>
        <Button mode="contained" loading={busy} disabled={busy} onPress={() => {
          if (index === pages.length - 1) void finish();
          else setIndex(index + 1);
        }}>{t(index === pages.length - 1 ? 'tourDone' : 'tourNext')}</Button>
      </View>
      <Button disabled={busy} onPress={() => void finish()} style={{ marginTop: 12 }}>{t('tourSkip')}</Button>
      {error ? <Text accessibilityRole="alert">{t('tourError')}</Text> : null}
    </Page>
  </SafeAreaView>;
}
