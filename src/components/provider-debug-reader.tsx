import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import type { ReaderBlock } from '../services/provider-article';
import { useLanguage } from '../localization/language-context';

export function ProviderDebugReader({ url }: { url: string }) {
  const { t } = useLanguage();
  const [blocks, setBlocks] = useState<ReaderBlock[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function extract() {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError(false);
    try {
      const { fetchProviderArticle } = await import('../services/provider-debug');
      const result = await fetchProviderArticle(url, controller.signal);
      if (!controller.signal.aborted) setBlocks(result);
    } catch {
      if (!controller.signal.aborted) setError(true);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
      request.current = null;
    }
  }

  return <View style={{ gap: 16 }}>
    <Text variant="titleMedium">{t('debugTitle')}</Text>
    <Text>{t('debugDisclosure')}</Text>
    {!blocks.length ? <Button mode="outlined" loading={loading} disabled={loading}
      onPress={() => void extract()}>{t('debugExtract')}</Button> : null}
    {error ? <Text accessibilityRole="alert">{t('debugUnavailable')}</Text> : null}
    {blocks.length ? <Text selectable variant="labelMedium">{t('debugResult')} · {url}</Text> : null}
    {blocks.map(({ kind, text }, index) => <Text key={index} selectable
      accessibilityRole={kind === 'heading' ? 'header' : undefined}
      variant={kind === 'heading' ? 'titleLarge' : 'bodyLarge'} style={styles[kind]}>{text}</Text>)}
  </View>;
}

const styles = StyleSheet.create({
  paragraph: { lineHeight: 29 },
  heading: { marginTop: 10 },
  quote: { lineHeight: 29, fontStyle: 'italic', paddingStart: 16, borderStartWidth: 2 },
  item: { lineHeight: 26, paddingStart: 12 },
});
