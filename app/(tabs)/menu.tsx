import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';
import { MenuItem } from '../../src/data/menu';
import { useApp } from '../../src/store/AppContext';
import { colors, formatTND, radius } from '../../src/theme';

export default function Menu() {
  const { cartCount, cartTotal, addToCart, menu: MENU } = useApp();
  const [q, setQ] = useState('');
  const [activeCat, setActiveCat] = useState(MENU[0]?.id ?? '');
  const listRef = useRef<SectionList<MenuItem>>(null);

  const sections = useMemo(() => {
    const n = q.trim().toLowerCase();
    return MENU.map((c) => ({
      id: c.id, emoji: c.emoji, name: c.name, title: `${c.emoji}  ${c.name}`,
      data: n ? c.items.filter((i) => (i.name + ' ' + i.description).toLowerCase().includes(n)) : c.items,
    })).filter((s) => s.data.length);
  }, [q, MENU]);

  const jump = (id: string) => {
    const idx = sections.findIndex((s) => s.id === id);
    if (idx >= 0) {
      setActiveCat(id);
      listRef.current?.scrollToLocation({ sectionIndex: idx, itemIndex: 0, viewOffset: 40, animated: true });
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.search}>
        <Ionicons name="search" size={18} color={colors.muted} />
        <TextInput value={q} onChangeText={setQ} placeholder="Rechercher un plat, un ingrédient…" placeholderTextColor={colors.muted} style={{ flex: 1, marginLeft: 8, fontSize: 15 }} />
        {!!q && <Ionicons name="close-circle" size={18} color={colors.muted} onPress={() => setQ('')} />}
      </View>
      <FlatList
        horizontal showsHorizontalScrollIndicator={false}
        data={sections} keyExtractor={(s) => s.id}
        style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 8 }}
        renderItem={({ item }) => (
          <Pressable onPress={() => jump(item.id)} style={[styles.tab, activeCat === item.id && styles.tabActive]}>
            <Text maxFontSizeMultiplier={1.2} style={styles.tabEmoji}>{item.emoji}</Text>
            <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[styles.tabTxt, activeCat === item.id && { color: '#fff' }]}>{item.name}</Text>
          </Pressable>
        )}
      />
      <SectionList
        ref={listRef}
        sections={sections}
        keyExtractor={(i) => i.id}
        stickySectionHeadersEnabled
        contentContainerStyle={{ paddingBottom: 120 }}
        onScrollToIndexFailed={() => {}}
        onViewableItemsChanged={({ viewableItems }) => {
          const first = viewableItems.find((v) => v.section);
          if (first) setActiveCat((first.section as any).id);
        }}
        renderSectionHeader={({ section }) => <Text style={styles.header}>{section.title}</Text>}
        renderItem={({ item }) => (
          <Pressable style={styles.item} onPress={() => router.push(`/item/${item.id}`)}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.name}>{item.name}{item.popular ? '  ⭐' : ''}</Text>
              <Text style={styles.desc} numberOfLines={2}>{item.description}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
                <Text style={styles.price}>{formatTND(item.price)}</Text>
                {item.oldPrice && <Text style={styles.old}>{formatTND(item.oldPrice)}</Text>}
              </View>
            </View>
            <Pressable hitSlop={10} style={styles.add} onPress={() => addToCart(item.id, 1)}>
              {/* « + » dessiné en vues : ne dépend d'aucune police */}
              <View style={styles.plusH} />
              <View style={styles.plusV} />
            </Pressable>
          </Pressable>
        )}
        ListEmptyComponent={<Text style={{ textAlign: 'center', color: colors.muted, marginTop: 40 }}>Aucun plat trouvé.</Text>}
      />
      {cartCount > 0 && (
        <Pressable style={styles.cartBar} onPress={() => router.push('/cart')}>
          <View style={styles.cartCount}><Text style={{ fontWeight: '900' }}>{cartCount}</Text></View>
          <Text style={{ color: '#fff', fontWeight: '800', flex: 1, marginLeft: 12 }}>Voir le panier</Text>
          <Text style={{ color: '#fff', fontWeight: '800' }}>{formatTND(cartTotal)}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', margin: 16, marginBottom: 10, paddingHorizontal: 14, height: 46, backgroundColor: colors.card, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border },
  tab: { flexDirection: 'row', alignItems: 'center', height: 40, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: colors.card, marginRight: 8, borderWidth: 1, borderColor: colors.border },
  tabEmoji: { fontSize: 15, lineHeight: 20, marginRight: 6, includeFontPadding: false },
  tabActive: { backgroundColor: colors.dark, borderColor: colors.dark },
  tabTxt: { fontWeight: '600', fontSize: 14, lineHeight: 20, includeFontPadding: false, textAlignVertical: 'center' },
  header: { fontSize: 18, fontWeight: '900', paddingHorizontal: 16, paddingVertical: 10, backgroundColor: colors.bg },
  item: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginBottom: 10, padding: 14, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  name: { fontWeight: '800', fontSize: 15 },
  desc: { color: colors.muted, fontSize: 13, marginTop: 3 },
  price: { fontWeight: '800' },
  old: { color: colors.muted, textDecorationLine: 'line-through', marginLeft: 8, fontSize: 12 },
  add: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.dark, alignItems: 'center', justifyContent: 'center' },
  plusH: { position: 'absolute', width: 16, height: 2.5, borderRadius: 2, backgroundColor: '#fff' },
  plusV: { position: 'absolute', width: 2.5, height: 16, borderRadius: 2, backgroundColor: '#fff' },
  cartBar: { position: 'absolute', left: 16, right: 16, bottom: 16, height: 58, borderRadius: radius.pill, backgroundColor: colors.dark, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingRight: 22 },
  cartCount: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
});
