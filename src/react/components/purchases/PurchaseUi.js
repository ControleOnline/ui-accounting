import React, { useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useStore } from '@store';
import { resolveThemePalette } from '@controleonline/ui-layout/src/styles/branding';
import { colors as baseColors } from '@controleonline/ui-layout/src/styles/colors';
import { purchaseText } from '../../domain/purchaseTexts';

export const usePurchasePalette = () => {
  const themeColors = useStore('theme').getters.colors;
  const { currentCompany } = useStore('people').getters;
  return useMemo(() => {
    const merged = { ...(themeColors || {}), ...(currentCompany?.theme?.colors || {}) };
    const palette = resolveThemePalette(merged, baseColors);
    return { ...palette, surface: merged.surface || merged.card || palette.white };
  }, [themeColors, currentCompany?.id]);
};

export function Button({ label, onPress, palette, primary = false, disabled = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, {
        borderColor: palette.primary,
        backgroundColor: primary ? palette.primary : palette.surface,
        opacity: disabled ? 0.5 : 1,
      }]}
    >
      <Text style={{ color: primary ? palette.white : palette.primary, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}

/** Loading, error (with retry) and empty states of a list. */
export function ListState({ loading, error, empty, onRetry, palette }) {
  if (loading) return <ActivityIndicator style={styles.state} color={palette.primary} />;
  if (error) {
    return (
      <View style={styles.state}>
        <Text style={{ color: palette.error }}>{`${purchaseText('loadError')}: ${error}`}</Text>
        <Button label={purchaseText('retry')} onPress={onRetry} palette={palette} />
      </View>
    );
  }
  return empty ? <Text style={[styles.state, { color: palette.textSecondary }]}>{empty}</Text> : null;
}

export const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { padding: 12, gap: 10, width: '100%', maxWidth: 900, alignSelf: 'center' },
  card: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 6 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  between: { justifyContent: 'space-between' },
  title: { fontSize: 15, fontWeight: '700' },
  button: { borderWidth: 1, borderRadius: 10, minHeight: 40, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  input: { borderWidth: 1, borderRadius: 10, minHeight: 40, paddingHorizontal: 10, flexGrow: 1 },
  state: { padding: 24, alignItems: 'center', textAlign: 'center', gap: 8 },
});
