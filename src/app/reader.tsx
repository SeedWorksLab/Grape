import { useState } from 'react';
import { Linking } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Text } from 'react-native-paper';
import { Page } from '../components/page';
import { useNews } from '../data/news-context';

export default function Reader() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { queue, remove } = useNews();
  const [index, setIndex] = useState(() => Math.max(0, queue.findIndex((item) => item.article.id === id)));
  const [error, setError] = useState<string | null>(null);
  const currentIndex = Math.min(index, Math.max(0, queue.length - 1));
  const item = queue[currentIndex];

  async function discard() {
    if (!item) return;
    try {
      await remove(item.article.id);
      setError(null);
    } catch {
      setError('Could not remove this item.');
    }
  }

  return (
    <Page eyebrow={item ? `${item.article.sourceName} · ${currentIndex + 1} of ${queue.length}` : 'Your queue'}
      title={item?.article.title ?? 'All caught up.'}>
      {item ? <>
        <Text variant="bodyLarge" style={{ lineHeight: 28 }}>
          {item.mode === 'excerpt'
            ? item.article.excerpt || 'This publisher did not provide a feed excerpt.'
            : 'The full article is available at the publisher. Open the original to read it.'}
        </Text>
        {item.mode === 'excerpt' ? <Text variant="labelSmall" style={{ marginTop: 18 }}>Publisher feed excerpt · not an AI summary</Text> : null}
        <Button style={{ marginTop: 28 }} mode="contained" onPress={() => void Linking.openURL(item.article.url)}>
          Read at {item.article.sourceName} ↗
        </Button>
        <Button onPress={() => void discard()}>Remove from queue</Button>
        <Button disabled={currentIndex === 0} onPress={() => setIndex(currentIndex - 1)}>Previous</Button>
        <Button disabled={currentIndex >= queue.length - 1} onPress={() => setIndex(currentIndex + 1)}>Next article</Button>
      </> : <Button onPress={() => router.back()}>Back to queue</Button>}
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
    </Page>
  );
}
