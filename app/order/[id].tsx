import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { Button, Card } from '../../src/components/ui';
import { MODE_LABEL, ORDER_FLOW, STATUS_LABEL, useApp } from '../../src/store/AppContext';
import { colors, formatTND } from '../../src/theme';
import { fmtDateTime } from '../../src/utils';

export default function OrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { orders, branches } = useApp(); // mis à jour en temps réel par AppContext

  const o = orders.find((x) => x.id === id);
  if (!o) return <Text style={{ padding: 24 }}>Commande introuvable.</Text>;
  const step = ORDER_FLOW.indexOf(o.status);
  const branch = branches.find((b) => b.id === o.branchId);
  const lastLabel = o.mode === 'delivery' ? 'Livrée' : o.mode === 'takeaway' ? 'Récupérée' : 'Servie';

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <Text style={{ fontSize: 26, fontWeight: '900' }}>{o.status === 'cancelled' ? 'Commande annulée' : 'Merci ! 🎉'}</Text>
      <Text style={{ color: colors.muted, marginTop: 4 }}>Commande #{o.ref} · {fmtDateTime(o.createdAt)}</Text>

      {o.status !== 'cancelled' && (
        <Card style={{ marginTop: 20 }}>
          {ORDER_FLOW.map((s, i) => (
            <View key={s} style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
              <View style={{ alignItems: 'center', width: 24 }}>
                <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: i <= step ? colors.gold : colors.border, borderWidth: i === step ? 3 : 0, borderColor: colors.goldSoft }} />
                {i < ORDER_FLOW.length - 1 && <View style={{ width: 2, height: 30, backgroundColor: i < step ? colors.gold : colors.border }} />}
              </View>
              <Text style={{ marginLeft: 12, fontWeight: i === step ? '900' : '500', color: i <= step ? colors.dark : colors.muted }}>
                {s === 'completed' ? lastLabel : STATUS_LABEL[s]}
              </Text>
            </View>
          ))}
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6 }}>Mise à jour en direct par l’équipe The 716.</Text>
        </Card>
      )}

      <Card style={{ marginTop: 16 }}>
        <Text style={{ fontWeight: '800', marginBottom: 6 }}>{branch?.name}</Text>
        <Text style={{ color: colors.muted }}>
          {MODE_LABEL[o.mode]}{o.tableCode ? ` · Table ${o.tableCode}` : ''}{o.address ? ` · ${o.address}` : ''} · {o.payment === 'card' ? 'Carte' : 'Espèces'}
        </Text>
        <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 10 }} />
        {o.lines.map((l, i) => (
          <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', marginVertical: 2 }}>
            <Text style={{ flex: 1 }}>{l.qty} × {l.name}{l.note ? `  (${l.note})` : ''}</Text>
            <Text>{formatTND(l.unitPrice * l.qty)}</Text>
          </View>
        ))}
        {o.deliveryFee > 0 && <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: colors.muted }}>Livraison</Text><Text>{formatTND(o.deliveryFee)}</Text></View>}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
          <Text style={{ fontWeight: '900' }}>Total</Text><Text style={{ fontWeight: '900' }}>{formatTND(o.total)}</Text>
        </View>
        <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6 }}>
          {o.status === 'completed' ? `+${o.pointsEarned} points crédités` : `+${o.pointsEarned} points à la fin de la commande`}
        </Text>
      </Card>

      <Button style={{ marginTop: 20 }} variant="outline" title="Retour à l’accueil" onPress={() => router.replace('/')} />
    </ScrollView>
  );
}
