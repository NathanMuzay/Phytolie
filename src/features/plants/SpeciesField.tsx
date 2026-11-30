import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputInstance } from 'react-native';
import { ActionButton } from '../../shared/ui/ActionButton';
import { palette, useReadableStyles, useThemePalette } from '../../shared/ui/theme';
import { searchBotanicalSpecies } from './botanicalNames';

export function SpeciesField({ value, onChange, disabled = false, error }: { error?: string; value: string; onChange: (value: string) => void; disabled?: boolean }) {
  const styles = useReadableStyles(baseStyles);
  const colors = useThemePalette();
  const [searching, setSearching] = useState(false);
  const input = useRef<TextInputInstance>(null);
  useEffect(() => { if (error) input.current?.focus(); }, [error]);
  const suggestions = searching && !disabled ? searchBotanicalSpecies(value) : [];
  const label = 'Espèce (obligatoire)';

  return <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <TextInput
      ref={input}
      accessibilityLabel={label}
      aria-invalid={!!error}
      editable={!disabled}
      value={value}
      placeholder="Ex. Monstera ou langue de belle-mère"
      placeholderTextColor={colors.muted}
      onChangeText={text => { setSearching(true); onChange(text); }}
      style={[styles.input, !!error && styles.invalid]}
    />
    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    {searching && !disabled && value.trim().length >= 2 && <Text accessibilityLiveRegion="polite" style={styles.hint}>
      {suggestions.length ? 'Espèces du catalogue' : 'Vous pouvez saisir directement le nom de votre espèce.'}
    </Text>}
    {suggestions.map(item => <ActionButton key={item.scientific} secondary title={item.scientific} onPress={() => {
      setSearching(false);
      onChange(item.scientific);
    }} />)}
  </View>;
}

const baseStyles = StyleSheet.create({
  field: { gap: 8 },
  label: { color: palette.ink, fontSize: 14, fontWeight: '600' },
  input: { backgroundColor: palette.surface, color: palette.ink, borderColor: palette.line, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, minHeight: 48, fontSize: 16 },
  invalid: { borderColor: palette.danger },
  error: { color: palette.danger, fontSize: 14 },
  hint: { color: palette.muted, fontSize: 13 },
});
