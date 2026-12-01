import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { useGrapeTheme } from '../theme';
import type { ReactNode } from 'react';

export function Page({ eyebrow, title, children }: {
  eyebrow: string; title: string; children: ReactNode;
}) {
  const theme = useGrapeTheme();
  return (
    <ScrollView style={{ backgroundColor: theme.colors.background }} contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled" automaticallyAdjustContentInsets={false}>
      <Text variant="labelLarge" style={{ color: theme.colors.primary, letterSpacing: 2 }}>{eyebrow.toUpperCase()}</Text>
      <Text variant="headlineLarge" style={{ color: theme.colors.onBackground, fontFamily: 'serif', marginTop: 8 }}>{title}</Text>
      <View style={[styles.rule, { backgroundColor: theme.colors.outline }]} />
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 22, paddingTop: 36, paddingBottom: 80, maxWidth: 720, width: '100%', alignSelf: 'center' },
  rule: { height: 1, marginVertical: 22 },
});
