import { Ionicons } from '@expo/vector-icons';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from '../src/store/AppContext';
import { colors } from '../src/theme';

function Root() {
  const { ready, configured } = useApp();
  // Charge la police d'icônes avant d'afficher l'app (sinon icônes vides sur certains Android)
  const [fontsLoaded, fontError] = useFonts(Ionicons.font);
  if (!ready || (!fontsLoaded && !fontError)) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.dark }}><ActivityIndicator color={colors.gold} /></View>;
  }
  if (!configured) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: 28, backgroundColor: colors.bg }}>
        <Text style={{ fontSize: 22, fontWeight: '900' }}>Configuration requise</Text>
        <Text style={{ marginTop: 10, color: colors.muted, lineHeight: 21 }}>
          Copiez .env.example en .env, renseignez EXPO_PUBLIC_SUPABASE_URL et EXPO_PUBLIC_SUPABASE_ANON_KEY
          (Supabase → Project Settings → API), puis relancez « npx expo start -c ».
        </Text>
      </View>
    );
  }
  return (
    <Stack screenOptions={{ headerTintColor: colors.dark, headerStyle: { backgroundColor: colors.bg }, contentStyle: { backgroundColor: colors.bg }, headerBackTitle: 'Retour' }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ presentation: 'modal', title: 'Connexion' }} />
      <Stack.Screen name="register" options={{ presentation: 'modal', title: 'Créer un compte' }} />
      <Stack.Screen name="item/[id]" options={{ presentation: 'modal', title: '' }} />
      <Stack.Screen name="cart" options={{ presentation: 'modal', title: 'Mon panier' }} />
      <Stack.Screen name="order/[id]" options={{ title: 'Suivi de commande' }} />
      <Stack.Screen name="staff" options={{ title: 'Espace restaurant' }} />
    </Stack>
  );
}

export default function Layout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="dark" />
        <Root />
      </AppProvider>
    </SafeAreaProvider>
  );
}
