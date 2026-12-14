import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { Button, Field } from '../src/components/ui';
import { useApp } from '../src/store/AppContext';
import { colors } from '../src/theme';

export default function Register() {
  const { register } = useApp();
  const [f, setF] = useState({ name: '', phone: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true); setErr('');
    try {
      const { needsConfirmation } = await register(f);
      if (needsConfirmation) {
        Alert.alert('Vérifiez vos e-mails 📬', `Un lien de confirmation a été envoyé à ${f.email}. Cliquez dessus puis connectez-vous.`);
        router.replace('/login');
      } else {
        router.back();
      }
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 24 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: 28, fontWeight: '900', color: colors.dark }}>Rejoignez The 716</Text>
        <Text style={{ color: colors.muted, marginTop: 6, marginBottom: 24 }}>🎁 50 points de bienvenue offerts à l’inscription.</Text>
        <Field label="Nom complet" value={f.name} onChangeText={set('name')} placeholder="Sami Ben Ali" />
        <Field label="Téléphone" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" placeholder="+216 22 123 456" />
        <Field label="E-mail" value={f.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" placeholder="vous@mail.com" />
        <Field label="Mot de passe" value={f.password} onChangeText={set('password')} secureTextEntry placeholder="6 caractères minimum" />
        {!!err && <Text style={{ color: colors.danger, marginBottom: 12 }}>{err}</Text>}
        <Button title={busy ? 'Création…' : 'Créer mon compte'} onPress={submit} disabled={busy} />
        <Text style={{ color: colors.muted, textAlign: 'center', marginTop: 18 }} onPress={() => router.replace('/login')}>
          Déjà un compte ? <Text style={{ color: colors.dark, fontWeight: '700' }}>Se connecter</Text>
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
