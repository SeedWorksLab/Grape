import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { Button } from 'react-native-paper';
import { useLanguage } from '../localization/language-context';

export function Details({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { t } = useLanguage();
  return <View>
    <Button compact style={{ alignSelf: 'flex-start' }} accessibilityState={{ expanded: open }}
      onPress={() => setOpen(!open)}>{t('details')}</Button>
    {open ? children : null}
  </View>;
}
