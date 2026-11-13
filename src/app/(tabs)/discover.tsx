import { useState } from 'react';
import { ActivityIndicator, Text } from 'react-native-paper';
import { NewsCard } from '../../components/news-card';
import { Page } from '../../components/page';
import { useNews } from '../../data/news-context';
import type { Decision } from '../../models/news';
import { nextArticle } from '../../services/news';

export default function Discover() {
  const { articles, decidedIds, loading, choose, error } = useNews();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const article = nextArticle(articles, decidedIds);
  async function decide(decision: Decision) {
    if (!article || busy) return;
    setBusy(true);
    try {
      await choose(article, decision);
      setFailure(null);
    } catch {
      setFailure('Could not save your choice. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Page eyebrow="The edit" title="Take what matters.">
      {loading ? <ActivityIndicator /> : article
        ? <NewsCard key={article.id} article={article} busy={busy} onChoose={(decision) => void decide(decision)} />
        : <Text variant="bodyLarge">No new headlines. Refresh on Today or select more sources.</Text>}
      {failure || error ? <Text accessibilityRole="alert">{failure || error}</Text> : null}
    </Page>
  );
}
