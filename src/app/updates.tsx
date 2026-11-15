import { useCallback, useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { ActivityIndicator, Button, List, Text } from 'react-native-paper';
import { Page } from '../components/page';
import { ALL_RELEASES_URL, fetchReleases, type GrapeRelease } from '../config/releases';
import { useLanguage } from '../localization/language-context';
import { LOCALES } from '../localization/translations';

export default function Updates() {
  const { language, t } = useLanguage();
  const [releases, setReleases] = useState<GrapeRelease[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      setReleases(await fetchReleases());
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    let active = true;
    fetchReleases()
      .then((result) => { if (active) { setReleases(result); setFailed(false); } })
      .catch(() => { if (active) setFailed(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const latest = releases.find((release) => !release.prerelease);
  return (
    <Page eyebrow={t('updatesEyebrow')} title={t('updatesTitle')}>
      <Text variant="bodyLarge">{t('updatesIntro')}</Text>
      {loading ? <ActivityIndicator style={{ marginTop: 24 }} /> : <>
        {failed ? <Text accessibilityRole="alert" style={{ marginTop: 20 }}>{t('updatesFailed')}</Text> : null}
        <Text variant="titleMedium" style={{ marginTop: 24 }}>
          {latest ? t('latestStable', { tag: latest.tag }) : t('noStable')}
        </Text>
        {releases.map((release) => (
          <List.Item key={release.url}
            title={`${release.name} · ${t(release.prerelease ? 'preview' : 'stable')}`}
            description={release.publishedAt ? new Date(release.publishedAt).toLocaleDateString(LOCALES[language]) : release.tag}
            onPress={() => void Linking.openURL(release.url)}
            accessibilityLabel={t('viewRelease', { name: release.name })} />
        ))}
        <Button onPress={() => void load()}>{t('checkAgain')}</Button>
        <Button onPress={() => void Linking.openURL(ALL_RELEASES_URL)}>{t('allReleases')}</Button>
      </>}
    </Page>
  );
}
