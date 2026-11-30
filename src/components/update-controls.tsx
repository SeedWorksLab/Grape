import { Platform } from 'react-native';
import { Button, Dialog, List, Portal, Snackbar, Switch, Text } from 'react-native-paper';
import { useUpdates } from '../data/update-context';
import { useLanguage } from '../localization/language-context';

export function UpdateSettings() {
  const { enabled, ready, saving, toggle } = useUpdates();
  const { t } = useLanguage();
  if (Platform.OS !== 'android') return null;
  return <List.Item title={t('updateChecks')} description={t('updateChecksHint')} titleNumberOfLines={2}
    left={(props) => <List.Icon {...props} icon="update" />}
    right={() => <Switch value={enabled} disabled={!ready || saving} onValueChange={(value) => void toggle(value)}
      accessibilityRole="switch" accessibilityLabel={t('updateChecks')} />}
    testID="settings-check-updates" />;
}

export function CheckForUpdatesButton() {
  const { checking, installing, check } = useUpdates();
  const { t } = useLanguage();
  return <Button icon="update" mode="outlined" loading={checking} disabled={checking || installing}
    onPress={() => void check()}>{t('updateCheck')}</Button>;
}

export function UpdateNotifier() {
  const { update, installing, saving, message, dismiss, ignore, install, clearMessage } = useUpdates();
  const { t } = useLanguage();
  return <Portal>
    <Dialog visible={update !== null} dismissable={!installing} onDismiss={dismiss}>
      <Dialog.Title>{t('updateAvailable', { version: update?.version ?? '' })}</Dialog.Title>
      <Dialog.Content><Text>{t(installing ? 'updateDownloading' : Platform.OS === 'android' ? 'updateConfirm' : 'updateUnsupported')}</Text></Dialog.Content>
      <Dialog.Actions style={{ flexWrap: 'wrap' }}>
        <Button disabled={installing || saving} onPress={dismiss}>{t('updateLater')}</Button>
        <Button disabled={installing || saving} onPress={() => void ignore()}>{t('updateIgnore')}</Button>
        {Platform.OS === 'android' ? <Button disabled={installing || saving} loading={installing}
          onPress={() => void install()}>{t('updateNow')}</Button> : null}
      </Dialog.Actions>
    </Dialog>
    <Snackbar visible={message !== null} onDismiss={clearMessage} duration={8000}>
      {message ? t(message) : ''}
    </Snackbar>
  </Portal>;
}
