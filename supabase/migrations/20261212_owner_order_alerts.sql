-- Local Market owner order alerts and ETA-aware order management.
-- Re-runnable. Apply manually in Supabase SQL Editor after
-- 03_PROFILE_DELIVERY_WHATSAPP.sql and 20261203_security_hardening.sql.
-- This file is delivered for the project owner to apply; repository work does not execute it.

begin;

-- Order details are captured by a trusted trigger. Prices, fees and totals remain
-- calculated by create_order_secure and cannot be edited by browser clients.
alter table public.orders
  add column if not exists customer_phone_snapshot text,
  add column if not exists customer_distance_km numeric(8,3),
  add column if not exists delivery_eta_minutes integer;

do $$
begin
  if not exists (
    select 1 from pg_constraint
     where conrelid = 'public.orders'::regclass
       and conname = 'orders_delivery_eta_minutes_check'
  ) then
    alter table public.orders add constraint orders_delivery_eta_minutes_check
      check (delivery_eta_minutes is null or delivery_eta_minutes between 1 and 240);
  end if;
  if not exists (
    select 1 from pg_constraint
     where conrelid = 'public.orders'::regclass
       and conname = 'orders_customer_distance_nonnegative_check'
  ) then
    alter table public.orders add constraint orders_customer_distance_nonnegative_check
      check (customer_distance_km is null or customer_distance_km >= 0);
  end if;
end;
$$;

create or replace function public.capture_order_contact_snapshot()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_phone text;
  v_customer_lat double precision;
  v_customer_lng double precision;
  v_shop_lat double precision;
  v_shop_lng double precision;
  v_haversine double precision;
begin
  -- Always overwrite supplied snapshot values; never trust browser-supplied PII or distance.
  select p.phone, p.lat, p.lng
    into v_phone, v_customer_lat, v_customer_lng
    from public.profiles p
   where p.id = new.customer_id;
  select s.lat, s.lng
    into v_shop_lat, v_shop_lng
    from public.shops s
   where s.id = new.shop_id;

  new.customer_phone_snapshot := v_phone;
  new.customer_distance_km := null;

  if v_customer_lat between -90 and 90
     and v_customer_lng between -180 and 180
     and v_shop_lat between -90 and 90
     and v_shop_lng between -180 and 180 then
    v_haversine := power(sin(radians(v_shop_lat - v_customer_lat) / 2), 2)
      + cos(radians(v_customer_lat)) * cos(radians(v_shop_lat))
      * power(sin(radians(v_shop_lng - v_customer_lng) / 2), 2);
    new.customer_distance_km := round(
      (6371 * 2 * asin(sqrt(least(1.0, greatest(0.0, v_haversine)))))::numeric,
      3
    );
  end if;
  return new;
end;
$$;

revoke all on function public.capture_order_contact_snapshot() from public, anon, authenticated;
drop trigger if exists trg_capture_order_contact_snapshot on public.orders;
create trigger trg_capture_order_contact_snapshot
  before insert on public.orders
  for each row execute function public.capture_order_contact_snapshot();

-- Push endpoints and encryption keys are private to the authenticated shop owner.
create table if not exists public.owner_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  shop_id uuid not null references public.shops(id) on delete cascade,
  endpoint text not null check (endpoint ~ '^https://'),
  subscription jsonb not null check (jsonb_typeof(subscription) = 'object'),
  created_at timestamptz not null default now(),
  unique (owner_id, endpoint)
);

create index if not exists owner_push_subscriptions_shop_idx
  on public.owner_push_subscriptions (shop_id);

alter table public.owner_push_subscriptions enable row level security;
grant usage on schema public to authenticated;
revoke all on table public.owner_push_subscriptions from public, anon, authenticated;
grant select, insert, delete on table public.owner_push_subscriptions to authenticated;

drop policy if exists "owner push subscriptions select own" on public.owner_push_subscriptions;
drop policy if exists "owner push subscriptions insert own" on public.owner_push_subscriptions;
drop policy if exists "owner push subscriptions delete own" on public.owner_push_subscriptions;
create policy "owner push subscriptions select own"
  on public.owner_push_subscriptions for select to authenticated
  using (
    owner_id = auth.uid()
    and exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid())
  );
create policy "owner push subscriptions insert own"
  on public.owner_push_subscriptions for insert to authenticated
  with check (
    owner_id = auth.uid()
    and exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid())
  );
create policy "owner push subscriptions delete own"
  on public.owner_push_subscriptions for delete to authenticated
  using (
    owner_id = auth.uid()
    and exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid())
  );

-- Acceptance sets ETA and status in one owner-checked update.
create or replace function public.shop_accept_order_with_eta(
  p_order_id uuid,
  p_eta_minutes integer
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Not logged in'; end if;
  if p_eta_minutes is null or p_eta_minutes < 1 or p_eta_minutes > 240 then
    raise exception 'ETA must be between 1 and 240 minutes';
  end if;

  update public.orders o
     set status = 'accepted', delivery_eta_minutes = p_eta_minutes
   where o.id = p_order_id
     and o.status = 'pending'
     and exists (
       select 1 from public.shops s
        where s.id = o.shop_id and s.owner_id = auth.uid()
     );
  if not found then raise exception 'Order cannot be accepted by this shop'; end if;
end;
$$;

-- Preserve the existing status RPC contract, but require the ETA RPC for acceptance.
create or replace function public.shop_set_order_status(p_order_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Not logged in'; end if;
  if p_status not in ('cancelled', 'completed') then
    raise exception 'Use shop_accept_order_with_eta to accept an order';
  end if;

  update public.orders o
     set status = p_status
   where o.id = p_order_id
     and exists (
       select 1 from public.shops s
        where s.id = o.shop_id and s.owner_id = auth.uid()
     )
     and ((o.status = 'pending' and p_status = 'cancelled')
       or (o.status = 'accepted' and p_status in ('cancelled', 'completed')));
  if not found then raise exception 'Status change not allowed'; end if;
end;
$$;

revoke all on function public.shop_accept_order_with_eta(uuid, integer) from public, anon;
revoke all on function public.shop_set_order_status(uuid, text) from public, anon;
grant execute on function public.shop_accept_order_with_eta(uuid, integer) to authenticated;
grant execute on function public.shop_set_order_status(uuid, text) to authenticated;

commit;
