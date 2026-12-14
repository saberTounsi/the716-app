import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import FloorPlan from '../../src/components/FloorPlan';
import { Button, Card, Chip, SectionTitle, Stepper } from '../../src/components/ui';
import { FLOOR_PLANS, Table, Zone } from '../../src/data/floorplan';
import { useApp } from '../../src/store/AppContext';
import { colors, radius } from '../../src/theme';
import { fmtDate, isoDay as iso, MONTHS } from '../../src/utils';

const DAYS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

export default function Reserve() {
  const { user, branches, branch, branchId, setBranchId, bookedTables, createReservation } = useApp();
  const plan = FLOOR_PLANS[branchId] ?? FLOOR_PLANS.menzah;

  const dates = useMemo(() => Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; }), []);
  const [date, setDate] = useState(iso(dates[0]));
  const [guests, setGuests] = useState(2);
  const [time, setTime] = useState<string | null>(null);
  const [zone, setZone] = useState<Zone>(plan.zones[0]);
  const [table, setTable] = useState<Table | null>(null);
  const [note, setNote] = useState('');
  const [booked, setBooked] = useState<Set<string> | null>(null);
  const [busy, setBusy] = useState(false);

  // Disponibilités réelles du créneau, lues sur le serveur
  const loadBooked = () => {
    if (!time) return;
    setBooked(null);
    bookedTables(date, time).then(setBooked).catch((e) => { setBooked(new Set()); Alert.alert('Erreur', e.message); });
  };
  useEffect(loadBooked, [branchId, date, time]);

  const slots = useMemo(() => {
    const out: { t: string; past: boolean }[] = [];
    const now = new Date();
    for (let h = branch.openHour; h <= branch.closeHour; h++) {
      for (const m of [0, 30]) {
        if (h === branch.closeHour && m > 0) continue;
        const t = `${String(h).padStart(2, '0')}:${m ? '30' : '00'}`;
        const past = date === iso(now) && (h < now.getHours() + 1 || (h === now.getHours() + 1 && m < now.getMinutes()));
        out.push({ t, past });
      }
    }
    return out;
  }, [date, branch]);

  const reset = () => { setTime(null); setTable(null); };
  const isBooked = (t: Table) => !!booked?.has(`${branchId}-${t.id}`);

  const confirm = async () => {
    if (!user) { router.push('/login'); return; }
    if (!time || !table) return;
    setBusy(true);
    try {
      const r = await createReservation({ tableId: `${branchId}-${table.id}`, date, time, guests, note: note.trim() || undefined });
      Alert.alert('Réservation confirmée ✅', `${branch.area}\n${fmtDate(date)} à ${time}\nTable ${table.id} (${table.zone}) · ${guests} pers.\n\nRéf. ${r.ref}`, [
        { text: 'Voir mes réservations', onPress: () => router.push('/activity') },
        { text: 'OK' },
      ]);
      reset(); setNote('');
    } catch (e: any) {
      Alert.alert('Réservation impossible', e.message);
      setTable(null); loadBooked();
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
      <SectionTitle>1. Restaurant</SectionTitle>
      <View style={{ flexDirection: 'row' }}>
        {branches.map((b) => <Chip key={b.id} label={b.area} active={b.id === branchId} onPress={() => { setBranchId(b.id); setZone(plan.zones[0]); reset(); }} />)}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <SectionTitle>2. Personnes</SectionTitle>
        <Stepper value={guests} onChange={(v) => { setGuests(v); setTable(null); }} max={12} />
      </View>
      {guests > 8 && <Text style={{ color: colors.muted, marginTop: -4 }}>Pour plus de 8 personnes, nous vous rappellerons pour organiser l’espace.</Text>}

      <SectionTitle>3. Date</SectionTitle>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {dates.map((d, i) => {
          const v = iso(d); const on = v === date;
          return (
            <Pressable key={v} onPress={() => { setDate(v); reset(); }} style={[styles.day, on && styles.dayOn]}>
              <Text style={[styles.dayName, on && { color: colors.gold }]}>{i === 0 ? 'Auj.' : i === 1 ? 'Dem.' : DAYS[d.getDay()]}</Text>
              <Text style={[styles.dayNum, on && { color: '#fff' }]}>{d.getDate()}</Text>
              <Text style={[styles.dayName, on && { color: '#BDB6AA' }]}>{MONTHS[d.getMonth()]}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <SectionTitle>4. Heure</SectionTitle>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {slots.map(({ t, past }) => (
          <Pressable key={t} disabled={past} onPress={() => { setTime(t); setTable(null); }} style={[styles.slot, time === t && styles.slotOn, past && { opacity: 0.3 }]}>
            <Text style={[{ fontWeight: '700' }, time === t && { color: '#fff' }]}>{t}</Text>
          </Pressable>
        ))}
      </View>

      <SectionTitle>5. Choisissez votre table</SectionTitle>
      {!time ? (
        <Card><Text style={{ color: colors.muted }}>Sélectionnez une heure pour voir les tables disponibles.</Text></Card>
      ) : (
        <>
          <View style={{ flexDirection: 'row', marginBottom: 12 }}>
            {plan.zones.map((z) => <Chip key={z} label={z} active={z === zone} onPress={() => { setZone(z); setTable(null); }} />)}
          </View>
          {booked === null
            ? <ActivityIndicator style={{ marginVertical: 40 }} color={colors.gold} />
            : <FloorPlan plan={plan} zone={zone} guests={guests} selected={table?.id} isBooked={isBooked} onSelect={setTable} />}
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6 }}>Seules les tables adaptées à {guests} personne{guests > 1 ? 's' : ''} sont sélectionnables.</Text>
        </>
      )}

      <SectionTitle>6. Demande particulière</SectionTitle>
      <TextInput
        value={note} onChangeText={setNote} multiline
        placeholder="Anniversaire, chaise bébé, allergie…" placeholderTextColor={colors.muted}
        style={styles.note}
      />

      {table && time && (
        <Card style={{ marginTop: 20, backgroundColor: colors.goldSoft, borderColor: colors.gold }}>
          <Text style={{ fontWeight: '800', fontSize: 16 }}>Récapitulatif</Text>
          <Text style={{ marginTop: 6 }}>{branch.name}</Text>
          <Text>{fmtDate(date)} · {time}</Text>
          <Text>Table {table.id} · {table.zone}{table.window ? ' · côté vitrine' : ''} · {guests} pers.</Text>
        </Card>
      )}

      <Button style={{ marginTop: 20 }} title={user ? 'Confirmer la réservation' : 'Se connecter pour réserver'} disabled={busy || (!!user && (!time || !table))} onPress={confirm} />
      <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 10 }}>Annulation gratuite jusqu’à 2 h avant. Table gardée 15 min.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  day: { width: 64, paddingVertical: 10, alignItems: 'center', borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, marginRight: 8 },
  dayOn: { backgroundColor: colors.dark, borderColor: colors.dark },
  dayName: { fontSize: 12, color: colors.muted, fontWeight: '600' },
  dayNum: { fontSize: 20, fontWeight: '900', marginVertical: 2 },
  slot: { width: '22.5%', paddingVertical: 10, alignItems: 'center', borderRadius: radius.sm, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  slotOn: { backgroundColor: colors.dark, borderColor: colors.dark },
  note: { minHeight: 80, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, padding: 14, fontSize: 15, textAlignVertical: 'top' },
});
