-- PaidaStarFlorist (paidastarflorist) — Supabase PostgreSQL Schema & RLS Policies
-- Run this script in the Supabase SQL Editor.

create extension if not exists pgcrypto;

-- ============================================================================
-- 1. TABLES
-- ============================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  full_name text,
  phone text,
  created_at timestamptz not null default now()
);

create table if not exists public.shop_settings (
  id integer primary key default 1 check (id = 1),
  base_delivery_fee_sen integer not null default 500 check (base_delivery_fee_sen >= 0),
  included_km double precision not null default 3.0 check (included_km >= 0),
  per_km_fee_sen integer not null default 150 check (per_km_fee_sen >= 0),
  max_auto_delivery_km double precision not null default 30.0 check (max_auto_delivery_km > 0),
  road_distance_multiplier double precision not null default 1.25 check (road_distance_multiplier >= 1.0),
  updated_at timestamptz not null default now()
);

insert into public.shop_settings (
  id,
  base_delivery_fee_sen,
  included_km,
  per_km_fee_sen,
  max_auto_delivery_km,
  road_distance_multiplier
)
values (1, 500, 3.0, 150, 30.0, 1.25)
on conflict (id) do nothing;

create table if not exists public.flowers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  price_sen integer not null check (price_sen > 0),
  category text not null check (category in ('Bouquet', 'Add-on')),
  image_url text,
  is_available boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null,
  recipient_name text,
  recipient_phone text,
  address_line text not null,
  postcode text not null,
  city text not null,
  lat double precision not null,
  lng double precision not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  user_id uuid references public.profiles(id) on delete set null,
  source text not null default 'website' check (source in ('website', 'instagram_manual')),
  order_type text not null check (order_type in ('catalog', 'custom')),
  fulfillment_type text not null default 'delivery' check (fulfillment_type in ('delivery', 'pickup')),
  subtotal_sen integer check (subtotal_sen is null or subtotal_sen >= 0),
  delivery_distance_km double precision check (delivery_distance_km is null or delivery_distance_km >= 0),
  delivery_fee_sen integer not null default 0 check (delivery_fee_sen >= 0),
  delivery_fee_status text not null default 'confirmed' check (delivery_fee_status in ('confirmed', 'pending_review')),
  is_delivery_fee_overridden boolean not null default false,
  delivery_fee_note text,
  total_sen integer check (total_sen is null or total_sen >= 0),
  delivery_date date not null,
  delivery_time_slot text not null,
  is_for_other boolean not null default false,
  customer_name text not null,
  customer_phone text not null,
  recipient_name text,
  recipient_phone text,
  delivery_address text,
  delivery_lat double precision,
  delivery_lng double precision,
  card_message text,
  additional_notes text,
  custom_photo_urls text[] not null default '{}',
  payment_method text not null check (payment_method in ('cod', 'duitnow_qr', 'online_gateway')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'pending_verification', 'paid')),
  payment_receipt_url text,
  order_status text not null default 'pending' check (
    order_status in (
      'quote_pending',
      'pending',
      'preparing',
      'out_for_delivery',
      'arrived',
      'completed',
      'cancelled'
    )
  ),
  created_at timestamptz not null default now()
);

create index if not exists idx_orders_delivery_schedule
  on public.orders (delivery_date asc, delivery_time_slot asc);

create index if not exists idx_orders_user_id
  on public.orders (user_id);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  flower_id uuid references public.flowers(id) on delete set null,
  item_name_snapshot text not null,
  unit_price_sen integer not null check (unit_price_sen >= 0),
  quantity integer not null check (quantity >= 1),
  line_total_sen integer not null check (line_total_sen >= 0)
);

create index if not exists idx_order_items_order_id
  on public.order_items (order_id);

create table if not exists public.special_dates (
  id uuid primary key default gen_random_uuid(),
  event_date date not null unique,
  title text not null,
  admin_remark text,
  customer_notice text,
  is_blocked boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 2. FUNCTIONS & TRIGGERS
-- ============================================================================

-- Helper to check admin role without triggering recursive RLS evaluation on profiles
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Automatically create a customer profile when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, full_name, phone)
  values (
    new.id,
    'customer',
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'phone', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ============================================================================
-- 3. ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.shop_settings enable row level security;
alter table public.flowers enable row level security;
alter table public.customer_addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.special_dates enable row level security;

-- profiles: users can read their own profile; admins can read all profiles.
-- Users can only update full_name and phone (role cannot be modified by users).
revoke update on public.profiles from authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

-- shop_settings: public read, admin write
drop policy if exists "shop_settings_public_select" on public.shop_settings;
create policy "shop_settings_public_select"
  on public.shop_settings
  for select
  to anon, authenticated
  using (true);

drop policy if exists "shop_settings_admin_all" on public.shop_settings;
create policy "shop_settings_admin_all"
  on public.shop_settings
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- flowers: public read, admin write
drop policy if exists "flowers_public_select" on public.flowers;
create policy "flowers_public_select"
  on public.flowers
  for select
  to anon, authenticated
  using (true);

drop policy if exists "flowers_admin_all" on public.flowers;
create policy "flowers_admin_all"
  on public.flowers
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- special_dates: public read, admin write
drop policy if exists "special_dates_public_select" on public.special_dates;
create policy "special_dates_public_select"
  on public.special_dates
  for select
  to anon, authenticated
  using (true);

drop policy if exists "special_dates_admin_all" on public.special_dates;
create policy "special_dates_admin_all"
  on public.special_dates
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- customer_addresses: users can only read/write their own rows
drop policy if exists "customer_addresses_own_all" on public.customer_addresses;
create policy "customer_addresses_own_all"
  on public.customer_addresses
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Helper to check whether an order_item insert belongs to a valid website order
create or replace function public.can_insert_order_item(target_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.orders o
    where o.id = target_order_id
      and o.source = 'website'
      and o.order_status in ('pending', 'quote_pending')
      and (o.user_id is null or o.user_id = auth.uid())
  );
$$;

-- orders: allow guest (anon) and logged-in customer inserts; customers can select their own orders; admin has full access
drop policy if exists "orders_public_insert" on public.orders;
create policy "orders_public_insert"
  on public.orders
  for insert
  to anon, authenticated
  with check (
    (user_id is null or user_id = auth.uid())
    and source = 'website'
    and payment_status = 'unpaid'
    and is_delivery_fee_overridden = false
    and order_status in ('pending', 'quote_pending')
    and delivery_fee_status in ('confirmed', 'pending_review')
  );

drop policy if exists "orders_select_own" on public.orders;
create policy "orders_select_own"
  on public.orders
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "orders_admin_all" on public.orders;
create policy "orders_admin_all"
  on public.orders
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- order_items: allow guest (anon) and logged-in customer inserts for their new order; customers can select items for their own orders; admin has full access
drop policy if exists "order_items_public_insert" on public.order_items;
create policy "order_items_public_insert"
  on public.order_items
  for insert
  to anon, authenticated
  with check (public.can_insert_order_item(order_id));

drop policy if exists "order_items_select_own" on public.order_items;
create policy "order_items_select_own"
  on public.order_items
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.orders o
      where o.id = order_items.order_id
        and o.user_id = auth.uid()
    )
  );

drop policy if exists "order_items_admin_all" on public.order_items;
create policy "order_items_admin_all"
  on public.order_items
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================================
-- 4. PROMOTE FIRST ADMIN (RUN MANUALLY AFTER SIGNING UP)
-- ============================================================================
-- Replace 'admin@example.com' with your family admin's signup email:
--
-- update public.profiles
-- set role = 'admin'
-- where id = (
--   select id
--   from auth.users
--   where email = 'admin@example.com'
-- );
