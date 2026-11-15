import { useRouter } from 'expo-router';
import { Button, List, Text } from 'react-native-paper';
import { Page } from '../../components/page';
import { useNews } from '../../data/news-context';
import { useLanguage } from '../../localization/language-context';

export default function Queue() {
  const { t } = useLanguage();
  const router = useRouter();
  const { queue } = useNews();
  return (
    <Page eyebrow={t('queueEyebrow')} title={t('queueTitle')}>
      {queue.length ? <Button mode="contained" onPress={() => router.push('/reader')}>{t('startReading')}</Button>
        : <Text variant="bodyLarge">{t('queueEmpty')}</Text>}
      {queue.map((item, index) => (
        <List.Item key={item.article.id} title={`${index + 1}. ${item.article.title}`}
          description={`${item.article.sourceName} · ${t(item.mode === 'excerpt' ? 'feedExcerpt' : 'publisherArticle')}`}
          titleNumberOfLines={2} onPress={() => router.push({ pathname: '/reader', params: { id: item.article.id } })}
          accessibilityLabel={t('readA11y', { title: item.article.title })} />
      ))}
    </Page>
  );
}
