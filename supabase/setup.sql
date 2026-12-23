-- B14 Hub backend. Supabase > SQL Editor > New query > paste all > Run.
-- Safe to run again: policies are dropped and re-created. NOTE: not yet run against a real project. If you see an error, read it and fix that line first.
-- STEP 1 below creates tables and security rules. STEP 2 (at the bottom) is run AFTER you create the three users.

create table if not exists public.items (
  id text primary key, name text not null, seller text not null default '',
  category text not null default 'vegetables',
  kind text not null check (kind in ('amount','unit')), unit text not null default '',
  price numeric, qty integer,
  status text not null default 'in' check (status in ('in','low','out','ask','pre')),
  min_amount numeric, approx boolean not null default false, sort integer not null default 0,
  description text not null default '', images text[] not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin','farmer')),
  seller text, display_name text, phone text, notes text
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null, phone text not null, mode text not null, place text,
  order_date text, order_time text, outside_hours boolean default false,
  items jsonb not null, total numeric, unpriced integer, note text,
  status text not null default 'new' check (status in ('new','confirmed','completed','cancelled')),
  fee numeric, cost numeric
);

-- length limits so nobody can stuff huge text into the database
alter table public.items drop constraint if exists items_limits;
alter table public.items add constraint items_limits check (char_length(name) between 1 and 100 and char_length(description) <= 600 and coalesce(array_length(images,1),0) <= 10);

create or replace function public.my_role() returns text language sql stable security definer set search_path = public as $$ select role from public.profiles where user_id = auth.uid() $$;
create or replace function public.my_seller() returns text language sql stable security definer set search_path = public as $$ select seller from public.profiles where user_id = auth.uid() $$;

alter table public.items enable row level security;
alter table public.profiles enable row level security;
alter table public.orders enable row level security;

-- items: everyone reads; admin edits all; a farmer edits only their own code
drop policy if exists "read items" on public.items;
create policy "read items" on public.items for select to anon, authenticated using (true);
drop policy if exists "add items" on public.items;
create policy "add items" on public.items for insert to authenticated with check (public.my_role() = 'admin' or (public.my_role() = 'farmer' and seller = public.my_seller()));
drop policy if exists "edit items" on public.items;
create policy "edit items" on public.items for update to authenticated using (public.my_role() = 'admin' or (public.my_role() = 'farmer' and seller = public.my_seller())) with check (public.my_role() = 'admin' or (public.my_role() = 'farmer' and seller = public.my_seller()));
drop policy if exists "admin removes items" on public.items;
create policy "admin removes items" on public.items for delete to authenticated using (public.my_role() = 'admin');

-- profiles: you can read your own; admin reads all (add or change profiles in the dashboard)
drop policy if exists "read profiles" on public.profiles;
create policy "read profiles" on public.profiles for select to authenticated using (user_id = auth.uid() or public.my_role() = 'admin');

-- orders: customers can only add a NEW order; only admin can read or change orders
drop policy if exists "customers place orders" on public.orders;
create policy "customers place orders" on public.orders for insert to anon, authenticated with check (status = 'new' and fee is null and cost is null and char_length(name) between 1 and 80 and char_length(phone) between 9 and 15 and char_length(coalesce(place,'')) <= 200 and char_length(coalesce(note,'')) <= 500 and jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 30);
drop policy if exists "admin reads orders" on public.orders;
create policy "admin reads orders" on public.orders for select to authenticated using (public.my_role() = 'admin');
drop policy if exists "admin edits orders" on public.orders;
create policy "admin edits orders" on public.orders for update to authenticated using (public.my_role() = 'admin') with check (public.my_role() = 'admin');
drop policy if exists "admin removes orders" on public.orders;
create policy "admin removes orders" on public.orders for delete to authenticated using (public.my_role() = 'admin');

-- photos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('product-images', 'product-images', true, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "read product images" on storage.objects;
create policy "read product images" on storage.objects for select to anon, authenticated using (bucket_id = 'product-images');
drop policy if exists "upload product images" on storage.objects;
create policy "upload product images" on storage.objects for insert to authenticated with check (bucket_id = 'product-images' and (public.my_role() = 'admin' or (public.my_role() = 'farmer' and (storage.foldername(name))[1] = public.my_seller())));
drop policy if exists "admin removes product images" on storage.objects;
create policy "admin removes product images" on storage.objects for delete to authenticated using (bucket_id = 'product-images' and public.my_role() = 'admin');

insert into public.items (id, name, seller, category, kind, unit, price, qty, status, min_amount, approx, sort) values
('spinach', 'Spinach', 'AK', 'vegetables', 'amount', '', null, null, 'in', 50, false, 1),
('sukuma', 'Sukuma wiki', 'AK', 'vegetables', 'amount', '', null, null, 'in', 50, false, 2),
('matumbo', 'Matumbo', 'AK', 'vegetables', 'amount', '', null, null, 'in', 50, false, 3),
('kunde', 'Kunde', 'AK', 'vegetables', 'amount', '', null, null, 'low', 50, false, 4),
('managu', 'Managu', 'AK', 'vegetables', 'amount', '', null, null, 'low', 50, false, 5),
('sagaa', 'Sagaa', 'AK', 'vegetables', 'amount', '', null, null, 'ask', 50, false, 6),
('sagaa-boiled', 'Sagaa, boiled and prepacked', 'AK', 'vegetables', 'amount', '', null, null, 'pre', 100, false, 7),
('eggs', 'Eggs', 'EM', 'eggs', 'unit', 'tray', 600, null, 'low', null, false, 8),
('chicken-broiler', 'Chicken, broiler', 'EM', 'poultry', 'unit', 'bird', null, null, 'low', null, false, 9),
('chicken-kienyeji', 'Chicken, kienyeji', 'EM', 'poultry', 'unit', 'bird', null, null, 'low', null, false, 10),
('turkey', 'Turkey', 'EM', 'poultry', 'unit', 'bird', null, null, 'low', null, false, 11),
('kondoo', 'Kondoo (sheep)', 'EM', 'sheep', 'unit', 'sheep', 3000, null, 'low', null, true, 12)
on conflict (id) do nothing;

-- ============ BEFORE STEP 2 (do in the Supabase dashboard) ============
-- A) Authentication > turn OFF new user sign-ups (only you add users).
-- B) Authentication > Users > Add user > Create new user, tick Auto Confirm. Create:
--      admin@b14hub.app   (the page turns the username admin into this)
--      farmer.a@b14hub.app
--      farmer.b@b14hub.app
--    Choose strong passwords of your own. Never put passwords in this file or in the page.

-- ============ STEP 2: run after the three users exist ============
insert into public.profiles (user_id, role, seller, display_name)
select id, 'admin', null, 'B14 Hub' from auth.users where email = 'admin@b14hub.app'
on conflict (user_id) do nothing;
insert into public.profiles (user_id, role, seller, display_name)
select id, 'farmer', 'AK', 'Farmer AK' from auth.users where email = 'farmer.a@b14hub.app'
on conflict (user_id) do nothing;
insert into public.profiles (user_id, role, seller, display_name)
select id, 'farmer', 'EM', 'Farmer EM' from auth.users where email = 'farmer.b@b14hub.app'
on conflict (user_id) do nothing;
