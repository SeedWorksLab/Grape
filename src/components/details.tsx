import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { Button } from 'react-native-paper';
import { useLanguage } from '../localization/language-context';

export function Details({ children, title }: { children: ReactNode; title?: string }) {
  const [open, setOpen] = useState(false);
  const { t } = useLanguage();
  return <View>
    <Button compact style={{ alignSelf: 'flex-start' }} accessibilityState={{ expanded: open }}
      onPress={() => setOpen(!open)}>{title ?? t('details')}</Button>
    {open ? children : null}
  </View>;
}
