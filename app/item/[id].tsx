import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { Button, Stepper } from '../../src/components/ui';
import { useApp } from '../../src/store/AppContext';
import { colors, formatTND, radius } from '../../src/theme';

export default function ItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { addToCart, findItem, menu } = useApp();
  const item = findItem(id);
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');

  if (!item) return <Text style={{ padding: 24 }}>Plat introuvable.</Text>;
  const cat = menu.find((c) => c.id === item.categoryId) ?? { name: '', emoji: '🍽️' };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 24 }}>
        <View style={{ height: 180, borderRadius: radius.lg, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 80 }}>{cat.emoji}</Text>
        </View>
        <Text style={{ color: colors.gold, fontWeight: '800', marginTop: 20, letterSpacing: 1 }}>{cat.name.toUpperCase()}</Text>
        <Text style={{ fontSize: 26, fontWeight: '900', marginTop: 4 }}>{item.name}</Text>
        <Text style={{ color: colors.muted, fontSize: 16, marginTop: 8, lineHeight: 22 }}>{item.description}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
          <Text style={{ fontSize: 20, fontWeight: '900' }}>{formatTND(item.price)}</Text>
          {item.oldPrice && <Text style={{ marginLeft: 10, color: colors.muted, textDecorationLine: 'line-through' }}>{formatTND(item.oldPrice)}</Text>}
        </View>
        <Text style={{ fontWeight: '800', marginTop: 24, marginBottom: 8 }}>Instructions spéciales</Text>
        <TextInput
          value={note} onChangeText={setNote} placeholder="Sans oignon, sauce à part, bien cuit…" placeholderTextColor={colors.muted}
          style={{ borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 14, backgroundColor: colors.card, minHeight: 60 }} multiline
        />
      </ScrollView>
      <View style={{ flexDirection: 'row', alignItems: 'center', padding: 20, gap: 14, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.card }}>
        <Stepper value={qty} onChange={setQty} />
        <Button style={{ flex: 1 }} title={`Ajouter · ${formatTND(item.price * qty)}`} onPress={() => { addToCart(item.id, qty, note.trim() || undefined); router.back(); }} />
      </View>
    </View>
  );
}
