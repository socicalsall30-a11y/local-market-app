-- Local Market App — full schema. Run once in Supabase SQL Editor.
-- Auth is Supabase built-in Email OTP (nothing to create for it here).

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('customer','shop_owner','admin')),
  name text not null,
  phone text,                 -- plain contact number, NOT verified by OTP
  email text,
  pincode text,
  address text,
  lat double precision,
  lng double precision,
  created_at timestamptz default now()
);

create table if not exists public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  owner_name text not null,
  name text not null,
  phone text not null,
  email text,
  pincode text not null,
  address text not null,
  lat double precision,
  lng double precision,
  opening_year int,
  gst_no text,
  owner_photo_url text,
  shop_photo_url text,
  categories text[] not null default '{}',
  experience_years int,
  is_open boolean not null default true,
  verified boolean not null default false,
  -- Delivery rules (shops): free above X, else fee or self-pickup
  free_delivery_min numeric(10,2),            -- e.g. 200 => "Free delivery above ₹200"; null = no free delivery
  delivery_fee numeric(10,2) not null default 20,
  allows_pickup boolean not null default true,
  delivery_minutes int not null default 30,
  -- Services (mistri / teachers)
  service_price numeric(10,2),                -- visit / fee shown next to rating
  service_price_unit text default 'visit',    -- visit | hour | day | month
  specialization text,
  created_at timestamptz default now()
);

create table if not exists public.ratings (
  shop_id uuid not null references public.shops(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  stars int not null check (stars between 1 and 5),
  comment text,
  created_at timestamptz default now(),
  primary key (shop_id, user_id)
);

create table if not exists public.shop_items (
  shop_id uuid not null references public.shops(id) on delete cascade,
  item_id text not null,          -- id from lib/items.ts, or 'custom_<uuid>'
  custom_name_en text,
  custom_name_hi text,
  price numeric(10,2) not null check (price >= 0),
  unit text not null default 'Kg',
  in_stock boolean not null default true,
  updated_at timestamptz default now(),
  primary key (shop_id, item_id)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id) on delete cascade,
  shop_id uuid not null references public.shops(id) on delete cascade,
  items jsonb not null,           -- [{item_id,name,price,unit,qty}]
  subtotal numeric(10,2) not null default 0,
  delivery_type text not null default 'delivery' check (delivery_type in ('delivery','pickup')),
  delivery_fee numeric(10,2) not null default 0,
  delivery_address text,
  -- Safe default: pay on delivery. No online payment gateway is used.
  payment_method text not null default 'COD' check (payment_method in ('COD','UPI_ON_DELIVERY')),
  total numeric(10,2) not null,
  status text not null default 'pending' check (status in ('pending','accepted','cancelled','completed')),
  created_at timestamptz default now()
);

create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  shop_id uuid not null references public.shops(id) on delete cascade,
  primary key (user_id, shop_id)
);

create table if not exists public.news (
  id uuid primary key default gen_random_uuid(),
  text_en text not null,
  text_hi text not null,
  active boolean default true,
  created_at timestamptz default now()
);

create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  title_en text not null,
  title_hi text not null,
  image_url text,
  active boolean default true
);

create table if not exists public.referrals (
  code text primary key,
  owner_id uuid references auth.users(id) on delete cascade,
  uses int default 0
);

-- ---------- Row Level Security ----------
alter table public.profiles enable row level security;
alter table public.shops enable row level security;
alter table public.shop_items enable row level security;
alter table public.orders enable row level security;
alter table public.favorites enable row level security;
alter table public.news enable row level security;
alter table public.banners enable row level security;
alter table public.referrals enable row level security;
alter table public.ratings enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- profiles: own row only (role can't be self-set to admin)
create policy "profile read own" on public.profiles for select using (auth.uid() = id or public.is_admin());
create policy "profile insert own" on public.profiles for insert with check (auth.uid() = id and role in ('customer','shop_owner'));
create policy "profile update own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id and role in ('customer','shop_owner'));

-- shops: public read (customers browse), owner writes, only admin can verify
create policy "shops public read" on public.shops for select using (true);
create policy "shops insert own" on public.shops for insert with check (auth.uid() = owner_id and verified = false);
create policy "shops update own" on public.shops for update using (auth.uid() = owner_id or public.is_admin())
  with check (public.is_admin() or (auth.uid() = owner_id and verified = (select s.verified from public.shops s where s.id = shops.id)));

create policy "items public read" on public.shop_items for select using (true);
create policy "items owner write" on public.shop_items for all
  using (exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid()));

create policy "orders customer read" on public.orders for select using (auth.uid() = customer_id);
create policy "orders shop read" on public.orders for select using (exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid()));
create policy "orders customer insert" on public.orders for insert with check (auth.uid() = customer_id and status = 'pending');
create policy "orders customer cancel" on public.orders for update using (auth.uid() = customer_id) with check (status = 'cancelled');
create policy "orders shop update" on public.orders for update
  using (exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid()))
  with check (status in ('accepted','cancelled','completed'));

create policy "ratings public read" on public.ratings for select using (true);
create policy "ratings own write" on public.ratings for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and not exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid()));

create policy "fav own" on public.favorites for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "news public read" on public.news for select using (active);
create policy "news admin write" on public.news for all using (public.is_admin()) with check (public.is_admin());
create policy "banners public read" on public.banners for select using (active);
create policy "banners admin write" on public.banners for all using (public.is_admin()) with check (public.is_admin());
create policy "ref own" on public.referrals for all using (auth.uid() = owner_id or public.is_admin()) with check (auth.uid() = owner_id);

-- ---------- Nearby shops/providers within radius (Haversine) + average rating ----------
create or replace function public.nearby_shops(p_lat double precision, p_lng double precision, p_radius_km double precision default 2)
returns table (
  id uuid, name text, owner_name text, phone text, categories text[], experience_years int,
  owner_photo_url text, shop_photo_url text, is_open boolean, verified boolean,
  pincode text, address text, distance_km double precision,
  free_delivery_min numeric, delivery_fee numeric, allows_pickup boolean, delivery_minutes int,
  service_price numeric, service_price_unit text, specialization text,
  avg_rating numeric, rating_count bigint
)
language sql stable as $$
  select t.id, t.name, t.owner_name, t.phone, t.categories, t.experience_years,
         t.owner_photo_url, t.shop_photo_url, t.is_open, t.verified, t.pincode, t.address, t.distance_km,
         t.free_delivery_min, t.delivery_fee, t.allows_pickup, t.delivery_minutes,
         t.service_price, t.service_price_unit, t.specialization,
         coalesce((select round(avg(r.stars)::numeric, 1) from public.ratings r where r.shop_id = t.id), 0) as avg_rating,
         (select count(*) from public.ratings r where r.shop_id = t.id) as rating_count
  from (
    select s.*,
           6371 * 2 * asin(sqrt(
             power(sin(radians(s.lat - p_lat) / 2), 2) +
             cos(radians(p_lat)) * cos(radians(s.lat)) * power(sin(radians(s.lng - p_lng) / 2), 2)
           )) as distance_km
    from public.shops s
    where s.lat is not null and s.lng is not null
  ) t
  where t.distance_km <= p_radius_km
  order by t.distance_km;
$$;

-- Lowest price per item within radius (for "Today's cheapest rates")
create or replace function public.lowest_prices(p_lat double precision, p_lng double precision, p_radius_km double precision default 2)
returns table (item_id text, custom_name_en text, custom_name_hi text, price numeric, unit text, shop_id uuid, shop_name text, phone text, distance_km double precision)
language sql stable as $$
  select distinct on (i.item_id, i.unit)
         i.item_id, i.custom_name_en, i.custom_name_hi, i.price, i.unit, n.id, n.name, n.phone, n.distance_km
  from public.shop_items i
  join public.nearby_shops(p_lat, p_lng, p_radius_km) n on n.id = i.shop_id
  where i.in_stock and n.is_open
  order by i.item_id, i.unit, i.price asc;
$$;

-- "Latest Products": 5 most recently updated in-stock items near you (one per item)
create or replace function public.latest_products(p_lat double precision, p_lng double precision, p_radius_km double precision default 2)
returns table (item_id text, custom_name_en text, custom_name_hi text, price numeric, unit text, shop_id uuid, shop_name text, updated_at timestamptz)
language sql stable as $$
  select * from (
    select distinct on (i.item_id) i.item_id, i.custom_name_en, i.custom_name_hi, i.price, i.unit,
           n.id, n.name, i.updated_at
    from public.shop_items i
    join public.nearby_shops(p_lat, p_lng, p_radius_km) n on n.id = i.shop_id
    where i.in_stock and n.is_open
    order by i.item_id, i.updated_at desc
  ) x
  order by x.updated_at desc
  limit 5;
$$;

-- ---------- Storage bucket for compressed photos ----------
insert into storage.buckets (id, name, public) values ('photos', 'photos', true) on conflict do nothing;
create policy "photos public read" on storage.objects for select using (bucket_id = 'photos');
create policy "photos own upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos own update" on storage.objects for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- Realtime for live price + order bell
alter publication supabase_realtime add table public.shop_items;
alter publication supabase_realtime add table public.orders;

-- To make yourself admin (run once after you sign up):
-- update public.profiles set role = 'admin' where email = 'your@email.com';
