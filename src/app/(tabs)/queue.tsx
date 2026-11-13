import { useRouter } from 'expo-router';
import { Button, List, Text } from 'react-native-paper';
import { Page } from '../../components/page';
import { useNews } from '../../data/news-context';

export default function Queue() {
  const router = useRouter();
  const { queue } = useNews();
  return (
    <Page eyebrow="Saved for later" title="Your reading queue.">
      {queue.length ? <Button mode="contained" onPress={() => router.push('/reader')}>Start reading</Button>
        : <Text variant="bodyLarge">Nothing saved yet. Review headlines to build your edition.</Text>}
      {queue.map((item, index) => (
        <List.Item key={item.article.id} title={`${index + 1}. ${item.article.title}`}
          description={`${item.article.sourceName} · ${item.mode === 'excerpt' ? 'Feed excerpt' : 'Publisher article'}`}
          titleNumberOfLines={2} onPress={() => router.push({ pathname: '/reader', params: { id: item.article.id } })}
          accessibilityLabel={`Read ${item.article.title}`} />
      ))}
    </Page>
  );
}
