import { invitationCode } from '../caretakers/invitation';
import { SafeAreaView } from 'react-native-safe-area-context';
import { night, palette, fonts, useReadableStyles, useThemePalette } from '../../shared/ui/theme';
import { Canopy } from '../../shared/ui/Canopy';
import { GrowingPlant } from '../../shared/ui/GrowingPlant';
import { SplitHeading } from '../../shared/ui/motion';
import { ActionButton } from '../../shared/ui/ActionButton';
import { useAccessibility } from '../../shared/accessibility/AccessibilityProvider';
import { useRef, useState } from 'react';
import { ScrollView, Text, TextInput, Pressable, StyleSheet, KeyboardAvoidingView, Platform, View, useWindowDimensions, type TextInputInstance } from 'react-native';
import { authenticate, type AccountSession } from './accountApi';
export function AccountScreen({ onConnected, onPreferences, onPrivacy, onOpenInvitation, initialMode = 'login', onBack }: { onOpenInvitation: (code: string) => void; onPrivacy: () => void; onConnected: (session: AccountSession) => void; onPreferences: () => void; initialMode?: 'login' | 'register'; onBack?: () => void }) {
  const styles = useReadableStyles(baseStyles);
  const colors = useThemePalette();
  const { width } = useWindowDimensions();
  const { settings } = useAccessibility();
  const wide = Platform.OS === 'web' && width >= 1000 && settings.textScale < 1.5;
  const passwordInput = useRef<TextInputInstance>(null);
  const confirmationInput = useRef<TextInputInstance>(null);
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [confirmation, setConfirmation] = useState('');
  const [invitationInput, setInvitationInput] = useState(''), [showInvitation, setShowInvitation] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const [invalidField, setInvalidField] = useState<'email' | 'password' | 'confirmation' | 'invitation'>();
  function fieldError(field: typeof invalidField, message: string) { setInvalidField(field); setError(message); }
  function clearError() { setInvalidField(undefined); setError(''); }
  function errorFor(field: typeof invalidField) {
    return error && invalidField === field ? <Text accessibilityRole="alert" style={styles.fieldError}>{error}</Text> : null;
  }
  // The seedling grows as the form fills in, and flowers once every field is valid.
  const emailOk = /^[^s@]+@[^s@]+.[^s@]+$/.test(email.trim());
  const passwordOk = password.length >= 12;
  const growthSteps = [emailOk ? 1 : email ? .35 : 0, Math.min(password.length / 12, 1), ...(mode === 'register' ? [passwordOk && confirmation === password ? 1 : confirmation ? .35 : 0] : [])];
  const growth = growthSteps.reduce((sum, step) => sum + step, 0) / growthSteps.length;
  function changeMode(next: 'login' | 'register') { setMode(next); clearError(); setPassword(''); setConfirmation(''); setShowPassword(false); }
  async function submit() {
    if (busy) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { fieldError('email', 'Renseignez une adresse e-mail valide, par exemple vous@exemple.fr.'); return; }
    if (password.length < 12 || password.length > 128) { fieldError('password', 'Le mot de passe doit contenir de 12 à 128 caractères.'); return; }
    if (mode === 'register' && password !== confirmation) { fieldError('confirmation', 'Les mots de passe ne correspondent pas.'); return; }
    setBusy(true); clearError();
    try { const session = await authenticate(mode, email.trim(), password); setPassword(''); setConfirmation(''); onConnected(session); }
    catch (error) { setError(error instanceof Error ? error.message : 'Connexion impossible.'); }
    finally { setBusy(false); }
  }
  return <SafeAreaView style={styles.page}><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView contentContainerStyle={[styles.content, wide && styles.contentWide]} keyboardShouldPersistTaps="handled">
    {wide ? <Canopy side="full" seed={11} style={styles.welcomeWide}>
      <Text style={[styles.brand, { color: night.text }]}>Phytolie<Text style={{ color: night.glow }}>.</Text></Text>
      <View style={styles.plantStage}><GrowingPlant progress={growth} height={330} /></View>
      <View style={styles.welcomeCopy}><SplitHeading text="Chaque plante a son rythme. Phytolie le retient pour vous." style={styles.welcomeTitle} delay={200} /><Text style={styles.welcomeText}>Arrosages, rempotages, lumière de chaque pièce : vos plantes et leurs prochains soins au même endroit.</Text></View>
    </Canopy> : <View style={styles.welcomeRow}><View style={styles.welcome}><Text style={styles.brand}>Phytolie<Text style={styles.dot}>.</Text></Text><Text style={styles.small}>Le carnet de soins de vos plantes.</Text></View><GrowingPlant progress={growth} height={150} /></View>}
    <View style={[styles.form, wide && styles.formWide]}>
      {onBack && <Pressable accessibilityRole="link" onPress={onBack} style={styles.accessibility}><Text style={styles.accessibilityText}>← Découvrir Phytolie</Text></Pressable>}
      <ActionButton title="J’ai reçu un accès à un jardin" secondary disabled={busy} onPress={() => setShowInvitation(value => !value)} />
      {showInvitation && <View style={styles.field}><Text style={styles.text}>Collez le lien ou le code reçu pour ouvrir le jardin sans connexion.</Text><Text style={styles.label}>Lien ou code du jardin partagé</Text><TextInput accessibilityLabel="Lien ou code du jardin partagé" editable={!busy} value={invitationInput} onChangeText={setInvitationInput} autoCapitalize="none" autoCorrect={false} style={styles.input} aria-invalid={invalidField === 'invitation'} />{errorFor('invitation')}<ActionButton title="Ouvrir le jardin partagé" secondary disabled={busy} onPress={() => { const code = invitationCode(invitationInput); if (!code) { fieldError('invitation', 'Lien ou code invalide. Copiez le lien complet reçu.'); return; } onOpenInvitation(code); }} /></View>}
      <View style={styles.tabs}>{([['login', 'Connexion'], ['register', 'Inscription']] as const).map(([value, label]) => <Pressable key={value} accessibilityRole="tab" accessibilityState={{ selected: mode === value, disabled: busy }} disabled={busy} onPress={() => changeMode(value)} style={[styles.tab, mode === value && styles.tabActive]}><Text style={[styles.tabText, mode === value && styles.tabActiveText]}>{label}</Text></Pressable>)}</View>
      <View style={styles.intro}><Text accessibilityRole="header" style={styles.title}>{mode === 'login' ? 'Heureux de vous revoir.' : 'Faisons pousser votre jardin.'}</Text><Text style={styles.text}>{mode === 'login' ? 'Connectez-vous pour retrouver vos plantes et leurs prochains soins.' : 'Créez votre compte pour conserver vos fiches et retrouver votre collection sur vos appareils.'}</Text></View>
      <Pressable accessibilityRole="button" disabled={busy} onPress={onPrivacy} style={styles.accessibility}><Text style={styles.accessibilityText}>Confidentialité et données personnelles (RGPD)</Text></Pressable>
      <View style={styles.field}><Text style={styles.label}>Adresse e-mail</Text><TextInput accessibilityLabel="Adresse e-mail" placeholder="vous@exemple.fr" placeholderTextColor={colors.muted} value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" returnKeyType="next" onSubmitEditing={() => passwordInput.current?.focus()} maxLength={254} editable={!busy} aria-invalid={invalidField === 'email'} style={styles.input} />{errorFor('email')}</View>
      <View style={styles.field}><Text style={styles.label}>Mot de passe</Text><View style={styles.passwordRow}><TextInput ref={passwordInput} accessibilityLabel="Mot de passe" value={password} onChangeText={setPassword} secureTextEntry={!showPassword} autoCapitalize="none" autoCorrect={false} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} returnKeyType={mode === 'login' ? 'go' : 'next'} onSubmitEditing={() => mode === 'login' ? void submit() : confirmationInput.current?.focus()} maxLength={128} editable={!busy} aria-invalid={invalidField === 'password'} style={[styles.input, styles.passwordInput]} /><Pressable accessibilityRole="button" accessibilityLabel={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} accessibilityState={{ expanded: showPassword }} onPress={() => setShowPassword(value => !value)} style={styles.reveal}><Text style={styles.revealText}>{showPassword ? 'Masquer' : 'Afficher'}</Text></Pressable></View>{errorFor('password') || <Text style={styles.small}>12 caractères minimum.</Text>}</View>
      {mode === 'register' && <View style={styles.field}><Text style={styles.label}>Confirmer le mot de passe</Text><TextInput ref={confirmationInput} accessibilityLabel="Confirmer le mot de passe" value={confirmation} onChangeText={setConfirmation} secureTextEntry={!showPassword} autoCapitalize="none" autoCorrect={false} autoComplete="new-password" returnKeyType="go" onSubmitEditing={() => void submit()} maxLength={128} editable={!busy} aria-invalid={invalidField === 'confirmation'} style={styles.input} />{errorFor('confirmation')}</View>}
      {!!error && !invalidField && <Text accessibilityRole="alert" accessibilityLiveRegion="assertive" style={styles.error}>{error}</Text>}
      <ActionButton fullWidth pending={busy} title={busy ? mode === 'login' ? 'Connexion en cours…' : 'Création du compte…' : mode === 'login' ? 'Se connecter →' : 'Créer mon compte →'} onPress={() => void submit()} />
      <Text style={styles.session}>Votre session dure jusqu’à 24 h et se ferme en quittant l’application. La récupération du mot de passe par e-mail n’est pas encore disponible.</Text>
      <View style={styles.footer}><Pressable accessibilityRole="button" onPress={onPreferences} style={styles.accessibility}><Text style={styles.accessibilityText}>Paramètres</Text><Text style={styles.small}>Taille du texte, contraste, animations →</Text></Pressable><Text style={styles.small}>Vous avez déjà un carnet local ? Vous pourrez l’importer après connexion dans Mon espace.</Text></View>
    </View>
  </ScrollView></KeyboardAvoidingView></SafeAreaView>;
}
const baseStyles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.paper }, content: { flexGrow: 1, padding: 24, paddingTop: 32, gap: 28, width: '100%', maxWidth: 620, alignSelf: 'center' }, contentWide: { maxWidth: 1360, flexDirection: 'row', padding: 36, gap: 72, alignItems: 'center' },
  welcome: { gap: 8, flexShrink: 1 }, plantStage: { alignItems: 'center', flex: 1, justifyContent: 'flex-end' }, welcomeRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }, welcomeWide: { flex: 1.2, alignSelf: 'stretch', minHeight: 640, borderRadius: 36, padding: 48, gap: 24, justifyContent: 'space-between' }, brand: { fontFamily: fonts.editorial, fontSize: 40, fontWeight: '600', color: palette.ink, letterSpacing: -1.8 }, dot: { color: palette.dew }, welcomeCopy: { gap: 20, maxWidth: 560 }, welcomeTitle: { fontFamily: fonts.editorial, fontSize: 52, lineHeight: 56, fontWeight: '300', color: night.text, letterSpacing: -2.2 }, welcomeText: { fontSize: 15, lineHeight: 24, color: night.soft, maxWidth: 440 },
  form: { gap: 22 }, formWide: { flex: 1, maxWidth: 480, paddingVertical: 24 }, tabs: { flexDirection: 'row', borderRadius: 14, padding: 5, backgroundColor: palette.sage, gap: 6 }, tab: { flex: 1, minHeight: 44, padding: 12, alignItems: 'center', justifyContent: 'center', borderRadius: 10 }, tabActive: { backgroundColor: palette.surface }, tabText: { color: palette.muted, fontSize: 14 }, tabActiveText: { color: palette.ink, fontWeight: '600' }, intro: { gap: 12 }, title: { fontFamily: fonts.editorial, fontSize: 34, lineHeight: 40, color: palette.ink, letterSpacing: -.9 }, text: { fontSize: 14, lineHeight: 22, color: palette.muted }, field: { gap: 9 }, label: { fontSize: 13, fontWeight: '600', color: palette.ink }, input: { backgroundColor: palette.surface, minHeight: 52, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: palette.line, color: palette.ink, fontSize: 16 }, passwordRow: { flexDirection: 'row', alignItems: 'center', gap: 8 }, passwordInput: { flex: 1, minWidth: 0 }, reveal: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 8 }, revealText: { color: palette.olive, fontSize: 12 }, small: { color: palette.muted, fontSize: 11, lineHeight: 18 }, session: { fontSize: 11, lineHeight: 18, color: palette.muted }, footer: { borderTopWidth: 1, borderColor: palette.line, paddingTop: 16, gap: 16 }, accessibility: { minHeight: 48, justifyContent: 'center', gap: 5 }, accessibilityText: { color: palette.olive, fontSize: 13, fontWeight: '600' }, fieldError: { color: palette.danger, fontSize: 14, lineHeight: 20 }, error: { color: palette.danger, fontSize: 14, lineHeight: 22, padding: 14, borderWidth: 1, borderColor: palette.danger, borderRadius: 12 },
});
