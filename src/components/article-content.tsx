import { View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import type { Article, QueueMode } from '../models/news';
import { authorizedBody, READER_SOURCE } from '../services/reader';
import { useLanguage } from '../localization/language-context';
import { LOCALES } from '../localization/translations';
import { Details } from './details';

export function ArticleContent({ article, mode, openLink }: {
  article: Article; mode: QueueMode; openLink: (url: string) => void;
}) {
  const { language, t } = useLanguage();
  const body = mode === 'article' ? authorizedBody(article) : null;
  return <View style={{ gap: 16 }}>
    {article.publishedAt ? <Text variant="labelSmall">
      {new Date(article.publishedAt).toLocaleString(LOCALES[language])}
    </Text> : null}
    {body ? <>
      <Text variant="bodyMedium">{article.sourceName} · {t('readerBy', { author: body.author })}</Text>
      <Button compact onPress={() => openLink(article.url)}>{t('readerOriginal')}</Button>
      <Button compact onPress={() => openLink(READER_SOURCE.licenseUrl)}>{t('readerLicense')}</Button>
      <Text variant="bodySmall">{t('readerChanges')}</Text>
      {body.paragraphs.map((paragraph, i) => <Text selectable key={i}
        variant="bodyLarge" style={{ lineHeight: 29 }}>{paragraph}</Text>)}
      {body.links.length ? <Details title={t('readerReferences')}>
        {body.links.map((link) => <Button key={link.url} onPress={() => openLink(link.url)}
          accessibilityLabel={`${link.label}: ${link.url}`}>{link.label}</Button>)}
      </Details> : null}
    </> : <>
      <Text selectable variant="bodyLarge" style={{ lineHeight: 28 }}>{article.excerpt || t('excerptUnavailable')}</Text>
      <Text variant="labelSmall">{t(mode === 'excerpt' ? 'excerptDisclosure' : 'readerFallback')}</Text>
    </>}
  </View>;
}
