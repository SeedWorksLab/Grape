import { Linking, PanResponder, StyleSheet, View } from 'react-native';
import { useMemo } from 'react';
import { Button, Card, Text } from 'react-native-paper';
import type { Article, Decision } from '../models/news';
import { useGrapeTheme } from '../theme';
import { useLanguage } from '../localization/language-context';
import { LOCALES } from '../localization/translations';
import { FollowArticleButton } from './following';

export function NewsCard({ article, onChoose, busy }: {
  article: Article; onChoose: (decision: Decision) => void; busy: boolean;
}) {
  const theme = useGrapeTheme();
  const { language, t } = useLanguage();
  const pan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) =>
      Math.abs(gesture.dx) > 25 || Math.abs(gesture.dy) > 25,
    onPanResponderRelease: (_, gesture) => {
      if (busy) return;
      if (gesture.dy < -85 && Math.abs(gesture.dy) > Math.abs(gesture.dx)) onChoose('excerpt');
      else if (gesture.dx > 85) onChoose('article');
      else if (gesture.dx < -85) onChoose('skip');
    },
  }), [busy, onChoose]);

  return (
    <View {...pan.panHandlers}>
      <Card style={{ backgroundColor: theme.colors.surface }} mode="contained">
        <Card.Content>
          <Text variant="labelLarge" style={{ color: theme.colors.primary }}>{article.sourceName.toUpperCase()}</Text>
          <Text variant="headlineMedium" style={[styles.headline, { color: theme.colors.onSurface }]}>
            {article.title}
          </Text>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            {article.excerpt || t('excerptMissing')}
          </Text>
          <Text variant="labelSmall" style={styles.date}>
            {article.publishedAt ? new Date(article.publishedAt).toLocaleString(LOCALES[language]) : t('timeMissing')}
          </Text>
          <Button accessibilityLabel={t('viewSourceA11y', { name: article.sourceName })}
            onPress={() => void Linking.openURL(article.url)}>{t('viewSource')}</Button>
          <FollowArticleButton title={article.title} />
        </Card.Content>
      </Card>
      <Text variant="bodySmall" style={styles.hint}>{t('swipeHint')}</Text>
      <View style={styles.actions}>
        <Button mode="outlined" disabled={busy} accessibilityLabel={t('skipA11y')} onPress={() => onChoose('skip')}>{t('skip')}</Button>
        <Button mode="outlined" disabled={busy} accessibilityLabel={t('excerptA11y')} onPress={() => onChoose('excerpt')}>{t('excerpt')}</Button>
        <Button mode="contained" disabled={busy} accessibilityLabel={t('saveLinkA11y')} onPress={() => onChoose('article')}>{t('saveLink')}</Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headline: { fontFamily: 'serif', marginVertical: 18, lineHeight: 37 },
  date: { marginTop: 18 },
  hint: { textAlign: 'center', marginVertical: 16 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 4 },
});
