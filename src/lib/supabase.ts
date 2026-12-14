import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

/** false tant que le fichier .env n'est pas rempli (voir .env.example) */
export const isConfigured = !!url && !!anonKey;

export const supabase = createClient(url || 'https://example.supabase.co', anonKey || 'missing-key', {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Recommandé par Supabase pour React Native : ne rafraîchir le jeton que quand l'app est au premier plan.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

/** Message d'erreur lisible (les fonctions SQL renvoient des messages en français) */
export const errMsg = (e: unknown) => {
  const m = (e as { message?: string })?.message ?? String(e);
  if (/Invalid login credentials/i.test(m)) return 'E-mail ou mot de passe incorrect.';
  if (/User already registered/i.test(m)) return 'Un compte existe déjà avec cet e-mail.';
  if (/Email not confirmed/i.test(m)) return 'Confirmez d’abord votre e-mail (lien reçu par mail).';
  if (/Network request failed|Failed to fetch/i.test(m)) return 'Pas de connexion internet.';
  return m;
};
