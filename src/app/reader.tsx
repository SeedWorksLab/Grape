import { useState } from 'react';
import { Linking } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Text } from 'react-native-paper';
import { Page } from '../components/page';
import { useNews } from '../data/news-context';
import { useLanguage } from '../localization/language-context';

export default function Reader() {
  const { t } = useLanguage();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { queue, remove } = useNews();
  const [index, setIndex] = useState(() => Math.max(0, queue.findIndex((item) => item.article.id === id)));
  const [error, setError] = useState(false);
  const currentIndex = Math.min(index, Math.max(0, queue.length - 1));
  const item = queue[currentIndex];

  async function discard() {
    if (!item) return;
    try {
      await remove(item.article.id);
      setError(false);
    } catch {
      setError(true);
    }
  }

  return (
    <Page eyebrow={item ? `${item.article.sourceName} · ${t('position', { index: currentIndex + 1, total: queue.length })}` : t('yourQueue')}
      title={item?.article.title ?? t('caughtUp')}>
      {item ? <>
        <Text variant="bodyLarge" style={{ lineHeight: 28 }}>
          {item.mode === 'excerpt'
            ? item.article.excerpt || t('excerptUnavailable')
            : t('articleAtPublisher')}
        </Text>
        {item.mode === 'excerpt' ? <Text variant="labelSmall" style={{ marginTop: 18 }}>{t('excerptDisclosure')}</Text> : null}
        <Button style={{ marginTop: 28 }} mode="contained" onPress={() => void Linking.openURL(item.article.url)}>
          {t('readAt', { name: item.article.sourceName })}
        </Button>
        <Button onPress={() => void discard()}>{t('removeQueue')}</Button>
        <Button disabled={currentIndex === 0} onPress={() => setIndex(currentIndex - 1)}>{t('previous')}</Button>
        <Button disabled={currentIndex >= queue.length - 1} onPress={() => setIndex(currentIndex + 1)}>{t('nextArticle')}</Button>
      </> : <Button onPress={() => router.back()}>{t('backQueue')}</Button>}
      {error ? <Text accessibilityRole="alert">{t('removeQueueError')}</Text> : null}
    </Page>
  );
}
