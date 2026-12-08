import { View } from 'react-native';
import { Divider, Switch, Text } from 'react-native-paper';
import { useProviderDebug } from '../data/provider-debug-context';
import { useLanguage } from '../localization/language-context';

export function ProviderDebugSetting() {
  const { enabled, busy, error, change } = useProviderDebug();
  const { t } = useLanguage();
  return <><Divider /><View style={{ margin: 16, gap: 8 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Text variant="titleMedium" style={{ flex: 1 }}>{t('debugTitle')}</Text>
      <Switch accessibilityLabel={t('debugTitle')} accessibilityHint={t('debugDisclosure')}
        value={enabled} disabled={busy} onValueChange={next => void change(next)} />
    </View>
    <Text variant="bodyMedium">{t('debugDisclosure')}</Text>
    {error ? <Text accessibilityRole="alert">{t('debugSettingError')}</Text> : null}
  </View></>;
}
