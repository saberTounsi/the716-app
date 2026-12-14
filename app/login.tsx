import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { Button, Field } from '../src/components/ui';
import { useApp } from '../src/store/AppContext';
import { colors } from '../src/theme';

export default function Login() {
  const { login } = useApp();
  const [id, setId] = useState('');
  const [pwd, setPwd] = useState('');
  const [err, setErr] = useState('');

  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true); setErr('');
    try { await login(id, pwd); router.back(); } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 24 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: 30, fontWeight: '900', color: colors.dark }}>Bon retour 👋</Text>
        <Text style={{ color: colors.muted, marginTop: 6, marginBottom: 28 }}>Connectez-vous pour réserver, commander et cumuler vos points 716.</Text>
        <Field label="E-mail" value={id} onChangeText={setId} autoCapitalize="none" autoComplete="email" keyboardType="email-address" placeholder="vous@mail.com" />
        <Field label="Mot de passe" value={pwd} onChangeText={setPwd} secureTextEntry placeholder="••••••" />
        {!!err && <Text style={{ color: colors.danger, marginBottom: 12 }}>{err}</Text>}
        <Button title={busy ? 'Connexion…' : 'Se connecter'} onPress={submit} disabled={busy || !id || !pwd} />
        <View style={{ height: 14 }} />
        <Button title="Créer un compte" variant="outline" onPress={() => router.replace('/register')} />
        <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 24 }}>
          Bientôt : connexion par SMS, Google et Apple.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
