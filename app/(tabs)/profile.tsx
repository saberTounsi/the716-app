import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, SectionTitle } from '../../src/components/ui';
import { useApp } from '../../src/store/AppContext';
import { colors, radius } from '../../src/theme';

// Programme de fidélité inspiré de Starbucks Rewards : 1 DT dépensé = 1 point.
const REWARDS = [
  { pts: 100, label: 'Un café offert ☕' },
  { pts: 250, label: 'Un dessert offert 🍰' },
  { pts: 500, label: 'Un Brunch 716 offert 🥐' },
];

export default function Profile() {
  const { user, logout, orders, reservations, redeemPoints } = useApp();

  if (!user) {
    return (
      <View style={{ flex: 1, padding: 24, justifyContent: 'center' }}>
        <Text style={{ fontSize: 26, fontWeight: '900', textAlign: 'center' }}>Mon compte</Text>
        <Text style={{ color: colors.muted, textAlign: 'center', marginVertical: 12 }}>Réservez plus vite, suivez vos commandes et gagnez des points à chaque visite.</Text>
        <Button title="Se connecter" onPress={() => router.push('/login')} />
        <View style={{ height: 12 }} />
        <Button title="Créer un compte" variant="outline" onPress={() => router.push('/register')} />
      </View>
    );
  }

  const redeem = (r: (typeof REWARDS)[number]) =>
    Alert.alert(`Utiliser ${r.pts} points ?`, `${r.label}\nÀ faire uniquement devant le serveur.`, [
      { text: 'Annuler' },
      {
        text: 'Utiliser', onPress: () => redeemPoints(r.pts)
          .then(() => Alert.alert('🎁 Récompense validée', `${r.label}\n\nMontrez cet écran au serveur.\n${new Date().toLocaleString('fr-FR')}`))
          .catch((e) => Alert.alert('Erreur', e.message)),
      },
    ]);

  const next = REWARDS.find((r) => r.pts > user.points);
  const progress = next ? user.points / next.pts : 1;

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <View style={styles.card716}>
        <Text style={{ color: colors.gold, letterSpacing: 5, fontWeight: '900', fontSize: 12 }}>CARTE FIDÉLITÉ 716</Text>
        <Text style={{ color: '#fff', fontSize: 22, fontWeight: '900', marginTop: 10 }}>{user.name}</Text>
        <Text style={{ color: '#BDB6AA' }}>{user.phone}</Text>
        <Text style={{ color: '#fff', fontSize: 34, fontWeight: '900', marginTop: 16 }}>{user.points} <Text style={{ fontSize: 16, color: colors.gold }}>points</Text></Text>
        <View style={styles.bar}><View style={[styles.barFill, { width: `${Math.min(100, progress * 100)}%` }]} /></View>
        <Text style={{ color: '#BDB6AA', marginTop: 6, fontSize: 12 }}>
          {next ? `Plus que ${next.pts - user.points} pts pour : ${next.label}` : 'Toutes les récompenses sont débloquées 🎉'}
        </Text>
      </View>

      <SectionTitle>Récompenses</SectionTitle>
      {REWARDS.map((r) => {
        const ok = user.points >= r.pts;
        return (
          <Card key={r.pts} style={{ marginBottom: 8, flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name={ok ? 'gift' : 'lock-closed-outline'} size={20} color={ok ? colors.gold : colors.muted} />
            <Text style={{ flex: 1, marginLeft: 10, fontWeight: '600' }}>{r.label}</Text>
            {ok
              ? <Text onPress={() => redeem(r)} style={{ color: '#fff', backgroundColor: colors.success, fontWeight: '700', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, overflow: 'hidden' }}>Utiliser · {r.pts}</Text>
              : <Text style={{ color: colors.muted, fontWeight: '700' }}>{r.pts} pts</Text>}
          </Card>
        );
      })}

      <SectionTitle>Mon activité</SectionTitle>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Card style={{ flex: 1, alignItems: 'center' }}><Text style={styles.big}>{reservations.length}</Text><Text style={{ color: colors.muted }}>réservations</Text></Card>
        <Card style={{ flex: 1, alignItems: 'center' }}><Text style={styles.big}>{orders.length}</Text><Text style={{ color: colors.muted }}>commandes</Text></Card>
      </View>

      <SectionTitle>Compte</SectionTitle>
      <Card>
        <Text style={{ color: colors.muted }}>E-mail</Text>
        <Text style={{ fontWeight: '600', marginBottom: 10 }}>{user.email}</Text>
        <Text style={{ color: colors.muted }}>Téléphone</Text>
        <Text style={{ fontWeight: '600' }}>{user.phone}</Text>
      </Card>

      {user.role !== 'client' && (
        <Button style={{ marginTop: 24 }} title="Espace restaurant (staff)" onPress={() => router.push('/staff')} />
      )}

      <Button style={{ marginTop: 12 }} variant="outline" title="Se déconnecter" onPress={() =>
        Alert.alert('Se déconnecter ?', '', [{ text: 'Annuler' }, { text: 'Oui', onPress: logout }])} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card716: { backgroundColor: colors.dark, borderRadius: radius.lg, padding: 22 },
  bar: { height: 8, backgroundColor: '#3A362F', borderRadius: 4, marginTop: 14, overflow: 'hidden' },
  barFill: { height: 8, backgroundColor: colors.gold, borderRadius: 4 },
  big: { fontSize: 28, fontWeight: '900' },
});
