import { useState } from 'react';
import { ActivityIndicator, Text } from 'react-native-paper';
import { NewsCard } from '../../components/news-card';
import { Page } from '../../components/page';
import { useNews } from '../../data/news-context';
import type { Decision } from '../../models/news';
import { nextArticle } from '../../services/news';
import { useLanguage } from '../../localization/language-context';

export default function Discover() {
  const { t } = useLanguage();
  const { articles, decidedIds, loading, choose, error } = useNews();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState(false);
  const article = nextArticle(articles, decidedIds);
  async function decide(decision: Decision) {
    if (!article || busy) return;
    setBusy(true);
    try {
      await choose(article, decision);
      setFailure(false);
    } catch {
      setFailure(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Page eyebrow={t('discoverEyebrow')} title={t('discoverTitle')}>
      {loading ? <ActivityIndicator /> : article
        ? <NewsCard key={article.id} article={article} busy={busy} onChoose={(decision) => void decide(decision)} />
        : <Text variant="bodyLarge">{t('discoverEmpty')}</Text>}
      {failure || error ? <Text accessibilityRole="alert">{failure ? t('decisionError') :
        t(error === 'feed' ? 'feedError' : error === 'cache' ? 'cacheError' : 'storageError')}</Text> : null}
    </Page>
  );
}
