import { useRouter } from 'expo-router';
import { Image } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { Page } from '../../components/page';
import { useNews } from '../../data/news-context';
import { morningGreeting } from '../../services/news';

export default function Today() {
  const router = useRouter();
  const { articles, decidedIds, queue, enabled, error, refreshing, refresh } = useNews();
  const remaining = articles.filter((article) => !decidedIds.has(article.id)).length;
  const selected = Object.values(enabled).some(Boolean);
  return (
    <Page eyebrow={new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
      title={`${morningGreeting(new Date().getHours())}.`}>
      <Image source={require('../../../assets/grape-logo.jpg')}
        style={{ width: 64, height: 64, borderRadius: 16, marginBottom: 18 }}
        accessibilityLabel="Grape logo" accessibilityRole="image" />
      <Text variant="titleLarge" style={{ fontFamily: 'serif', marginBottom: 12 }}>Your daily edition</Text>
      <Text variant="bodyLarge">{selected
        ? `There ${remaining === 1 ? 'is' : 'are'} ${remaining} ${remaining === 1 ? 'headline' : 'headlines'} to review and ${queue.length} saved ${queue.length === 1 ? 'item' : 'items'} in your queue.`
        : 'Choose your first publishers to build an edition. Grape will not contact a news source until you enable it.'}</Text>
      <Text variant="bodyMedium" style={{ marginTop: 20 }}>Headlines come from your chosen publishers. This is not an AI briefing or a verified breaking-news alert.</Text>
      {error ? <Text accessibilityRole="alert" style={{ marginTop: 16 }}>{error}</Text> : null}
      <Button style={{ marginTop: 28 }} mode="contained" onPress={() => router.push(selected ? '/discover' : '/settings')}>
        {selected ? 'Review headlines' : 'Choose publishers'}
      </Button>
      <Button onPress={() => router.push('/queue')}>Open reading queue</Button>
      {selected ? <Button loading={refreshing} disabled={refreshing} onPress={() => void refresh()}>Refresh sources</Button> : null}
    </Page>
  );
}
