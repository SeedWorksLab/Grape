import { useState } from 'react';
import { View } from 'react-native';
import { ActivityIndicator, Avatar, Button, Card, Dialog, List, Portal, SegmentedButtons, Switch, Text, TextInput } from 'react-native-paper';
import { Page } from '../../components/page';
import { Details } from '../../components/details';
import { useCloud } from '../../data/cloud-context';
import { useLanguage } from '../../localization/language-context';
import { LOCALES, type TranslationKey } from '../../localization/translations';
import { cloudEn } from '../../localization/cloud';
import { seedCloudConfig } from '../../sync/config';

function errorKey(value: unknown): TranslationKey {
  const key = value instanceof Error ? value.message : '';
  return Object.prototype.hasOwnProperty.call(cloudEn, key) ? key as TranslationKey : 'cloudOperationFailed';
}
export default function SeedAccountSettings() {
  const { ready, custom, config } = useCloud();
  const { t } = useLanguage();
  return ready ? <SeedAccountForm key={`${custom}:${config.url}:${config.key}`} /> :
    <Page eyebrow="SeedWorks Lab" title={t('seedAccount')}><ActivityIndicator /></Page>;
}
function SeedAccountForm() {
  const cloud = useCloud();
  const { t, language } = useLanguage();
  const [mode, setMode] = useState(cloud.custom ? 'custom' : 'seed');
  const [url, setUrl] = useState(cloud.config.url);
  const [key, setKey] = useState(cloud.config.key);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [message, setMessage] = useState<TranslationKey | null>(null);
  async function run(action: () => Promise<void>) {
    setMessage(null);
    try { await action(); } catch (caught) { setMessage(errorKey(caught)); }
  }
  const disabled = !cloud.ready || cloud.busy || cloud.syncing;
  const projectSaved = mode === (cloud.custom ? 'custom' : 'seed') &&
    (mode === 'seed' || url.trim().replace(/\/$/, '') === cloud.config.url && key.trim() === cloud.config.key);
  return <Page eyebrow="SeedWorks Lab" title={t('seedAccount')}>
    <View style={{ gap: 16 }}>
      {!cloud.user ? <>
        <SegmentedButtons value={mode} onValueChange={setMode} buttons={[
          { value: 'seed', label: t('cloudSeed'), disabled },
          { value: 'custom', label: t('cloudCustom'), disabled },
        ]} />
        {mode === 'custom' ? <>
          <TextInput label={t('cloudProjectUrl')} value={url} onChangeText={setUrl} autoCapitalize="none" autoCorrect={false} disabled={disabled} />
          <TextInput label={t('cloudPublicKey')} value={key} onChangeText={setKey} autoCapitalize="none" autoCorrect={false} disabled={disabled} />
        </> : !seedCloudConfig().key ? <Text>{t('cloudSeedNotConfigured')}</Text> : null}
        <Button mode="outlined" disabled={disabled} onPress={() => void run(() =>
          cloud.configure(mode === 'custom', { url, key }))}>{t('cloudSaveProject')}</Button>
        <TextInput label={t('cloudEmail')} value={email} onChangeText={setEmail}
          autoCapitalize="none" autoComplete="email" keyboardType="email-address" disabled={disabled} />
        <TextInput label={t('cloudPassword')} value={password} onChangeText={setPassword}
          secureTextEntry autoComplete="current-password" disabled={disabled} />
        <Button mode="contained" disabled={disabled || !projectSaved || !email.trim() || !password} loading={cloud.busy}
          onPress={() => void run(async () => {
            try { await cloud.login(email, password); } finally { setPassword(''); }
          })}>{t('cloudLogin')}</Button>
      </> : <>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          {cloud.profile?.picture ? <Avatar.Image size={48} source={{ uri: cloud.profile.picture }} /> : <Avatar.Icon size={48} icon="account-outline" />}
          <View style={{ flex: 1 }}>
            <Text variant="titleLarge">{cloud.profile?.username || t('cloudUnknownProfile')}</Text>
            <Text>{cloud.user.email}</Text>
          </View>
        </View>
        <List.Item title={t('cloudSync')} right={() => <Switch value={cloud.enabled} disabled={cloud.busy}
          accessibilityLabel={t('cloudSync')} onValueChange={(value) => {
            if (value) setConfirm(true); else void run(() => cloud.enable(false));
          }} />} />
        <Details><Text>{t('cloudConsent')}</Text></Details>
        <Text variant="bodySmall">{cloud.config.url}</Text>
        {cloud.lastSync ? <Text variant="bodySmall">{t('cloudLastSync', {
          time: new Date(cloud.lastSync).toLocaleString(LOCALES[language]),
        })}</Text> : null}
        <Button mode="outlined" loading={cloud.syncing} disabled={disabled || !cloud.enabled}
          onPress={() => void run(cloud.sync)}>{t('cloudSyncNow')}</Button>
        <Button disabled={cloud.busy} onPress={() => void run(cloud.logout)}>{t('cloudLogout')}</Button>
        {cloud.conflicts.length ? <>
          <Text variant="titleMedium">{t('cloudConflicts')} · {cloud.conflicts.length}</Text>
          <Text variant="bodySmall">{t('cloudConflictHint')}</Text>
          {cloud.conflicts.map((conflict) => <Card key={`${conflict.kind}:${conflict.id}`} mode="outlined">
            <Card.Content style={{ gap: 12 }}>
              <Text variant="labelLarge">{conflict.kind}</Text>
              <Text numberOfLines={2}>{conflict.id}</Text>
              <Details><Text selectable>{conflict.local_payload}</Text><Text selectable>{conflict.remote_payload}</Text></Details>
              <Button disabled={disabled} onPress={() => void run(() => cloud.resolve(conflict.kind, conflict.id, 'local'))}>{t('cloudKeepLocal')}</Button>
              <Button disabled={disabled} onPress={() => void run(() => cloud.resolve(conflict.kind, conflict.id, 'remote'))}>{t('cloudUseRemote')}</Button>
            </Card.Content>
          </Card>)}
        </> : null}
      </>}
      {message || cloud.error ? <Text accessibilityRole="alert">{t(message ?? errorKey(new Error(cloud.error!)))}</Text> : null}
    </View>
    <Portal><Dialog visible={confirm} onDismiss={() => setConfirm(false)}>
      <Dialog.Title>{t('cloudEnableTitle')}</Dialog.Title>
      <Dialog.Content><Text>{t('cloudConsent')}</Text></Dialog.Content>
      <Dialog.Actions>
        <Button onPress={() => setConfirm(false)}>{t('cancel')}</Button>
        <Button disabled={disabled} onPress={() => {
          setConfirm(false); void run(() => cloud.enable(true));
        }}>{t('cloudEnable')}</Button>
      </Dialog.Actions>
    </Dialog></Portal>
  </Page>;
}
