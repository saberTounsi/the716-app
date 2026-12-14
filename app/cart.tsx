import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Button, Card, Chip, SectionTitle, Stepper } from '../src/components/ui';
import { OrderMode, Payment, useApp } from '../src/store/AppContext';
import { colors, formatTND, radius } from '../src/theme';

const MODES: { id: OrderMode; label: string }[] = [
  { id: 'dine_in', label: '🍽️ Sur place' },
  { id: 'takeaway', label: '🛍️ À emporter' },
  { id: 'delivery', label: '🛵 Livraison' },
];

export default function Cart() {
  const { cart, cartTotal, setQty, user, branch, placeOrder, clearCart, findItem } = useApp();
  const [mode, setMode] = useState<OrderMode>('dine_in');
  const [table, setTable] = useState('');
  const [address, setAddress] = useState('');
  const [payment, setPayment] = useState<Payment>('cash');
  const [busy, setBusy] = useState(false);

  // Indicatif : le serveur recalcule le total exact (prix et frais) au moment de la commande
  const fee = mode === 'delivery' ? 2 : 0;
  const valid = cart.length > 0 && (mode !== 'dine_in' || table.trim()) && (mode !== 'delivery' || address.trim().length > 5);

  const checkout = async () => {
    if (!user) { router.push('/login'); return; }
    setBusy(true);
    try {
      const o = await placeOrder({ mode, payment, table: table.trim() || undefined, address: address.trim() || undefined });
      router.replace(`/order/${o.id}`);
    } catch (e: any) {
      Alert.alert('Commande impossible', e.message);
    } finally {
      setBusy(false);
    }
  };

  if (cart.length === 0) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Text style={{ fontSize: 60 }}>🛒</Text>
        <Text style={{ fontSize: 18, fontWeight: '800', marginTop: 12 }}>Votre panier est vide</Text>
        <Button style={{ marginTop: 20, alignSelf: 'stretch' }} title="Voir la carte" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
        <Text style={{ color: colors.muted }}>Restaurant : <Text style={{ fontWeight: '700', color: colors.dark }}>{branch.area}</Text></Text>

        {cart.map((l, i) => {
          const it = findItem(l.itemId);
          if (!it) return null;
          return (
            <Card key={i} style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700' }}>{it.name}</Text>
                {l.note && <Text style={{ color: colors.muted, fontSize: 12 }}>📝 {l.note}</Text>}
                <Text style={{ marginTop: 4, fontWeight: '600' }}>{formatTND(it.price * l.qty)}</Text>
              </View>
              <Stepper value={l.qty} min={0} onChange={(v) => setQty(i, v)} />
            </Card>
          );
        })}
        <Pressable onPress={() => Alert.alert('Vider le panier ?', '', [{ text: 'Non' }, { text: 'Vider', style: 'destructive', onPress: clearCart }])}>
          <Text style={{ color: colors.danger, marginTop: 10, textAlign: 'right' }}>Vider le panier</Text>
        </Pressable>

        <SectionTitle>Mode de commande</SectionTitle>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {MODES.map((m) => <Chip key={m.id} label={m.label} active={mode === m.id} onPress={() => setMode(m.id)} />)}
        </ScrollView>
        {mode === 'dine_in' && (
          <Input label="Numéro de table (indiqué sur le QR code de la table)" value={table} onChangeText={setTable} placeholder="ex. S4" />
        )}
        {mode === 'takeaway' && <Text style={{ color: colors.muted, marginTop: 12 }}>⏱️ Prêt en 15–20 min environ. Vous serez notifié.</Text>}
        {mode === 'delivery' && (
          <Input label="Adresse de livraison" value={address} onChangeText={setAddress} placeholder="Rue, immeuble, étage, quartier…" />
        )}

        <SectionTitle>Paiement</SectionTitle>
        <View style={{ flexDirection: 'row' }}>
          <Chip label="💵 Espèces" active={payment === 'cash'} onPress={() => setPayment('cash')} />
          <Chip label="💳 Carte" active={payment === 'card'} onPress={() => setPayment('card')} />
        </View>
        {payment === 'card' && <Text style={{ color: colors.muted, fontSize: 12, marginTop: 8 }}>Paiement en ligne (Konnect / Flouci / ClicToPay) à brancher en production.</Text>}

        <Card style={{ marginTop: 22 }}>
          <Line k="Sous-total" v={formatTND(cartTotal)} />
          {fee > 0 && <Line k="Frais de livraison" v={formatTND(fee)} />}
          <Line k="Points fidélité (à la fin de la commande)" v={`+${Math.floor(cartTotal)} pts`} />
          <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 8 }} />
          <Line k="Total" v={formatTND(cartTotal + fee)} bold />
        </Card>
      </ScrollView>
      <View style={{ padding: 20, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.card }}>
        <Button title={user ? `Commander · ${formatTND(cartTotal + fee)}` : 'Se connecter pour commander'} disabled={busy || (!!user && !valid)} onPress={checkout} />
      </View>
    </View>
  );
}

function Input({ label, ...p }: { label: string; value: string; onChangeText: (s: string) => void; placeholder: string }) {
  return (
    <View style={{ marginTop: 14 }}>
      <Text style={{ color: colors.muted, fontSize: 13, marginBottom: 6 }}>{label}</Text>
      <TextInput {...p} placeholderTextColor={colors.muted} style={{ height: 48, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 14, backgroundColor: colors.card }} />
    </View>
  );
}

function Line({ k, v, bold }: { k: string; v: string; bold?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginVertical: 3 }}>
      <Text style={{ color: bold ? colors.dark : colors.muted, fontWeight: bold ? '900' : '400', fontSize: bold ? 17 : 14 }}>{k}</Text>
      <Text style={{ fontWeight: bold ? '900' : '600', fontSize: bold ? 17 : 14 }}>{v}</Text>
    </View>
  );
}
