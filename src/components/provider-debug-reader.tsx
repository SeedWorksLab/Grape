import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { fetchProviderText } from '../services/provider-debug';
import { PROVIDER_DEBUG } from '../config/provider-debug';

export function ProviderDebugReader({ url }: { url: string }) {
  const [paragraphs, setParagraphs] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function extract() {
    if (!PROVIDER_DEBUG) return;
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError('');
    try {
      const result = await fetchProviderText(url, controller.signal);
      if (!controller.signal.aborted) setParagraphs(result);
    } catch (reason) {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Extraction failed');
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  if (!PROVIDER_DEBUG) return null;
  return <View style={{ gap: 16 }}>
    <Text variant="titleMedium">Provider debug mode — experimental</Text>
    <Text>Not officially endorsed by Grape or SeedWorks Lab. For feature checking only,
      not for regular users or daily use. Continuing requests this publisher’s page
      and exposes your IP address. Text may be incomplete or include unrelated material.
      No publisher permission or legal authorization is implied. Results are not saved or synced.</Text>
    <Button mode="outlined" loading={loading} disabled={loading}
      onPress={() => void extract()}>Acknowledge &amp; test article extraction</Button>
    {error ? <Text accessibilityRole="alert">{error}</Text> : null}
    {paragraphs.length ? <Text>Experimental extracted text · {url}</Text> : null}
    {paragraphs.map((text, index) => <Text key={index} selectable variant="bodyLarge"
      style={{ lineHeight: 29 }}>{text}</Text>)}
  </View>;
}
