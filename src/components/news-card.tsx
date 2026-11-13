import { Linking, PanResponder, StyleSheet, View } from 'react-native';
import { useMemo } from 'react';
import { Button, Card, Text } from 'react-native-paper';
import type { Article, Decision } from '../models/news';
import { useGrapeTheme } from '../theme';

export function NewsCard({ article, onChoose, busy }: {
  article: Article; onChoose: (decision: Decision) => void; busy: boolean;
}) {
  const theme = useGrapeTheme();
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
            {article.excerpt || 'No excerpt supplied by this publisher.'}
          </Text>
          <Text variant="labelSmall" style={styles.date}>
            {article.publishedAt ? new Date(article.publishedAt).toLocaleString() : 'Publication time unavailable'}
          </Text>
          <Button accessibilityLabel={`Open ${article.sourceName} article at publisher`}
            onPress={() => void Linking.openURL(article.url)}>View source ↗</Button>
        </Card.Content>
      </Card>
      <Text variant="bodySmall" style={styles.hint}>Swipe left to skip · up for feed excerpt · right for publisher link</Text>
      <View style={styles.actions}>
        <Button mode="outlined" disabled={busy} accessibilityLabel="Skip this article" onPress={() => onChoose('skip')}>Skip</Button>
        <Button mode="outlined" disabled={busy} accessibilityLabel="Save publisher feed excerpt" onPress={() => onChoose('excerpt')}>Excerpt</Button>
        <Button mode="contained" disabled={busy} accessibilityLabel="Save full article link" onPress={() => onChoose('article')}>Save link</Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headline: { fontFamily: 'serif', marginVertical: 18, lineHeight: 37 },
  date: { marginTop: 18 },
  hint: { textAlign: 'center', marginVertical: 16 },
  actions: { flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
});
