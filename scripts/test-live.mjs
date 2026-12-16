/**
 * Test de bout en bout sur le VRAI projet Supabase (crée 2 comptes de test).
 * Usage : node scripts/test-live.mjs
 * Ensuite, supprimer les comptes the716test.*@mailinator.com (voir README).
 */
import { createClient } from '@supabase/supabase-js';
const URL = 'https://czkbeagvljejshwevggn.supabase.co', KEY = 'sb_publishable_ZZy9QJ1fXP49LbV7-ILp3w_dK8Da3Hc';
const mk = () => createClient(URL, KEY, { auth: { persistSession: false } });
let ok = 0, ko = 0; const check = (n, c, x = '') => { c ? ok++ : ko++; console.log(`${c ? '✅' : '❌'} ${n} ${c ? '' : x}`); };
const ts = Date.now();
const A = mk(), B = mk();
const sa = await A.auth.signUp({ email: `the716test.a.${ts}@mailinator.com`, password: 'Test716!', options: { data: { name: 'Test Client A', phone: '+216 22 000 001' } } });
check('inscription A (session immédiate, sans e-mail)', !!sa.data.session, JSON.stringify(sa.error));
const sb = await B.auth.signUp({ email: `the716test.b.${ts}@mailinator.com`, password: 'Test716!', options: { data: { name: 'Test Client B', phone: '+216 22 000 002' } } });
check('inscription B', !!sb.data.session, JSON.stringify(sb.error));
const p = await A.from('profiles').select('*').single();
check('profil créé avec 50 points', p.data?.name === 'Test Client A' && p.data?.points === 50, JSON.stringify(p));
const d = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
const r = await A.rpc('create_reservation', { p_table: 'menzah-A3', p_date: d, p_time: '20:00', p_guests: 4, p_note: 'test automatique' });
check(`réservation A3 le ${d} à 20h`, r.data?.status === 'confirmed', JSON.stringify(r.error));
const bk = await B.rpc('booked_tables', { p_branch: 'menzah', p_date: d, p_time: '20:30' });
check('B voit A3 occupée', JSON.stringify(bk.data).includes('menzah-A3'), JSON.stringify(bk));
const r2 = await B.rpc('create_reservation', { p_table: 'menzah-A3', p_date: d, p_time: '21:00', p_guests: 2 });
check('double réservation refusée', !!r2.error, JSON.stringify(r2.data));
console.log('   message :', r2.error?.message);
const seeB = await B.from('reservations').select('id');
check('B ne voit pas la réservation de A', seeB.data?.length === 0, JSON.stringify(seeB));
const items = await A.from('menu_items').select('id,name,price').in('name', ['The 716 Burger', 'Coca-Cola']);
const burger = items.data.find(i => i.name === 'The 716 Burger'), coca = items.data.find(i => i.name === 'Coca-Cola');
const o = await A.rpc('place_order', { p_branch: 'cun', p_mode: 'dine_in', p_payment: 'cash', p_table: 'b7', p_items: [{ item_id: burger.id, qty: 2, note: 'test' }, { item_id: coca.id, qty: 1 }] });
check('commande sur place table B7 : total 60 DT', Number(o.data?.total) === 60 && o.data?.table_code === 'B7', JSON.stringify(o.error ?? o.data));
const st = await A.rpc('set_order_status', { p_order: o.data?.id, p_status: 'completed' });
check('un client ne peut pas terminer sa commande', !!st.error);
const pts = await A.from('profiles').update({ points: 9999 }).eq('id', sa.data.user.id).select('points').single();
check('un client ne peut pas changer ses points', pts.data?.points === 50, JSON.stringify(pts));
const c = await A.rpc('cancel_reservation', { p_id: r.data?.id });
check('annulation de la réservation', !c.error, JSON.stringify(c.error));
console.log(`\n${ok} réussis, ${ko} échoués  — comptes de test : the716test.a/b.${ts}@mailinator.com`);
