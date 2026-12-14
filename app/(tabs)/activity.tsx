import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { Button, Card, Chip } from '../../src/components/ui';
import { Reservation, STATUS_LABEL, useApp } from '../../src/store/AppContext';
import { colors, formatTND } from '../../src/theme';
import { fmtDateTime, fmtLong } from '../../src/utils';

const RES_LABEL: Record<Reservation['status'], [string, string]> = {
  confirmed: ['À venir', colors.success],
  seated: ['Honorée', colors.muted],
  cancelled: ['Annulée', colors.danger],
  no_show: ['Non honorée', colors.danger],
};

export default function Activity() {
  const { user, branches, reservations, orders, cancelReservation, refreshOrders, refreshReservations } = useApp();
  const [tab, setTab] = useState<'resa' | 'cmd'>('resa');
  const [refreshing, setRefreshing] = useState(false);
  const area = (id: string) => branches.find((b) => b.id === id)?.area ?? id;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refreshOrders(), refreshReservations()]);
    setRefreshing(false);
  }, [refreshOrders, refreshReservations]);

  if (!user) {
    return (
      <View style={{ flex: 1, padding: 24, justifyContent: 'center' }}>
        <Text style={{ fontSize: 22, fontWeight: '900', textAlign: 'center' }}>Vos réservations et commandes</Text>
        <Text style={{ color: colors.muted, textAlign: 'center', marginVertical: 12 }}>Connectez-vous pour les retrouver ici.</Text>
        <Button title="Se connecter" onPress={() => router.push('/login')} />
      </View>
    );
  }

  const cancel = (r: Reservation) =>
    Alert.alert('Annuler la réservation ?', 'Annulation gratuite jusqu’à 2 h avant.', [
      { text: 'Non' },
      { text: 'Oui, annuler', style: 'destructive', onPress: () => cancelReservation(r.id).catch((e) => Alert.alert('Erreur', e.message)) },
    ]);

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      <View style={{ flexDirection: 'row', marginBottom: 16 }}>
        <Chip label={`Réservations (${reservations.length})`} active={tab === 'resa'} onPress={() => setTab('resa')} />
        <Chip label={`Commandes (${orders.length})`} active={tab === 'cmd'} onPress={() => setTab('cmd')} />
      </View>

      {tab === 'resa' && (reservations.length === 0
        ? <Empty text="Aucune réservation pour l’instant." cta="Réserver une table" onPress={() => router.push('/reserve')} />
        : reservations.map((r) => {
          const upcoming = r.status === 'confirmed' && new Date(r.startsAt).getTime() > Date.now();
          const [label, color] = r.status === 'confirmed' && !upcoming ? ['Passée', colors.muted] : RES_LABEL[r.status];
          return (
            <Card key={r.id} style={{ marginBottom: 12, opacity: r.status === 'cancelled' ? 0.55 : 1 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontWeight: '800', fontSize: 16 }}>{area(r.branchId)}</Text>
                <Text style={{ color, fontWeight: '700' }}>{label}</Text>
              </View>
              <Text style={{ marginTop: 6 }}>📅 {fmtLong(r.startsAt)}</Text>
              <Text>🪑 Table {r.tableCode}{r.zone ? ` · ${r.zone}` : ''} · {r.guests} pers.</Text>
              {r.note && <Text style={{ color: colors.muted }}>📝 {r.note}</Text>}
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6 }}>Réf. {r.ref}</Text>
              {upcoming && (
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                  <Button style={{ flex: 1, height: 42 }} variant="outline" title="Annuler" onPress={() => cancel(r)} />
                  <Button style={{ flex: 1, height: 42 }} title="Pré-commander" onPress={() => router.push('/menu')} />
                </View>
              )}
            </Card>
          );
        }))}

      {tab === 'cmd' && (orders.length === 0
        ? <Empty text="Aucune commande pour l’instant." cta="Voir la carte" onPress={() => router.push('/menu')} />
        : orders.map((o) => (
          <Pressable key={o.id} onPress={() => router.push(`/order/${o.id}`)}>
            <Card style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontWeight: '800', fontSize: 16 }}>Commande #{o.ref}</Text>
                <Text style={{ fontWeight: '800' }}>{formatTND(o.total)}</Text>
              </View>
              <Text style={{ color: colors.muted, marginTop: 4 }}>{fmtDateTime(o.createdAt)} · {area(o.branchId)} · {o.lines.reduce((n, l) => n + l.qty, 0)} article(s)</Text>
              <Text style={{ marginTop: 6, color: o.status === 'cancelled' ? colors.danger : colors.success, fontWeight: '700' }}>{STATUS_LABEL[o.status]}</Text>
            </Card>
          </Pressable>
        )))}
    </ScrollView>
  );
}

function Empty({ text, cta, onPress }: { text: string; cta: string; onPress: () => void }) {
  return (
    <Card style={{ alignItems: 'center', paddingVertical: 30 }}>
      <Text style={{ color: colors.muted, marginBottom: 16 }}>{text}</Text>
      <Button title={cta} onPress={onPress} />
    </Card>
  );
}
