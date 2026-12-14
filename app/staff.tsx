import { Redirect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, RefreshControl, ScrollView, Switch, Text, Vibration, View } from 'react-native';
import { Button, Card, Chip } from '../src/components/ui';
import { errMsg, supabase } from '../src/lib/supabase';
import {
  MODE_LABEL, ORDER_FLOW, ORDER_SELECT, Order, OrderStatus, RESERVATION_SELECT, Reservation, STATUS_LABEL,
  toOrder, toReservation, useApp,
} from '../src/store/AppContext';
import { colors, formatTND } from '../src/theme';
import { fmtDateTime } from '../src/utils';

type Tab = 'orders' | 'resa' | 'stock';

/** Back-office pour le personnel : réservé aux profils role = 'staff' ou 'admin'. */
export default function Staff() {
  const { user, branches } = useApp();
  const [branchId, setBranchId] = useState(user?.staffBranchId ?? branches[0]?.id);
  const [tab, setTab] = useState<Tab>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [resas, setResas] = useState<(Reservation & { customer: string; phone: string })[]>([]);
  const [items, setItems] = useState<{ id: string; name: string; available: boolean }[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const end = new Date(start); end.setDate(end.getDate() + 1);
    const [o, r, m] = await Promise.all([
      supabase.from('orders').select(ORDER_SELECT).eq('branch_id', branchId)
        .gte('created_at', start.toISOString()).order('created_at', { ascending: false }),
      supabase.from('reservations').select(`${RESERVATION_SELECT}, profiles(name, phone)`).eq('branch_id', branchId)
        .gte('starts_at', start.toISOString()).lt('starts_at', end.toISOString()).order('starts_at'),
      supabase.from('menu_items').select('id, name, available').order('name'),
    ]);
    setOrders((o.data ?? []).map(toOrder));
    setResas((r.data ?? []).map((x: any) => ({ ...toReservation(x), customer: x.profiles?.name ?? '', phone: x.profiles?.phone ?? '' })));
    setItems(m.data ?? []);
  }, [branchId]);

  useEffect(() => {
    load();
    // Nouvelles commandes / réservations en direct
    const ch = supabase.channel(`staff:${branchId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders', filter: `branch_id=eq.${branchId}` }, () => { Vibration.vibrate(500); load(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reservations', filter: `branch_id=eq.${branchId}` }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [branchId, load]);

  if (!user || user.role === 'client') return <Redirect href="/" />;

  const setStatus = async (o: Order, status: OrderStatus) => {
    const { error } = await supabase.rpc('set_order_status', { p_order: o.id, p_status: status });
    if (error) Alert.alert('Erreur', errMsg(error)); else load();
  };
  const setResa = async (r: Reservation, status: Reservation['status']) => {
    const { error } = await supabase.from('reservations').update({ status }).eq('id', r.id);
    if (error) Alert.alert('Erreur', errMsg(error)); else load();
  };
  const toggleItem = async (id: string, available: boolean) => {
    setItems((p) => p.map((i) => (i.id === id ? { ...i, available } : i)));
    const { error } = await supabase.rpc('set_item_available', { p_item: id, p_available: available });
    if (error) { Alert.alert('Erreur', errMsg(error)); load(); }
  };

  const active = orders.filter((o) => o.status !== 'completed' && o.status !== 'cancelled');
  const done = orders.filter((o) => !active.includes(o));
  const revenue = orders.filter((o) => o.status === 'completed').reduce((s, o) => s + o.total, 0);

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
    >
      {user.role === 'admin' && (
        <View style={{ flexDirection: 'row', marginBottom: 10 }}>
          {branches.map((b) => <Chip key={b.id} label={b.area} active={b.id === branchId} onPress={() => setBranchId(b.id)} />)}
        </View>
      )}
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
        <Card style={{ flex: 1, padding: 12 }}><Text style={{ fontSize: 22, fontWeight: '900' }}>{active.length}</Text><Text style={{ color: colors.muted }}>en cours</Text></Card>
        <Card style={{ flex: 1, padding: 12 }}><Text style={{ fontSize: 22, fontWeight: '900' }}>{resas.filter((r) => r.status === 'confirmed').length}</Text><Text style={{ color: colors.muted }}>résa. à venir</Text></Card>
        <Card style={{ flex: 1, padding: 12 }}><Text style={{ fontSize: 16, fontWeight: '900' }}>{formatTND(revenue)}</Text><Text style={{ color: colors.muted }}>CA du jour</Text></Card>
      </View>
      <View style={{ flexDirection: 'row', marginBottom: 14 }}>
        <Chip label={`Commandes (${active.length})`} active={tab === 'orders'} onPress={() => setTab('orders')} />
        <Chip label={`Réservations (${resas.length})`} active={tab === 'resa'} onPress={() => setTab('resa')} />
        <Chip label="Ruptures" active={tab === 'stock'} onPress={() => setTab('stock')} />
      </View>

      {tab === 'orders' && [...active, ...done].map((o) => {
        const i = ORDER_FLOW.indexOf(o.status);
        const next = i >= 0 && i < ORDER_FLOW.length - 1 ? ORDER_FLOW[i + 1] : null;
        return (
          <Card key={o.id} style={{ marginBottom: 10, opacity: next ? 1 : 0.5 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontWeight: '900', fontSize: 16 }}>#{o.ref} · {MODE_LABEL[o.mode]}{o.tableCode ? ` · Table ${o.tableCode}` : ''}</Text>
              <Text style={{ fontWeight: '800', color: colors.gold }}>{STATUS_LABEL[o.status]}</Text>
            </View>
            <Text style={{ color: colors.muted, marginTop: 2 }}>{fmtDateTime(o.createdAt)} · {o.payment === 'card' ? 'Carte' : 'Espèces'} · {formatTND(o.total)}</Text>
            {o.address && <Text style={{ marginTop: 4 }}>📍 {o.address}</Text>}
            <View style={{ marginTop: 8 }}>
              {o.lines.map((l, k) => <Text key={k} style={{ fontSize: 15 }}>• {l.qty} × {l.name}{l.note ? <Text style={{ color: colors.danger }}>  ({l.note})</Text> : null}</Text>)}
            </View>
            {next && (
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                <Button style={{ flex: 2, height: 44 }} title={`→ ${STATUS_LABEL[next]}`} onPress={() => setStatus(o, next)} />
                <Button style={{ flex: 1, height: 44 }} variant="outline" title="Annuler" onPress={() =>
                  Alert.alert('Annuler la commande ?', '', [{ text: 'Non' }, { text: 'Oui', style: 'destructive', onPress: () => setStatus(o, 'cancelled') }])} />
              </View>
            )}
          </Card>
        );
      })}
      {tab === 'orders' && orders.length === 0 && <Text style={{ color: colors.muted, textAlign: 'center' }}>Aucune commande aujourd’hui.</Text>}

      {tab === 'resa' && resas.map((r) => (
        <Card key={r.id} style={{ marginBottom: 10, opacity: r.status === 'confirmed' ? 1 : 0.5 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontWeight: '900', fontSize: 16 }}>{new Date(r.startsAt).toTimeString().slice(0, 5)} · Table {r.tableCode} · {r.guests} pers.</Text>
            <Text style={{ color: colors.muted }}>{r.ref}</Text>
          </View>
          <Text style={{ marginTop: 4 }}>{r.customer} · {r.phone}</Text>
          {r.note && <Text style={{ color: colors.danger }}>📝 {r.note}</Text>}
          {r.status === 'confirmed' ? (
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
              <Button style={{ flex: 1, height: 42 }} title="Client arrivé" onPress={() => setResa(r, 'seated')} />
              <Button style={{ flex: 1, height: 42 }} variant="outline" title="Absent" onPress={() => setResa(r, 'no_show')} />
            </View>
          ) : <Text style={{ color: colors.muted, marginTop: 6 }}>{r.status === 'seated' ? 'Installé' : r.status === 'no_show' ? 'Absent' : 'Annulée'}</Text>}
        </Card>
      ))}
      {tab === 'resa' && resas.length === 0 && <Text style={{ color: colors.muted, textAlign: 'center' }}>Aucune réservation aujourd’hui.</Text>}

      {tab === 'stock' && items.map((it) => (
        <View key={it.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border }}>
          <Text style={{ flex: 1, color: it.available ? colors.dark : colors.muted }}>{it.name}</Text>
          <Switch value={it.available} onValueChange={(v) => toggleItem(it.id, v)} trackColor={{ true: colors.success }} />
        </View>
      ))}
    </ScrollView>
  );
}
