// "Mon espace" card where a signed-in person writes, edits or removes their public review.
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ActionButton } from '../../shared/ui/ActionButton';
import { palette, space, useReadableStyles, useThemePalette } from '../../shared/ui/theme';
import { deleteReview, loadMyReview, saveReview, type AccountSession, type Review } from '../accounts/accountApi';

export function ReviewEditor({ session }: { session: AccountSession }) {
  const styles = useReadableStyles(baseStyles);
  const colors = useThemePalette();
  const [saved, setSaved] = useState<Review | null>(null);
  const [name, setName] = useState(''), [rating, setRating] = useState(0), [text, setText] = useState('');
  const [busy, setBusy] = useState(false), [status, setStatus] = useState(''), [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    loadMyReview(session).then(({ review }) => {
      if (!active || !review) return;
      setSaved(review); setName(review.name); setRating(review.rating); setText(review.text);
    }).catch(() => {});
    return () => { active = false; };
  }, [session]);
  async function publish() {
    if (!name.trim()) { setError('Indiquez un prénom ou un pseudo.'); return; }
    if (!rating) { setError('Choisissez une note.'); return; }
    if (text.trim().length < 10) { setError('Votre avis doit faire au moins 10 caractères.'); return; }
    setBusy(true); setError(''); setStatus('');
    try { const { review } = await saveReview(session, { name, rating, text }); setSaved(review); setStatus(saved ? 'Avis modifié.' : 'Merci ! Votre avis est publié sur la page d’accueil.'); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Publication impossible.'); }
    finally { setBusy(false); }
  }
  async function remove() {
    setBusy(true); setError(''); setStatus('');
    try { await deleteReview(session); setSaved(null); setRating(0); setText(''); setStatus('Avis supprimé.'); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Suppression impossible.'); }
    finally { setBusy(false); }
  }
  return <View style={styles.card}>
    <Text accessibilityRole="header" style={styles.title}>{saved ? 'Votre avis' : 'Donner votre avis'}</Text>
    <Text style={styles.hint}>Publié sur la page d’accueil avec votre prénom, jamais votre e-mail.</Text>
    <View style={styles.field}><Text style={styles.label}>Prénom ou pseudo</Text>
      <TextInput accessibilityLabel="Prénom ou pseudo" value={name} onChangeText={setName} maxLength={40} editable={!busy} placeholder="Léa" placeholderTextColor={colors.muted} style={styles.input} /></View>
    <View style={styles.field}><Text style={styles.label}>Note</Text>
      <View accessibilityRole="radiogroup" aria-label="Note sur 5" style={styles.stars}>
        {[1, 2, 3, 4, 5].map(value => <Pressable key={value} accessibilityRole="radio" accessibilityLabel={`${value} sur 5`} aria-checked={rating === value} accessibilityState={{ checked: rating === value, disabled: busy }} disabled={busy} onPress={() => setRating(value)} style={styles.star}>
          <Text style={[styles.starText, { color: value <= rating ? colors.terracotta : colors.line }]}>★</Text>
        </Pressable>)}
      </View></View>
    <View style={styles.field}><Text style={styles.label}>Votre avis</Text>
      <TextInput accessibilityLabel="Votre avis" value={text} onChangeText={setText} maxLength={400} multiline editable={!busy} placeholder="Ce que Phytolie a changé pour vos plantes…" placeholderTextColor={colors.muted} style={[styles.input, styles.area]} />
      <Text style={styles.hint}>{text.trim().length} / 400</Text></View>
    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    {!!status && <Text accessibilityLiveRegion="polite" style={styles.hint}>{status}</Text>}
    <View style={styles.row}>
      <ActionButton title={saved ? 'Mettre à jour' : 'Publier mon avis'} pending={busy} onPress={() => void publish()} />
      {saved && <ActionButton title="Supprimer" secondary disabled={busy} onPress={() => void remove()} />}
    </View>
  </View>;
}

const baseStyles = StyleSheet.create({
  card: { padding: 24, borderRadius: 14, backgroundColor: palette.surface, gap: 15, borderWidth: 1, borderColor: palette.line },
  title: { fontSize: 20, fontWeight: '600', color: palette.ink },
  hint: { fontSize: 13, lineHeight: 20, color: palette.muted },
  field: { gap: 8 },
  label: { fontSize: 13, color: palette.olive, fontWeight: '600' },
  input: { backgroundColor: palette.paper, borderWidth: 1, borderColor: palette.line, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, minHeight: 48, fontSize: 16, color: palette.ink },
  area: { minHeight: 110, textAlignVertical: 'top' },
  stars: { flexDirection: 'row', gap: space.xs },
  star: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  starText: { fontSize: 28, lineHeight: 32 },
  error: { fontSize: 14, color: palette.danger },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
