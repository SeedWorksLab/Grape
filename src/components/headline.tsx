import { useState, type ReactNode } from 'react';
import { Linking, View } from 'react-native';
import { Button, Divider, Text } from 'react-native-paper';
import { useNews } from '../data/news-context';
import { useLanguage } from '../localization/language-context';
import { LOCALES } from '../localization/translations';
import type { Article } from '../models/news';

export function Headline({ article, lead = false, children }: {
  article: Article; lead?: boolean; children?: ReactNode;
}) {
  const { t, language } = useLanguage();
  const { choose, queue } = useNews();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const saved = queue.some((item) => item.article.id === article.id);
  return <View style={{ gap: 10, marginVertical: 8 }}>
    <Text variant="labelLarge">{article.sourceName}</Text>
    <Text variant={lead ? 'headlineLarge' : 'titleLarge'} style={{ fontFamily: 'serif' }}>{article.title}</Text>
    <Text variant="bodySmall">{article.publishedAt
      ? new Date(article.publishedAt).toLocaleString(LOCALES[language]) : t('timeMissing')}</Text>
    {lead && article.excerpt ? <>
      <Text numberOfLines={4}>{article.excerpt}</Text>
      <Text variant="labelSmall">{t('excerptDisclosure')}</Text>
    </> : null}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      <Button accessibilityLabel={t('viewSourceA11y', { name: article.sourceName })}
        onPress={() => {
          setError(false);
          void Linking.openURL(article.url).catch(() => setError(true));
        }}>{t('viewSource')}</Button>
      <Button disabled={busy || saved} loading={busy} onPress={() => {
        setBusy(true); setError(false);
        void choose(article, 'article').catch(() => setError(true)).finally(() => setBusy(false));
      }}>{t('saveLink')}</Button>
    </View>
    {error ? <Text accessibilityRole="alert">{t('decisionError')}</Text> : null}
    {children}
    <Divider />
  </View>;
}
