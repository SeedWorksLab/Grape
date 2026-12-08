import { useState } from 'react';
import { Linking } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Text } from 'react-native-paper';
import { Page } from '../components/page';
import { useNews } from '../data/news-context';
import { useLanguage } from '../localization/language-context';
import { ArticleContent } from '../components/article-content';
import { useProviderDebug } from '../data/provider-debug-context';
import { ProviderDebugReader } from '../components/provider-debug-reader';

export default function Reader() {
  const { t } = useLanguage();
  const { enabled: providerDebug } = useProviderDebug();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { queue, remove } = useNews();
  const [index, setIndex] = useState(() => Math.max(0, queue.findIndex((item) => item.article.id === id)));
  const [error, setError] = useState(false);
  const [linkError, setLinkError] = useState(false);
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

  async function openLink(url: string) {
    try {
      await Linking.openURL(url);
      setLinkError(false);
    } catch { setLinkError(true); }
  }

  return (
    <Page key={item?.article.id} eyebrow={item ? `${item.article.sourceName} · ${t('position', { index: currentIndex + 1, total: queue.length })}` : t('yourQueue')}
      title={item?.article.title ?? t('caughtUp')}>
      {item ? <>
        <ArticleContent article={item.article} mode={item.mode} openLink={(url) => void openLink(url)} />
        {providerDebug ? <ProviderDebugReader key={item.article.id} url={item.article.url} /> : null}
        <Button style={{ marginTop: 28 }} mode="outlined" onPress={() => void openLink(item.article.url)}>
          {t('readAt', { name: item.article.sourceName })}
        </Button>
        <Button onPress={() => void discard()}>{t('removeQueue')}</Button>
        <Button disabled={currentIndex === 0} onPress={() => setIndex(currentIndex - 1)}>{t('previous')}</Button>
        <Button disabled={currentIndex >= queue.length - 1} onPress={() => setIndex(currentIndex + 1)}>{t('nextArticle')}</Button>
      </> : <Button onPress={() => router.back()}>{t('backQueue')}</Button>}
      {error ? <Text accessibilityRole="alert">{t('removeQueueError')}</Text> : null}
      {linkError ? <Text accessibilityRole="alert">{t('readerLinkError')}</Text> : null}
    </Page>
  );
}
