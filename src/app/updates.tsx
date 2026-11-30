import { useCallback, useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { ActivityIndicator, Button, List, Text } from 'react-native-paper';
import { Page } from '../components/page';
import { ALL_RELEASES_URL, fetchReleases, type GrapeRelease } from '../config/releases';
import { useLanguage } from '../localization/language-context';
import { LOCALES } from '../localization/translations';
import Constants from 'expo-constants';
import { useReleaseNotes } from '../updates/use-release-notes';
import { ReleaseNoteText } from '../components/release-note-text';
import { CheckForUpdatesButton, UpdateSettings } from '../components/update-controls';
import { Details } from '../components/details';

export default function Updates() {
  const { language, t } = useLanguage();
  const notesFeed = useReleaseNotes('Grape', Constants.expoConfig?.version ?? '', language);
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
      <CheckForUpdatesButton />
      <UpdateSettings />
      <Details><Text>{t('updatesIntro')}</Text></Details>
      <Text variant="titleMedium">{t('releaseNotes')}</Text>
      {notesFeed.loading ? <ActivityIndicator /> : null}
      {notesFeed.failed ? <Text accessibilityRole="alert">{t('notesOffline')}</Text> : null}
      {!notesFeed.loading && !notesFeed.entries.length ? <Text>{t('notesEmpty')}</Text> : null}
      {notesFeed.entries.map((entry) => (
        <List.Section key={entry.version}>
          <Text variant="titleMedium">{entry.version} · {new Date(entry.releasedAt).toLocaleDateString(LOCALES[language])}</Text>
          <ReleaseNoteText notes={entry.notes} />
        </List.Section>
      ))}
      <Button onPress={notesFeed.refresh} disabled={notesFeed.loading}>{t('refreshNotes')}</Button>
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
