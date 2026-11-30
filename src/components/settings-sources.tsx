import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Button, Checkbox, Dialog, IconButton, List, Menu, Portal, Searchbar, Text, TextInput } from 'react-native-paper';
import { useNews } from '../data/news-context';
import { useLanguage } from '../localization/language-context';
import type { TranslationKey } from '../localization/translations';
import { SourceValidationError } from '../services/source-validation';
import type { NewsSource } from '../models/news';
import { Details } from './details';

export function SettingsSources() {
  const { t } = useLanguage();
  const { sources, enabled, error: feedError, toggleSource, addSource, deleteSource } = useNews();
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [feedUrl, setFeedUrl] = useState('');
  const [articleHost, setArticleHost] = useState('');
  const [deleting, setDeleting] = useState<NewsSource | null>(null);
  const [error, setError] = useState<TranslationKey | null>(null);
  const [saving, setSaving] = useState(false);
  const countries: Record<NonNullable<NewsSource['country']>, TranslationKey> = {
    Austria: 'countryAustria', Germany: 'countryGermany', UK: 'countryUK',
    US: 'countryUS', Hungary: 'countryHungary',
  };
  const selected = sources.filter((source) => enabled[source.id]);
  const filtered = sources.filter((source) =>
    `${source.name} ${source.country ?? ''} ${source.country ? t(countries[source.country]) : t('customSource')} ${source.feedUrl}`
      .toLowerCase().includes(search.trim().toLowerCase())
  );

  async function toggle(id: string) {
    setSaving(true);
    try {
      await toggleSource(id, !enabled[id]);
      setError(null);
    } catch {
      setError('toggleError');
    } finally {
      setSaving(false);
    }
  }

  async function add() {
    setSaving(true);
    try {
      await addSource(name, feedUrl, articleHost);
      setName('');
      setFeedUrl('');
      setArticleHost('');
      setFormOpen(false);
      setError(null);
    } catch (cause) {
      const validationKeys: Record<SourceValidationError['code'], TranslationKey> = {
        url: 'validationUrl', secure: 'validationSecure', name: 'validationName',
        domain: 'validationDomain', duplicate: 'validationDuplicate',
      };
      setError(cause instanceof SourceValidationError ? validationKeys[cause.code] : 'addError');
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!deleting) return;
    setSaving(true);
    try {
      await deleteSource(deleting.id);
      setError(null);
    } catch {
      setError('removeFeedError');
    } finally {
      setSaving(false);
      setDeleting(null);
    }
  }

  return (
    <View>
      <Details><Text variant="bodyMedium">{t('sourcesIntro')}</Text></Details>
      <View style={{ alignItems: 'flex-start', marginTop: 16 }}>
        <Menu visible={menuOpen} onDismiss={() => setMenuOpen(false)}
          anchor={<Button mode="outlined" icon="chevron-down" onPress={() => setMenuOpen(true)}>
            {t('selectedCount', { count: selected.length })}
          </Button>}>
          <Searchbar placeholder={t('sourceSearch')} value={search}
            onChangeText={setSearch} style={{ marginHorizontal: 8, marginBottom: 8 }}
            accessibilityLabel={t('sourceSearchA11y')} />
          <ScrollView style={{ maxHeight: 340, minWidth: 300 }} keyboardShouldPersistTaps="always">
            {filtered.map((source) => (
              <List.Item key={source.id} title={source.name}
                description={source.country ? t(countries[source.country]) : t('customSource')}
                onPress={() => { if (!saving) void toggle(source.id); }}
                left={() => <Checkbox status={enabled[source.id] ? 'checked' : 'unchecked'} disabled={saving} />}
                right={source.id.startsWith('custom:') ? () => (
                  <IconButton icon="delete-outline" accessibilityLabel={t('removeSourceA11y', { name: source.name })}
                    disabled={saving} onPress={() => { setMenuOpen(false); setDeleting(source); }} />
                ) : undefined}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: enabled[source.id] === true, disabled: saving }}
                accessibilityLabel={t(enabled[source.id] ? 'selectedA11y' : 'unselectedA11y', { name: source.name })} />
            ))}
            {!filtered.length ? <Text style={{ padding: 16 }}>{t('noMatchingSources')}</Text> : null}
          </ScrollView>
        </Menu>
      </View>
      <Text variant="bodySmall" style={{ marginTop: 12 }}>
        {selected.length ? t('selectedSummary', {
          names: selected.slice(0, 4).map((source) => source.name).join(', '),
          more: selected.length > 4 ? t('andMore', { count: selected.length - 4 }) : '',
        }) : t('noSelected')}
      </Text>
      <Button icon={formOpen ? 'chevron-up' : 'plus'} onPress={() => setFormOpen(!formOpen)}
        style={{ alignSelf: 'flex-start', marginTop: 18 }}>
        {t('addOwnFeed')}
      </Button>
      {formOpen ? (
        <View style={{ gap: 12, marginTop: 8 }}>
          <TextInput mode="outlined" label={t('publisherName')} value={name} onChangeText={setName} maxLength={100} />
          <TextInput mode="outlined" label={t('rssUrl')} value={feedUrl} onChangeText={setFeedUrl}
            autoCapitalize="none" autoCorrect={false} keyboardType="url" />
          <TextInput mode="outlined" label={t('articleDomain')} value={articleHost}
            onChangeText={setArticleHost} autoCapitalize="none" autoCorrect={false}
            placeholder="example.com" />
          <Text variant="bodySmall">{t('customFeedConsent')}</Text>
          <Details><Text variant="bodySmall">{t('domainHint')}</Text></Details>
          <Button mode="contained" disabled={saving} loading={saving} onPress={() => void add()}>{t('addFeed')}</Button>
        </View>
      ) : null}
      {error || feedError ? <Text accessibilityRole="alert" style={{ marginTop: 12 }}>
        {error ? t(error) : t(feedError === 'feed' ? 'feedError' : feedError === 'cache' ? 'cacheError' : 'storageError')}
      </Text> : null}
      <Portal>
        <Dialog visible={deleting !== null} onDismiss={() => setDeleting(null)}>
          <Dialog.Title>{t('removeFeedTitle')}</Dialog.Title>
          <Dialog.Content><Text>{t('removeFeedHint', { name: deleting?.name ?? '' })}</Text></Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDeleting(null)}>{t('cancel')}</Button>
            <Button disabled={saving} onPress={() => void remove()}>{t('remove')}</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}
