-- =====================================================================
-- The 716 — schéma Supabase
-- Restaurants, plan de salle, carte, profils clients, réservations,
-- commandes, fidélité, rôle « staff » pour le back-office.
-- =====================================================================

create extension if not exists btree_gist;

-- ---------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------
create type public.user_role as enum ('client', 'staff', 'admin');
create type public.reservation_status as enum ('confirmed', 'cancelled', 'seated', 'no_show');
create type public.order_status as enum ('received', 'preparing', 'ready', 'completed', 'cancelled');
create type public.order_mode as enum ('dine_in', 'takeaway', 'delivery');
create type public.payment_method as enum ('cash', 'card');

-- ---------------------------------------------------------------------
-- Restaurants & plan de salle
-- ---------------------------------------------------------------------
create table public.branches (
  id          text primary key,              -- 'cun', 'menzah'
  name        text not null,
  area        text not null,
  address     text not null,
  phone       text not null,
  email       text,
  instagram   text,
  facebook    text,
  hours       text not null,
  open_hour   smallint not null check (open_hour between 0 and 23),
  close_hour  smallint not null check (close_hour between 0 and 23),
  delivery_fee numeric(10,3) not null default 2.000,
  active      boolean not null default true
);

create table public.dining_tables (
  id         text primary key,                -- 'menzah-S1'
  branch_id  text not null references public.branches(id) on delete cascade,
  code       text not null,                   -- 'S1' (étiquette sur le QR code)
  zone       text not null,                   -- 'Salle' | 'Terrasse' | 'Lounge'
  seats      smallint not null check (seats > 0),
  active     boolean not null default true,
  unique (branch_id, code)
);

-- ---------------------------------------------------------------------
-- Carte
-- ---------------------------------------------------------------------
create table public.menu_categories (
  id         text primary key,
  name       text not null,
  emoji      text not null default '🍽️',
  position   int  not null default 0
);

create table public.menu_items (
  id           text primary key,
  category_id  text not null references public.menu_categories(id) on delete cascade,
  name         text not null,
  description  text not null default '',
  price        numeric(10,3) not null check (price >= 0),
  old_price    numeric(10,3) check (old_price is null or old_price > price),
  popular      boolean not null default false,
  available    boolean not null default true,   -- rupture de stock
  image_url    text,
  position     int not null default 0
);
create index on public.menu_items (category_id, position);

-- ---------------------------------------------------------------------
-- Profils (1-1 avec auth.users)
-- ---------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text not null default '',
  phone       text not null default '',
  points      int  not null default 50 check (points >= 0),   -- 50 pts de bienvenue
  role        public.user_role not null default 'client',
  branch_id   text references public.branches(id),            -- pour le staff : son restaurant
  push_token  text,
  created_at  timestamptz not null default now()
);

-- Création automatique du profil à l'inscription (name/phone passés en metadata)
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, phone)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'name', ''),
          coalesce(new.raw_user_meta_data->>'phone', ''));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helpers de rôle
create function public.is_staff(p_branch text default null) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and (role = 'admin' or (role = 'staff' and (p_branch is null or branch_id = p_branch)))
  );
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Un client ne peut pas modifier lui-même ses points ni son rôle
create function public.protect_profile_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- Pas d'utilisateur connecté = éditeur SQL / clé service_role (accès admin du tableau de bord).
  -- Les requêtes anonymes de l'app sont déjà bloquées par la RLS.
  if auth.uid() is null or current_setting('app.bypass_profile_guard', true) = 'on' then
    return new;
  end if;
  if not public.is_admin() then
    new.points    := old.points;
    new.role      := old.role;
    new.branch_id := old.branch_id;
  end if;
  return new;
end $$;

create trigger profiles_guard before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- ---------------------------------------------------------------------
-- Réservations
-- Une réservation bloque la table 2 h. La contrainte d'exclusion garantit
-- qu'aucune double réservation n'est possible, même en cas de clics simultanés.
-- ---------------------------------------------------------------------
create table public.reservations (
  id          uuid primary key default gen_random_uuid(),
  ref         text not null unique default upper(substr(md5(random()::text), 1, 6)),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  branch_id   text not null references public.branches(id),
  table_id    text not null references public.dining_tables(id),
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  during      tstzrange generated always as (tstzrange(starts_at, ends_at)) stored,
  guests      smallint not null check (guests between 1 and 20),
  note        text,
  status      public.reservation_status not null default 'confirmed',
  created_at  timestamptz not null default now(),
  constraint no_double_booking exclude using gist (table_id with =, during with &&)
    where (status in ('confirmed', 'seated'))
);
create index on public.reservations (user_id, starts_at desc);

-- Durée d'occupation d'une table : 2 h
create function public.set_reservation_end() returns trigger
language plpgsql as $$
begin
  new.ends_at := new.starts_at + interval '2 hours';
  return new;
end $$;
create trigger reservations_set_end before insert or update of starts_at on public.reservations
  for each row execute function public.set_reservation_end();
create index on public.reservations (branch_id, starts_at);

-- Tables occupées pour un créneau (sans exposer qui a réservé)
create function public.booked_tables(p_branch text, p_date date, p_time time)
returns setof text
language sql stable security definer set search_path = public as $$
  select distinct r.table_id
  from public.reservations r
  where r.branch_id = p_branch
    and r.status in ('confirmed', 'seated')
    and r.during && tstzrange(
          ((p_date + p_time) at time zone 'Africa/Tunis'),
          ((p_date + p_time) at time zone 'Africa/Tunis') + interval '2 hours');
$$;

-- Création d'une réservation avec toutes les vérifications côté serveur
create function public.create_reservation(
  p_table text, p_date date, p_time time, p_guests int, p_note text default null
) returns public.reservations
language plpgsql security definer set search_path = public as $$
declare
  t   public.dining_tables;
  b   public.branches;
  ts  timestamptz := (p_date + p_time) at time zone 'Africa/Tunis';
  res public.reservations;
begin
  if auth.uid() is null then raise exception 'Connexion requise' using errcode = '28000'; end if;
  select * into t from public.dining_tables where id = p_table and active;
  if not found then raise exception 'Table inconnue'; end if;
  select * into b from public.branches where id = t.branch_id and active;
  if p_guests > t.seats then raise exception 'Table trop petite pour % personnes', p_guests; end if;
  if ts < now() + interval '30 minutes' then raise exception 'Ce créneau est déjà passé'; end if;
  if ts > now() + interval '60 days' then raise exception 'Réservation possible jusqu''à 60 jours à l''avance'; end if;
  if extract(hour from p_time) < b.open_hour or extract(hour from p_time) > b.close_hour then
    raise exception 'Restaurant fermé à cette heure';
  end if;

  begin
    insert into public.reservations (user_id, branch_id, table_id, starts_at, guests, note)
    values (auth.uid(), t.branch_id, t.id, ts, p_guests, nullif(trim(p_note), ''))
    returning * into res;
  exception when exclusion_violation then
    raise exception 'Désolé, cette table vient d''être réservée. Choisissez-en une autre.' using errcode = 'P0001';
  end;
  return res;
end $$;

-- Annulation par le client (jusqu'à 2 h avant)
create function public.cancel_reservation(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.reservations
     set status = 'cancelled'
   where id = p_id and user_id = auth.uid() and status = 'confirmed'
     and starts_at > now() + interval '2 hours';
  if not found then raise exception 'Annulation impossible (moins de 2 h avant ou déjà annulée)'; end if;
end $$;

-- ---------------------------------------------------------------------
-- Commandes
-- ---------------------------------------------------------------------
create table public.orders (
  id            uuid primary key default gen_random_uuid(),
  ref           text not null unique default upper(substr(md5(random()::text), 1, 6)),
  user_id       uuid not null references public.profiles(id) on delete cascade,
  branch_id     text not null references public.branches(id),
  mode          public.order_mode not null,
  table_code    text,
  address       text,
  payment       public.payment_method not null default 'cash',
  paid          boolean not null default false,
  status        public.order_status not null default 'received',
  subtotal      numeric(10,3) not null,
  delivery_fee  numeric(10,3) not null default 0,
  total         numeric(10,3) not null,
  points_earned int not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (mode <> 'dine_in'  or table_code is not null),
  check (mode <> 'delivery' or address is not null)
);
create index on public.orders (user_id, created_at desc);
create index on public.orders (branch_id, status, created_at desc);

create table public.order_items (
  id          bigint generated always as identity primary key,
  order_id    uuid not null references public.orders(id) on delete cascade,
  item_id     text not null references public.menu_items(id),
  name        text not null,          -- copie au moment de la commande
  unit_price  numeric(10,3) not null, -- prix figé, même si la carte change ensuite
  qty         int not null check (qty between 1 and 50),
  note        text
);
create index on public.order_items (order_id);

-- Passage de commande : les prix sont recalculés côté serveur depuis la carte.
-- p_items = [{"item_id": "...", "qty": 2, "note": "sans oignon"}, ...]
create function public.place_order(
  p_branch text, p_mode public.order_mode, p_items jsonb,
  p_payment public.payment_method default 'cash',
  p_table text default null, p_address text default null
) returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  b        public.branches;
  o        public.orders;
  line     jsonb;
  it       public.menu_items;
  q        int;
  sub      numeric(10,3) := 0;
  fee      numeric(10,3) := 0;
begin
  if auth.uid() is null then raise exception 'Connexion requise' using errcode = '28000'; end if;
  select * into b from public.branches where id = p_branch and active;
  if not found then raise exception 'Restaurant inconnu'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Panier vide'; end if;
  if p_mode = 'dine_in' and not exists (
       select 1 from public.dining_tables where branch_id = p_branch and upper(code) = upper(trim(p_table)) and active) then
    raise exception 'Numéro de table inconnu : %', coalesce(p_table, '—');
  end if;
  if p_mode = 'delivery' and length(coalesce(trim(p_address), '')) < 6 then raise exception 'Adresse de livraison requise'; end if;
  if p_mode = 'delivery' then fee := b.delivery_fee; end if;

  insert into public.orders (user_id, branch_id, mode, table_code, address, payment, subtotal, delivery_fee, total)
  values (auth.uid(), p_branch, p_mode,
          case when p_mode = 'dine_in' then upper(trim(p_table)) end,
          case when p_mode = 'delivery' then trim(p_address) end,
          p_payment, 0, fee, fee)
  returning * into o;

  for line in select * from jsonb_array_elements(p_items) loop
    q := (line->>'qty')::int;
    select * into it from public.menu_items where id = line->>'item_id';
    if not found then raise exception 'Plat inconnu : %', line->>'item_id'; end if;
    if not it.available then raise exception '« % » n''est plus disponible', it.name; end if;
    if q is null or q < 1 or q > 50 then raise exception 'Quantité invalide pour %', it.name; end if;
    insert into public.order_items (order_id, item_id, name, unit_price, qty, note)
    values (o.id, it.id, it.name, it.price, q, nullif(trim(line->>'note'), ''));
    sub := sub + it.price * q;
  end loop;

  update public.orders
     set subtotal = sub, total = sub + fee, points_earned = floor(sub)::int
   where id = o.id
  returning * into o;
  return o;
end $$;

-- Mise à jour du statut par le staff ; points crédités quand la commande est terminée
create function public.set_order_status(p_order uuid, p_status public.order_status) returns public.orders
language plpgsql security definer set search_path = public as $$
declare o public.orders;
begin
  select * into o from public.orders where id = p_order for update;
  if not found then raise exception 'Commande inconnue'; end if;
  if not public.is_staff(o.branch_id) then raise exception 'Réservé au personnel' using errcode = '42501'; end if;

  update public.orders set status = p_status, updated_at = now(),
         paid = paid or (p_status = 'completed' and payment = 'cash')
   where id = p_order returning * into o;

  if p_status = 'completed' then
    perform set_config('app.bypass_profile_guard', 'on', true);
    update public.profiles set points = points + o.points_earned where id = o.user_id;
    perform set_config('app.bypass_profile_guard', 'off', true);
  end if;
  return o;
end $$;

-- Rupture de stock : le staff peut masquer / réactiver un plat (sans toucher au prix)
create function public.set_item_available(p_item text, p_available boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Réservé au personnel' using errcode = '42501'; end if;
  update public.menu_items set available = p_available where id = p_item;
end $$;

-- Échange de points contre une récompense
create function public.redeem_points(p_cost int) returns int
language plpgsql security definer set search_path = public as $$
declare remaining int;
begin
  if p_cost not in (100, 250, 500) then raise exception 'Récompense inconnue'; end if;
  perform set_config('app.bypass_profile_guard', 'on', true);
  update public.profiles set points = points - p_cost
   where id = auth.uid() and points >= p_cost
  returning points into remaining;
  perform set_config('app.bypass_profile_guard', 'off', true);
  if remaining is null then raise exception 'Points insuffisants'; end if;
  return remaining;
end $$;

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.branches        enable row level security;
alter table public.dining_tables   enable row level security;
alter table public.menu_categories enable row level security;
alter table public.menu_items      enable row level security;
alter table public.profiles        enable row level security;
alter table public.reservations    enable row level security;
alter table public.orders          enable row level security;
alter table public.order_items     enable row level security;

-- Lecture publique : restaurants, tables, carte
create policy "public read" on public.branches        for select using (true);
create policy "public read" on public.dining_tables   for select using (true);
create policy "public read" on public.menu_categories for select using (true);
create policy "public read" on public.menu_items      for select using (true);

-- Écriture de la carte / des tables : admin uniquement
create policy "admin write" on public.branches        for all using (public.is_admin()) with check (public.is_admin());
create policy "admin write" on public.dining_tables   for all using (public.is_admin()) with check (public.is_admin());
create policy "admin write" on public.menu_categories for all using (public.is_admin()) with check (public.is_admin());
create policy "admin write" on public.menu_items      for all using (public.is_admin()) with check (public.is_admin());

-- Profils : chacun le sien ; le staff voit les clients (nom/téléphone pour les réservations)
create policy "own profile read"   on public.profiles for select using (id = auth.uid() or public.is_staff());
create policy "own profile update" on public.profiles for update using (id = auth.uid());

-- Réservations : le client voit les siennes, le staff celles de son restaurant.
-- Création / annulation uniquement via les fonctions ci-dessus.
create policy "own or staff read" on public.reservations for select
  using (user_id = auth.uid() or public.is_staff(branch_id));
create policy "staff update" on public.reservations for update
  using (public.is_staff(branch_id));

-- Commandes : idem ; création via place_order, statut via set_order_status
create policy "own or staff read" on public.orders for select
  using (user_id = auth.uid() or public.is_staff(branch_id));
create policy "own or staff read" on public.order_items for select
  using (exists (select 1 from public.orders o where o.id = order_id
                 and (o.user_id = auth.uid() or public.is_staff(o.branch_id))));

-- Les fonctions sont appelables par les utilisateurs connectés uniquement
revoke execute on function public.create_reservation, public.cancel_reservation,
  public.place_order, public.set_order_status, public.redeem_points, public.set_item_available from public, anon;
grant execute on function public.create_reservation, public.cancel_reservation,
  public.place_order, public.set_order_status, public.redeem_points, public.set_item_available to authenticated;
grant execute on function public.booked_tables to anon, authenticated;

-- ---------------------------------------------------------------------
-- Temps réel : suivi de commande côté client, nouvelles commandes côté staff
-- ---------------------------------------------------------------------
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.orders, public.reservations;
  end if;
end $$;
