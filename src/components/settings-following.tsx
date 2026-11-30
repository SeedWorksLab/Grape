import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Button, Card, Text } from 'react-native-paper';
import { useToday } from '../data/today-context';
import { useNews } from '../data/news-context';
import { useLanguage } from '../localization/language-context';
import { storyUpdates } from '../services/topics';
import { FollowStoryForm } from './following';
import { Details } from './details';

export function FollowedTopicsSettings({ initialTitle = '' }: { initialTitle?: string }) {
  const { stories, removeStory, storageError, ready } = useToday();
  const { articles } = useNews();
  const { t } = useLanguage();
  const [error, setError] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(Boolean(initialTitle));
  const [seedTitle, setSeedTitle] = useState(initialTitle);
  const updates = useMemo(() => stories.map((story) => ({ story, matches: storyUpdates(story, articles) })), [stories, articles]);

  return <View style={{ gap: 16 }}>
    <Details><Text>{t('followingIntro')}</Text></Details>
    {storageError ? <Text accessibilityRole="alert">{t('todayStorageError')}</Text> : null}
    {updates.map(({ story, matches }) => <Card key={story.id} mode="outlined">
      <Card.Content style={{ gap: 12 }}>
        <Text variant="titleLarge">{story.name}</Text>
        <Text variant="bodySmall">{t('followCount', { count: matches.length })}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          <Button disabled={removing !== null} onPress={() => {
            setAdding(false);
            setEditing(editing === story.id ? null : story.id);
          }}>{t('followEdit')}</Button>
          <Button disabled={removing !== null || editing === story.id} onPress={() => {
            setRemoving(story.id);
            setError(false);
            void removeStory(story.id).catch(() => setError(true)).finally(() => setRemoving(null));
          }}>{t('followRemove', { name: story.name })}</Button>
        </View>
        {editing === story.id ? <FollowStoryForm existing={story} onDone={() => setEditing(null)} /> : null}
      </Card.Content>
    </Card>)}
    {error ? <Text accessibilityRole="alert">{t('followSaveError')}</Text> : null}
    <Button icon={adding ? 'chevron-up' : 'plus'} disabled={!ready} onPress={() => {
      setEditing(null);
      setAdding(!adding);
    }}>{t('followAdd')}</Button>
    {adding ? <FollowStoryForm initialTitle={seedTitle} onDone={() => {
      setAdding(false);
      setSeedTitle('');
    }} /> : null}
  </View>;
}
