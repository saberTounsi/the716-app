/**
 * Teste le schéma Supabase dans un Postgres embarqué (PGlite), sans Docker.
 * Simule auth.users / auth.uid() et les rôles anon / authenticated de Supabase.
 * Usage : npm run db:test
 */
import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
import { readFileSync } from 'fs';
import { join } from 'path';

const root = join(__dirname, '..');
const migration = readFileSync(join(root, 'supabase/migrations/20261211000000_init.sql'), 'utf8');
const seed = readFileSync(join(root, 'supabase/seed.sql'), 'utf8');

const SUPABASE_STUB = `
create role anon nologin; create role authenticated nologin;
create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
grant usage on schema public to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on sequences to anon, authenticated;
`;

let passed = 0, failed = 0;
const ok = (name: string, cond: boolean, extra = '') => {
  if (cond) { passed++; console.log(`  ✅ ${name}`); } else { failed++; console.log(`  ❌ ${name} ${extra}`); }
};

async function main() {
  const db = new PGlite({ extensions: { btree_gist } });
  await db.exec(SUPABASE_STUB);
  await db.exec(migration);
  await db.exec(seed);
  console.log('Migration + seed appliqués.\n');

  // Exécute une requête en tant qu'utilisateur connecté (ou anonyme si uid = null)
  const as = async <T = any>(uid: string | null, sql: string, params: any[] = []) => {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ''}', false); set role ${uid ? 'authenticated' : 'anon'};`);
    try { return (await db.query<T>(sql, params)).rows; } finally { await db.exec('reset role;'); }
  };
  const fails = async (fn: () => Promise<unknown>, match?: RegExp) => {
    try { await fn(); return false; } catch (e: any) { return match ? match.test(e.message) : true; }
  };

  // --- Inscription ---
  const mk = async (name: string, email: string) =>
    (await db.query<{ id: string }>(`insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id`,
      [email, JSON.stringify({ name, phone: '+216 22 000 000' })])).rows[0].id;
  const alice = await mk('Alice', 'alice@test.tn');
  const bob = await mk('Bob', 'bob@test.tn');
  const staff = await mk('Serveur', 'staff@test.tn');
  await db.query(`update public.profiles set role = 'staff', branch_id = 'menzah' where id = $1`, [staff]);

  console.log('Comptes & profils');
  const p = await as(alice, `select name, points, role from public.profiles where id = auth.uid()`);
  ok('profil créé automatiquement avec 50 points', p[0]?.name === 'Alice' && p[0]?.points === 50 && p[0]?.role === 'client');
  await as(alice, `update public.profiles set points = 99999, role = 'admin' where id = auth.uid()`);
  const p2 = await as(alice, `select points, role from public.profiles where id = auth.uid()`);
  ok('un client ne peut pas se donner des points ni le rôle admin', p2[0].points === 50 && p2[0].role === 'client');
  ok('un client ne voit pas les autres profils', (await as(alice, `select * from public.profiles`)).length === 1);

  console.log('\nCarte');
  ok('lecture publique de la carte (anonyme)', (await as(null, `select count(*)::int n from public.menu_items`))[0].n === 125);
  ok('un client ne peut pas changer les prix', (await as(alice, `update public.menu_items set price = 1 returning id`)).length === 0);

  console.log('\nRéservations');
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const r1 = await as(alice, `select * from public.create_reservation('menzah-A3', $1, '20:00', 4, 'Anniversaire')`, [tomorrow]);
  ok('Alice réserve la table A3 demain à 20h', r1[0]?.status === 'confirmed' && r1[0]?.ref?.length === 6);
  ok('Bob ne peut pas réserver la même table à 21h (chevauchement 2 h)',
    await fails(() => as(bob, `select public.create_reservation('menzah-A3', $1, '21:00', 2)`, [tomorrow]), /vient d'être réservée/));
  ok('Bob peut la réserver à 22h', (await as(bob, `select * from public.create_reservation('menzah-A3', $1, '22:00', 2)`, [tomorrow]))[0]?.status === 'confirmed');
  ok('table trop petite refusée',
    await fails(() => as(bob, `select public.create_reservation('menzah-A1', $1, '13:00', 6)`, [tomorrow]), /trop petite/));
  ok('créneau passé refusé',
    await fails(() => as(bob, `select public.create_reservation('menzah-A5', '2020-01-01', '13:00', 2)`), /passé/));
  ok('anonyme ne peut pas réserver',
    await fails(() => as(null, `select public.create_reservation('menzah-A5', $1, '13:00', 2)`, [tomorrow])));
  const booked = await as(null, `select * from public.booked_tables('menzah', $1, '20:30')`, [tomorrow]);
  ok('booked_tables : A3 occupée à 20h30, une seule ligne, sans révéler qui', booked.length === 1 && Object.values(booked[0])[0] === 'menzah-A3');
  ok('Bob ne voit pas la réservation d’Alice', (await as(bob, `select * from public.reservations`)).length === 1);
  ok('le staff de Menzah voit toutes les réservations de Menzah', (await as(staff, `select * from public.reservations`)).length === 2);
  const bobRes = (await as(bob, `select id from public.reservations`))[0].id;
  ok('Alice ne peut pas modifier la réservation de Bob', (await as(alice, `update public.reservations set status = 'cancelled' where id = $1 returning id`, [bobRes])).length === 0);
  ok('le staff marque Bob comme arrivé', (await as(staff, `update public.reservations set status = 'seated' where id = $1 returning status`, [bobRes]))[0]?.status === 'seated');
  await as(alice, `select public.cancel_reservation($1)`, [r1[0].id]);
  ok('Alice annule ; A3 redevient libre à 19h',
    (await as(null, `select * from public.booked_tables('menzah', $1, '19:00')`, [tomorrow])).length === 0);

  console.log('\nCommandes');
  const items = JSON.stringify([
    { item_id: (await db.query<{ id: string }>(`select id from public.menu_items where name = 'The 716 Burger'`)).rows[0].id, qty: 2, note: 'sans oignon' },
    { item_id: (await db.query<{ id: string }>(`select id from public.menu_items where name = 'Coca-Cola'`)).rows[0].id, qty: 1 },
  ]);
  const o = (await as(alice, `select * from public.place_order('menzah', 'delivery', $1::jsonb, 'cash', null, 'Rue 1, Menzah 6')`, [items]))[0];
  ok('total recalculé côté serveur : 2×27 + 6 + 2 livraison = 62 DT', Number(o.total) === 62 && Number(o.subtotal) === 60 && o.points_earned === 60);
  ok('lignes de commande avec prix figés', (await as(alice, `select * from public.order_items where order_id = $1`, [o.id])).length === 2);
  ok('table inconnue refusée en sur place',
    await fails(() => as(alice, `select public.place_order('menzah', 'dine_in', $1::jsonb, 'cash', 'Z99')`, [items]), /table inconnu/i));
  ok('sur place avec table A4 accepté',
    (await as(alice, `select * from public.place_order('menzah', 'dine_in', $1::jsonb, 'cash', 'a4')`, [items]))[0]?.table_code === 'A4');
  ok('quantité négative refusée',
    await fails(() => as(alice, `select public.place_order('menzah', 'takeaway', '[{"item_id":"x","qty":-1}]'::jsonb)`)));
  ok('Bob ne voit pas les commandes d’Alice', (await as(bob, `select * from public.orders`)).length === 0);
  ok('un client ne peut pas changer le statut',
    await fails(() => as(alice, `select public.set_order_status($1, 'completed')`, [o.id]), /personnel/));
  await as(staff, `select public.set_order_status($1, 'preparing')`, [o.id]);
  await as(staff, `select public.set_order_status($1, 'completed')`, [o.id]);
  const pts = (await as(alice, `select points from public.profiles where id = auth.uid()`))[0].points;
  ok('commande terminée par le staff → +60 points pour Alice (110)', pts === 110, `(points = ${pts})`);

  console.log('\nFidélité & stock');
  ok('Alice échange 100 points', (await as(alice, `select public.redeem_points(100) as r`))[0].r === 10);
  ok('points insuffisants refusé', await fails(() => as(alice, `select public.redeem_points(100)`), /insuffisants/));
  const burger = JSON.parse(items)[0].item_id;
  await as(staff, `select public.set_item_available($1, false)`, [burger]);
  ok('plat en rupture → commande refusée',
    await fails(() => as(alice, `select public.place_order('menzah', 'takeaway', $1::jsonb)`, [items]), /plus disponible/));
  ok('un client ne peut pas marquer un plat en rupture',
    await fails(() => as(alice, `select public.set_item_available($1, true)`, [burger]), /personnel/));

  console.log(`\n${passed} réussis, ${failed} échoués`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
