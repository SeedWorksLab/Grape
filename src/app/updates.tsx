import { useCallback, useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { ActivityIndicator, Button, List, Text } from 'react-native-paper';
import { Page } from '../components/page';
import { ALL_RELEASES_URL, fetchReleases, type GrapeRelease } from '../config/releases';

export default function Updates() {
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
    <Page eyebrow="Grape · early development" title="Updates & releases.">
      <Text variant="bodyLarge">Releases are checked against the official Grape GitHub repository. Automatic installation is not available yet.</Text>
      {loading ? <ActivityIndicator style={{ marginTop: 24 }} /> : <>
        {failed ? <Text accessibilityRole="alert" style={{ marginTop: 20 }}>Could not reach GitHub. Your saved news is unaffected.</Text> : null}
        <Text variant="titleMedium" style={{ marginTop: 24 }}>
          {latest ? `Latest stable: ${latest.tag}` : 'No stable release published yet'}
        </Text>
        {releases.map((release) => (
          <List.Item key={release.url}
            title={`${release.name} ${release.prerelease ? '· preview' : '· stable'}`}
            description={release.publishedAt ? new Date(release.publishedAt).toLocaleDateString() : release.tag}
            onPress={() => void Linking.openURL(release.url)}
            accessibilityLabel={`View ${release.name} on GitHub`} />
        ))}
        <Button onPress={() => void load()}>Check again</Button>
        <Button onPress={() => void Linking.openURL(ALL_RELEASES_URL)}>All releases on GitHub ↗</Button>
      </>}
    </Page>
  );
}
