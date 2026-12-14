import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { BRANCHES, Branch } from '../data/branches';
import { Category, MENU, MenuItem } from '../data/menu';
import { errMsg, isConfigured, supabase } from '../lib/supabase';

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type Role = 'client' | 'staff' | 'admin';
export type User = { id: string; email: string; name: string; phone: string; points: number; role: Role; staffBranchId: string | null };

export type CartLine = { itemId: string; qty: number; note?: string };

export type ReservationStatus = 'confirmed' | 'cancelled' | 'seated' | 'no_show';
export type Reservation = {
  id: string; ref: string; branchId: string; tableId: string; tableCode: string; zone: string;
  startsAt: string; guests: number; note: string | null; status: ReservationStatus;
};

export type OrderMode = 'dine_in' | 'takeaway' | 'delivery';
export type Payment = 'cash' | 'card';
export type OrderStatus = 'received' | 'preparing' | 'ready' | 'completed' | 'cancelled';
export type OrderLine = { name: string; unitPrice: number; qty: number; note: string | null };
export type Order = {
  id: string; ref: string; branchId: string; mode: OrderMode; tableCode: string | null; address: string | null;
  payment: Payment; status: OrderStatus; subtotal: number; deliveryFee: number; total: number;
  pointsEarned: number; createdAt: string; lines: OrderLine[];
};

export const MODE_LABEL: Record<OrderMode, string> = { dine_in: 'Sur place', takeaway: 'À emporter', delivery: 'Livraison' };
export const ORDER_FLOW: OrderStatus[] = ['received', 'preparing', 'ready', 'completed'];
export const STATUS_LABEL: Record<OrderStatus, string> = {
  received: 'Reçue', preparing: 'En préparation', ready: 'Prête', completed: 'Terminée', cancelled: 'Annulée',
};

/* ------------------------------------------------------------------ */
/* Conversion lignes SQL → objets de l'app                             */
/* ------------------------------------------------------------------ */

const toBranch = (r: any): Branch => ({
  id: r.id, name: r.name, area: r.area, address: r.address, phone: r.phone, email: r.email ?? undefined,
  instagram: r.instagram ?? undefined, facebook: r.facebook ?? undefined, hours: r.hours,
  openHour: r.open_hour, closeHour: r.close_hour,
});

export const toReservation = (r: any): Reservation => ({
  id: r.id, ref: r.ref, branchId: r.branch_id, tableId: r.table_id,
  tableCode: r.dining_tables?.code ?? r.table_id.split('-').pop(), zone: r.dining_tables?.zone ?? '',
  startsAt: r.starts_at, guests: r.guests, note: r.note, status: r.status,
});

export const toOrder = (r: any): Order => ({
  id: r.id, ref: r.ref, branchId: r.branch_id, mode: r.mode, tableCode: r.table_code, address: r.address,
  payment: r.payment, status: r.status, subtotal: Number(r.subtotal), deliveryFee: Number(r.delivery_fee),
  total: Number(r.total), pointsEarned: r.points_earned, createdAt: r.created_at,
  lines: (r.order_items ?? []).map((l: any) => ({ name: l.name, unitPrice: Number(l.unit_price), qty: l.qty, note: l.note })),
});

export const ORDER_SELECT = '*, order_items(name, unit_price, qty, note)';
export const RESERVATION_SELECT = '*, dining_tables(code, zone)';

/* ------------------------------------------------------------------ */
/* Contexte                                                            */
/* ------------------------------------------------------------------ */

type Ctx = {
  ready: boolean;
  configured: boolean;
  user: User | null;
  refreshProfile: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (u: { name: string; phone: string; email: string; password: string }) => Promise<{ needsConfirmation: boolean }>;
  logout: () => Promise<void>;

  branches: Branch[];
  branch: Branch;
  branchId: string;
  setBranchId: (id: string) => void;

  menu: Category[];
  allItems: MenuItem[];
  findItem: (id: string) => MenuItem | undefined;

  cart: CartLine[];
  cartCount: number;
  cartTotal: number;
  addToCart: (itemId: string, qty: number, note?: string) => void;
  setQty: (index: number, qty: number) => void;
  clearCart: () => void;

  reservations: Reservation[];
  refreshReservations: () => Promise<void>;
  bookedTables: (date: string, time: string) => Promise<Set<string>>;
  createReservation: (p: { tableId: string; date: string; time: string; guests: number; note?: string }) => Promise<Reservation>;
  cancelReservation: (id: string) => Promise<void>;

  orders: Order[];
  refreshOrders: () => Promise<void>;
  placeOrder: (p: { mode: OrderMode; payment: Payment; table?: string; address?: string }) => Promise<Order>;
  redeemPoints: (cost: number) => Promise<number>;
};

const AppContext = createContext<Ctx | null>(null);
const LOCAL_KEY = 'the716:local:v2'; // panier + restaurant préféré (restent sur le téléphone)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [branches, setBranches] = useState<Branch[]>(BRANCHES);
  const [menu, setMenu] = useState<Category[]>(MENU);
  const [branchId, setBranchIdState] = useState('menzah');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  /* ---------- Démarrage : données locales, session, carte ---------- */
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(LOCAL_KEY);
        if (raw) {
          const l = JSON.parse(raw);
          if (l.branchId) setBranchIdState(l.branchId);
          if (Array.isArray(l.cart)) setCart(l.cart);
        }
        if (isConfigured) {
          const { data } = await supabase.auth.getSession();
          setSession(data.session);
          await loadCatalog();
        }
      } finally {
        setReady(true);
      }
    })();
    if (!isConfigured) return;
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(LOCAL_KEY, JSON.stringify({ branchId, cart }));
  }, [branchId, cart, ready]);

  /** Carte et restaurants depuis Supabase ; la copie embarquée sert de secours hors-ligne. */
  const loadCatalog = async () => {
    const [b, c, i] = await Promise.all([
      supabase.from('branches').select('*').eq('active', true).order('id'),
      supabase.from('menu_categories').select('*').order('position'),
      supabase.from('menu_items').select('*').eq('available', true).order('position'),
    ]);
    if (b.data?.length) setBranches(b.data.map(toBranch));
    if (c.data?.length && i.data) {
      setMenu(c.data.map((cat: any) => ({
        id: cat.id, name: cat.name, emoji: cat.emoji,
        items: i.data.filter((it: any) => it.category_id === cat.id).map((it: any) => ({
          id: it.id, categoryId: it.category_id, name: it.name, description: it.description,
          price: Number(it.price), oldPrice: it.old_price ? Number(it.old_price) : undefined, popular: it.popular,
        })),
      })).filter((cat) => cat.items.length));
    }
  };

  /* ---------- Profil, réservations, commandes de l'utilisateur ---------- */
  const uid = session?.user.id;

  const refreshProfile = useCallback(async () => {
    if (!session) { setUser(null); return; }
    const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
    if (data) setUser({
      id: data.id, email: session.user.email ?? '', name: data.name, phone: data.phone,
      points: data.points, role: data.role, staffBranchId: data.branch_id,
    });
  }, [session]);

  const refreshReservations = useCallback(async () => {
    if (!uid) { setReservations([]); return; }
    const { data } = await supabase.from('reservations').select(RESERVATION_SELECT)
      .eq('user_id', uid).order('starts_at', { ascending: false }).limit(50);
    setReservations((data ?? []).map(toReservation));
  }, [uid]);

  const refreshOrders = useCallback(async () => {
    if (!uid) { setOrders([]); return; }
    const { data } = await supabase.from('orders').select(ORDER_SELECT)
      .eq('user_id', uid).order('created_at', { ascending: false }).limit(50);
    setOrders((data ?? []).map(toOrder));
  }, [uid]);

  useEffect(() => {
    refreshProfile(); refreshReservations(); refreshOrders();
    if (!uid) return;
    // Temps réel : le statut des commandes change quand la cuisine avance
    const ch = supabase.channel(`orders:${uid}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders', filter: `user_id=eq.${uid}` }, (p) => {
        setOrders((prev) => prev.map((o) => (o.id === p.new.id ? { ...toOrder(p.new), lines: o.lines } : o)));
        if ((p.new as any).status === 'completed') refreshProfile(); // points crédités
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [uid, refreshProfile, refreshReservations, refreshOrders]);

  /* ---------- Valeur exposée ---------- */
  const allItems = useMemo(() => menu.flatMap((c) => c.items), [menu]);
  const findItem = useCallback((id: string) => allItems.find((i) => i.id === id), [allItems]);
  const cartTotal = cart.reduce((s, l) => s + (findItem(l.itemId)?.price ?? 0) * l.qty, 0);
  const branch = branches.find((b) => b.id === branchId) ?? branches[0];

  const value: Ctx = {
    ready,
    configured: isConfigured,
    user,
    refreshProfile,

    login: async (email, password) => {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (error) throw new Error(errMsg(error));
    },
    register: async ({ name, phone, email, password }) => {
      if (!name.trim() || !phone.trim() || !email.trim()) throw new Error('Tous les champs sont obligatoires.');
      if (!/^(\+216)?\s?\d{2}\s?\d{3}\s?\d{3}$/.test(phone.trim())) throw new Error('Numéro tunisien invalide (8 chiffres).');
      if (password.length < 6) throw new Error('Le mot de passe doit faire au moins 6 caractères.');
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(), password,
        options: { data: { name: name.trim(), phone: phone.trim() } },
      });
      if (error) throw new Error(errMsg(error));
      return { needsConfirmation: !data.session };
    },
    logout: async () => { await supabase.auth.signOut(); },

    branches, branch, branchId: branch.id,
    setBranchId: setBranchIdState,

    menu, allItems, findItem,

    cart,
    cartCount: cart.reduce((n, l) => n + l.qty, 0),
    cartTotal,
    addToCart: (itemId, qty, note) => setCart((p) => {
      const i = p.findIndex((l) => l.itemId === itemId && (l.note ?? '') === (note ?? ''));
      if (i < 0) return [...p, { itemId, qty, note }];
      const next = [...p];
      next[i] = { ...next[i], qty: next[i].qty + qty };
      return next;
    }),
    setQty: (index, qty) => setCart((p) => (qty <= 0 ? p.filter((_, i) => i !== index) : p.map((l, i) => (i === index ? { ...l, qty } : l)))),
    clearCart: () => setCart([]),

    reservations,
    refreshReservations,
    bookedTables: async (date, time) => {
      const { data, error } = await supabase.rpc('booked_tables', { p_branch: branch.id, p_date: date, p_time: time });
      if (error) throw new Error(errMsg(error));
      return new Set((data ?? []).map((r: any) => (typeof r === 'string' ? r : r.booked_tables)));
    },
    createReservation: async ({ tableId, date, time, guests, note }) => {
      const { data, error } = await supabase.rpc('create_reservation', {
        p_table: tableId, p_date: date, p_time: time, p_guests: guests, p_note: note ?? null,
      });
      if (error) throw new Error(errMsg(error));
      await refreshReservations();
      return toReservation(data);
    },
    cancelReservation: async (id) => {
      const { error } = await supabase.rpc('cancel_reservation', { p_id: id });
      if (error) throw new Error(errMsg(error));
      await refreshReservations();
    },

    orders,
    refreshOrders,
    placeOrder: async ({ mode, payment, table, address }) => {
      const { data, error } = await supabase.rpc('place_order', {
        p_branch: branch.id, p_mode: mode, p_payment: payment,
        p_items: cart.map((l) => ({ item_id: l.itemId, qty: l.qty, note: l.note ?? null })),
        p_table: table ?? null, p_address: address ?? null,
      });
      if (error) throw new Error(errMsg(error));
      setCart([]);
      const { data: full } = await supabase.from('orders').select(ORDER_SELECT).eq('id', (data as any).id).single();
      const order = toOrder(full ?? data);
      setOrders((p) => [order, ...p]);
      return order;
    },
    redeemPoints: async (cost) => {
      const { data, error } = await supabase.rpc('redeem_points', { p_cost: cost });
      if (error) throw new Error(errMsg(error));
      await refreshProfile();
      return data as number;
    },
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useApp = () => {
  const c = useContext(AppContext);
  if (!c) throw new Error('useApp doit être utilisé dans AppProvider');
  return c;
};
