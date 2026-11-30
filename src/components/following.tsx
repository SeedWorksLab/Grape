import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Text, TextInput } from 'react-native-paper';
import { useToday } from '../data/today-context';
import { useNews } from '../data/news-context';
import { useLanguage } from '../localization/language-context';
import { createStory, storyUpdates } from '../services/topics';
import { Headline } from './headline';
import type { FollowedStory } from '../models/today';
import { Details } from './details';

export function FollowStoryForm({ initialTitle = '', onDone, existing }: {
  initialTitle?: string; onDone?: () => void; existing?: FollowedStory;
}) {
  const { t } = useLanguage();
  const { addStory, ready } = useToday();
  const [name, setName] = useState(existing?.name ?? initialTitle.slice(0, 100));
  const [query, setQuery] = useState(existing?.query ?? initialTitle.slice(0, 200));
  const [aliases, setAliases] = useState(existing?.aliases.join(', ') ?? '');
  const [excluded, setExcluded] = useState(existing?.exclusions.join(', ') ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<'followInvalid' | 'followSaveError' | null>(null);
  async function submit() {
    let story;
    try { story = createStory(name, query, aliases, excluded); }
    catch { setError('followInvalid'); return; }
    setBusy(true);
    setError(null);
    try {
      await addStory(existing ? { ...story, id: existing.id, createdAt: existing.createdAt } : story);
      setName(''); setQuery(''); setAliases(''); setExcluded('');
      onDone?.();
    } catch { setError('followSaveError'); }
    finally { setBusy(false); }
  }
  return <View style={{ gap: 12 }}>
    <TextInput label={t('followName')} value={name} onChangeText={setName} maxLength={100} disabled={busy} />
    <TextInput label={t('followQuery')} value={query} onChangeText={setQuery} maxLength={200} disabled={busy} />
    <Details><View style={{ gap: 12 }}>
      <TextInput label={t('followAliases')} value={aliases} onChangeText={setAliases} maxLength={500} disabled={busy} />
      <TextInput label={t('followExclude')} value={excluded} onChangeText={setExcluded} maxLength={500} disabled={busy} />
      <Text>{t('followHelp')}</Text>
    </View></Details>
    {error ? <Text accessibilityRole="alert">{t(error)}</Text> : null}
    <Button mode="contained" loading={busy} disabled={busy || !ready}
      onPress={() => void submit()}>{t(existing ? 'followEdit' : 'followAdd')}</Button>
  </View>;
}

export function FollowArticleButton({ title }: { title: string }) {
  const { t } = useLanguage();
  const router = useRouter();
  return <Button onPress={() => router.push({
    pathname: '/settings/following', params: { title: title.slice(0, 200) },
  })}>{t('followArticle')}</Button>;
}

export function FollowingSection() {
  const { stories } = useToday();
  const { articles } = useNews();
  const { t } = useLanguage();
  const router = useRouter();
  const updates = useMemo(() => stories.map((story) => ({ story, matches: storyUpdates(story, articles) })), [stories, articles]);
  return <View style={{ gap: 16, marginTop: 28 }}>
    <Text variant="headlineSmall" style={{ fontFamily: 'serif', textDecorationLine: 'underline' }}
      accessibilityRole="link" onPress={() => router.push('/settings/following')} testID="following-settings-link">
      {t('following')} ›
    </Text>
    {updates.filter(({ matches }) => matches.length > 0).map(({ story, matches }) => <View key={story.id}>
        <Text variant="labelLarge">{t('followUpdates', { name: story.name })}</Text>
        {matches.slice(0, 5).map((match) => <View key={match.article.id} style={{ gap: 8 }}>
          <Headline article={match.article}>
            <Details><Text variant="labelMedium">{t('followMatch', { terms: match.matched.join(', ') })}</Text></Details>
          </Headline>
        </View>)}
    </View>)}
  </View>;
}
