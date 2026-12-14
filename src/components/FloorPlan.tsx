import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FloorPlan as Plan, Table, Zone } from '../data/floorplan';
import { colors, radius } from '../theme';

type Props = {
  plan: Plan;
  zone: Zone;
  guests: number;
  selected?: string;
  isBooked: (t: Table) => boolean;
  onSelect: (t: Table) => void;
};

/** Plan de salle interactif : les tables sont positionnées en % pour s'adapter à toutes les tailles d'écran. */
export default function FloorPlan({ plan, zone, guests, selected, isBooked, onSelect }: Props) {
  const tables = plan.tables.filter((t) => t.zone === zone);
  return (
    <View>
      <View style={styles.plan}>
        {zone === plan.zones[0] && <View style={styles.windowBar} />}
        {plan.decor[zone].map((d, i) => (
          <View key={i} style={[styles.decor, pos(d)]}><Text style={styles.decorTxt}>{d.label}</Text></View>
        ))}
        {tables.map((t) => {
          const booked = isBooked(t);
          const tooSmall = t.seats < guests;
          const tooBig = t.seats > guests + 3; // évite de bloquer une table de 8 pour 2 personnes
          const disabled = booked || tooSmall || tooBig;
          const isSel = selected === t.id;
          return (
            <Pressable
              key={t.id}
              disabled={disabled}
              onPress={() => onSelect(t)}
              style={[
                styles.table, pos(t),
                t.shape === 'round' && { borderRadius: 999 },
                { backgroundColor: booked ? colors.tableBusy : colors.tableFree, borderColor: booked ? '#CFC8BE' : '#9FCDB4' },
                disabled && !booked && { opacity: 0.4 },
                isSel && { backgroundColor: colors.gold, borderColor: colors.dark, borderWidth: 2 },
              ]}
            >
              <Text style={[styles.tLabel, isSel && { color: '#fff' }]}>{t.label}</Text>
              <Text style={[styles.tSeats, isSel && { color: '#fff' }]}>{booked ? 'occupée' : `${t.seats} pl.`}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.legend}>
        <Legend color={colors.tableFree} border="#9FCDB4" label="Libre" />
        <Legend color={colors.tableBusy} border="#CFC8BE" label="Réservée" />
        <Legend color={colors.gold} border={colors.dark} label="Votre table" />
      </View>
    </View>
  );
}

const pos = (r: { x: number; y: number; w: number; h: number }) => ({
  left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%`,
}) as const;

function Legend({ color, border, label }: { color: string; border: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 16 }}>
      <View style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: color, borderWidth: 1, borderColor: border, marginRight: 6 }} />
      <Text style={{ fontSize: 12, color: colors.muted }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  plan: { width: '100%', aspectRatio: 1, backgroundColor: '#FBF9F5', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  windowBar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 5, backgroundColor: '#BFD9E8' },
  decor: { position: 'absolute', backgroundColor: '#EFE9DF', borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  decorTxt: { fontSize: 12, color: colors.muted, fontWeight: '600' },
  table: { position: 'absolute', borderWidth: 1.5, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  tLabel: { fontWeight: '800', fontSize: 13, color: colors.dark },
  tSeats: { fontSize: 10, color: colors.muted },
  legend: { flexDirection: 'row', marginTop: 10 },
});
