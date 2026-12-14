import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, Chip, SectionTitle } from '../../src/components/ui';
import { useApp } from '../../src/store/AppContext';
import { colors, formatTND, radius } from '../../src/theme';

export default function Home() {
  const { user, branches, branch, branchId, setBranchId, orders, allItems, menu } = useApp();
  const promos = allItems.filter((i) => i.oldPrice);
  const popular = allItems.filter((i) => i.popular);
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Bonjour' : hour < 18 ? 'Bon après-midi' : 'Bonsoir';
  const active = orders.find((o) => o.status !== 'completed' && o.status !== 'cancelled');

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
        <View style={styles.hero}>
          <Text style={styles.brand}>THE 716</Text>
          <Text style={styles.heroTitle}>{hello}{user ? `, ${user.name.split(' ')[0]}` : ''} ✨</Text>
          <Text style={styles.heroSub}>Café · Restaurant · Tunis</Text>
          {user && (
            <View style={styles.points}>
              <Ionicons name="star" size={14} color={colors.gold} />
              <Text style={styles.pointsTxt}>{user.points} points 716</Text>
            </View>
          )}
        </View>

        <SectionTitle>Votre restaurant</SectionTitle>
        <View style={{ flexDirection: 'row' }}>
          {branches.map((b) => <Chip key={b.id} label={b.area} active={b.id === branchId} onPress={() => setBranchId(b.id)} />)}
        </View>
        <Card style={{ marginTop: 12 }}>
          <Text style={{ fontWeight: '800', fontSize: 16 }}>{branch.name}</Text>
          <Row icon="location-outline" text={branch.address} />
          <Row icon="time-outline" text={branch.hours} />
          <View style={{ flexDirection: 'row', marginTop: 10 }}>
            <Pressable style={styles.smallBtn} onPress={() => Linking.openURL(`tel:${branch.phone.replace(/\s/g, '')}`)}>
              <Ionicons name="call-outline" size={16} /><Text style={styles.smallBtnTxt}>Appeler</Text>
            </Pressable>
            <Pressable style={styles.smallBtn} onPress={() => Linking.openURL(`https://maps.google.com/?q=${encodeURIComponent('The 716 ' + branch.address)}`)}>
              <Ionicons name="navigate-outline" size={16} /><Text style={styles.smallBtnTxt}>Itinéraire</Text>
            </Pressable>
            {branch.instagram && (
              <Pressable style={styles.smallBtn} onPress={() => Linking.openURL(branch.instagram!)}>
                <Ionicons name="logo-instagram" size={16} />
              </Pressable>
            )}
            {branch.facebook && (
              <Pressable style={styles.smallBtn} onPress={() => Linking.openURL(branch.facebook!)}>
                <Ionicons name="logo-facebook" size={16} />
              </Pressable>
            )}
          </View>
        </Card>

        {active && (
          <Pressable onPress={() => router.push(`/order/${active.id}`)}>
            <Card style={{ marginTop: 16, backgroundColor: colors.goldSoft, borderColor: colors.gold }}>
              <Text style={{ fontWeight: '800' }}>🛎️ Commande #{active.ref} en cours</Text>
              <Text style={{ color: colors.muted, marginTop: 4 }}>Touchez pour suivre en temps réel</Text>
            </Card>
          </Pressable>
        )}

        <View style={styles.actions}>
          <Action icon="calendar" title="Réserver une table" sub="Choisissez votre place sur le plan" onPress={() => router.push('/reserve')} />
          <Action icon="bag-handle" title="Commander" sub="Sur place, à emporter ou livré" onPress={() => router.push('/menu')} />
        </View>

        {promos.length > 0 && <SectionTitle>🔥 Promotions</SectionTitle>}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {promos.map((i) => (
            <Pressable key={i.id} style={styles.promo} onPress={() => router.push(`/item/${i.id}`)}>
              <Text style={styles.promoBadge}>-{Math.round((1 - i.price / i.oldPrice!) * 100)}%</Text>
              <Text style={{ fontWeight: '800', color: '#fff', fontSize: 15 }} numberOfLines={2}>{i.name}</Text>
              <Text style={{ color: colors.gold, marginTop: 6, fontWeight: '700' }}>{formatTND(i.price)}</Text>
              <Text style={{ color: '#9A9389', textDecorationLine: 'line-through', fontSize: 12 }}>{formatTND(i.oldPrice!)}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <SectionTitle>Les incontournables</SectionTitle>
        {popular.map((i) => (
          <Pressable key={i.id} onPress={() => router.push(`/item/${i.id}`)} style={styles.popRow}>
            <Text style={{ fontSize: 26, marginRight: 12 }}>{menu.find((c) => c.id === i.categoryId)?.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700' }}>{i.name}</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }} numberOfLines={1}>{i.description}</Text>
            </View>
            <Text style={{ fontWeight: '700' }}>{formatTND(i.price)}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ icon, text }: { icon: any; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
      <Ionicons name={icon} size={15} color={colors.muted} />
      <Text style={{ color: colors.muted, marginLeft: 6 }}>{text}</Text>
    </View>
  );
}

function Action({ icon, title, sub, onPress }: { icon: any; title: string; sub: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.action}>
      <View style={styles.actionIcon}><Ionicons name={icon} size={22} color={colors.dark} /></View>
      <Text style={{ fontWeight: '800', marginTop: 10 }}>{title}</Text>
      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{sub}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.dark, borderRadius: radius.lg, padding: 22 },
  brand: { color: colors.gold, letterSpacing: 6, fontWeight: '900', fontSize: 13 },
  heroTitle: { color: '#fff', fontSize: 26, fontWeight: '900', marginTop: 10 },
  heroSub: { color: '#BDB6AA', marginTop: 4 },
  points: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginTop: 14, backgroundColor: '#2C2924', paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill },
  pointsTxt: { color: '#fff', marginLeft: 6, fontWeight: '700' },
  smallBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bg, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, marginRight: 8 },
  smallBtnTxt: { marginLeft: 6, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 12, marginTop: 16 },
  action: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: colors.border },
  actionIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center' },
  promo: { width: 170, backgroundColor: colors.dark, borderRadius: radius.lg, padding: 16, marginRight: 12 },
  promoBadge: { alignSelf: 'flex-start', backgroundColor: colors.gold, color: colors.dark, fontWeight: '900', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, marginBottom: 10, overflow: 'hidden' },
  popRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, padding: 14, borderRadius: radius.md, marginBottom: 8, borderWidth: 1, borderColor: colors.border },
});
