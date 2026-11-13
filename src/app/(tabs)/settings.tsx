import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Button, List, Switch, Text } from 'react-native-paper';
import { Page } from '../../components/page';
import { SOURCES } from '../../config/sources';
import { useNews } from '../../data/news-context';

export default function Sources() {
  const router = useRouter();
  const { enabled, toggleSource } = useNews();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  async function toggle(id: string, value: boolean) {
    setSaving(true);
    try {
      await toggleSource(id, value);
      setError(null);
    } catch {
      setError('Could not update your sources. Please try again.');
    } finally {
      setSaving(false);
    }
  }
  return (
    <Page eyebrow="Your edition" title="Choose your sources.">
      <Text variant="bodyMedium">All sources start off. Choose which publishers Grape may contact. Saved items remain in your queue if a source is turned off.</Text>
      {SOURCES.map((source) => (
        <List.Item key={source.id} title={source.name} description="Publisher RSS headlines"
          right={() => <Switch disabled={saving} value={enabled[source.id] === true}
            accessibilityLabel={`Include ${source.name}`} onValueChange={(value) => void toggle(source.id, value)} />} />
      ))}
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
      <Text variant="bodySmall" style={{ marginTop: 24 }}>More publishers, followed topics and AI-assisted briefings are planned. No account or AI provider is connected.</Text>
      <Button style={{ marginTop: 24 }} onPress={() => router.push('/updates')}>Updates & release feed</Button>
    </Page>
  );
}
