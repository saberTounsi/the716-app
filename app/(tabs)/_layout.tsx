import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useApp } from '../../src/store/AppContext';
import { colors } from '../../src/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
const icon = (name: IconName) => ({ color, size }: { color: string; size: number }) => <Ionicons name={name} size={size} color={color} />;

export default function TabsLayout() {
  const { cartCount } = useApp();
  return (
    <Tabs screenOptions={{
      tabBarActiveTintColor: colors.dark,
      tabBarInactiveTintColor: '#A9A296',
      tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
      headerStyle: { backgroundColor: colors.bg },
      headerShadowVisible: false,
      headerTitleStyle: { fontWeight: '800' },
      sceneStyle: { backgroundColor: colors.bg },
    }}>
      <Tabs.Screen name="index" options={{ title: 'Accueil', headerShown: false, tabBarIcon: icon('home-outline') }} />
      <Tabs.Screen name="menu" options={{ title: 'Carte', tabBarIcon: icon('restaurant-outline'), tabBarBadge: cartCount || undefined, tabBarBadgeStyle: { backgroundColor: colors.gold } }} />
      <Tabs.Screen name="reserve" options={{ title: 'Réserver', tabBarIcon: icon('calendar-outline') }} />
      <Tabs.Screen name="activity" options={{ title: 'Activité', tabBarIcon: icon('receipt-outline') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profil', tabBarIcon: icon('person-outline') }} />
    </Tabs>
  );
}
