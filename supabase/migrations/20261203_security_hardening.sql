-- Security hardening (audit Priority 0). Safe to run more than once.
-- Run in Supabase SQL Editor AFTER schema.sql has been applied.
--
-- IMPORTANT BEHAVIOUR CHANGE: customers will only see shops with verified = true.
-- New shops stay hidden from customers until an admin verifies them in /admin.

-- ---------------------------------------------------------------
-- 1. Shops: only verified shops are public (owner and admin still see theirs)
-- ---------------------------------------------------------------
drop policy if exists "shops public read" on public.shops;
drop policy if exists "shops verified public read" on public.shops;
create policy "shops verified public read" on public.shops for select
  using (verified = true or owner_id = auth.uid() or public.is_admin());

-- Owners may edit their shop but never flip "verified" themselves.
-- A trigger replaces the old self-referencing WITH CHECK (no policy recursion).
drop policy if exists "shops update own" on public.shops;
create policy "shops update own" on public.shops for update
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

create or replace function public.protect_shop_verified()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and new.verified is distinct from old.verified and not public.is_admin() then
    raise exception 'Only an admin can change verification';
  end if;
  if auth.uid() is not null and new.owner_id is distinct from old.owner_id and not public.is_admin() then
    raise exception 'Shop owner cannot be changed';
  end if;
  return new;
end;
$$;
drop trigger if exists trg_protect_shop_verified on public.shops;
create trigger trg_protect_shop_verified before update on public.shops
  for each row execute function public.protect_shop_verified();

-- ---------------------------------------------------------------
-- 2. Orders: no direct client writes. Only the RPCs below can change them.
-- ---------------------------------------------------------------
drop policy if exists "orders customer insert" on public.orders;
drop policy if exists "orders customer cancel" on public.orders;
drop policy if exists "orders shop update" on public.orders;
revoke insert, update, delete on public.orders from anon, authenticated;

-- Create an order. Prices, stock and delivery fee come from the database, never from the browser.
create or replace function public.create_order_secure(
  p_shop_id uuid,
  p_items jsonb,
  p_delivery_type text,
  p_address text,
  p_payment text
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_shop public.shops%rowtype;
  v_lines jsonb;
  v_count int;
  v_matched int;
  v_bad boolean;
  v_subtotal numeric(10,2);
  v_fee numeric(10,2) := 0;
  v_id uuid;
begin
  if v_uid is null then raise exception 'Not logged in'; end if;
  if p_delivery_type not in ('delivery','pickup') then raise exception 'Bad delivery type'; end if;
  if p_payment not in ('COD','UPI_ON_DELIVERY') then raise exception 'Bad payment method'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 100 then
    raise exception 'Bad items';
  end if;

  select * into v_shop from public.shops where id = p_shop_id and verified = true;
  if not found then raise exception 'Shop not found'; end if;
  if v_shop.owner_id = v_uid then raise exception 'Cannot order from your own shop'; end if;
  if not v_shop.is_open then raise exception 'Shop is closed'; end if;

  -- Merge duplicate lines, then price everything from shop_items (in-stock rows only).
  with req as (
    select e->>'item_id' as item_id,
           sum((e->>'qty')::numeric) as qty,
           max(left(coalesce(e->>'name', ''), 120)) as name
    from jsonb_array_elements(p_items) e
    group by e->>'item_id'
  )
  select count(*),
         count(i.item_id),
         coalesce(bool_or(r.item_id is null or r.qty is null or r.qty <= 0 or r.qty > 100), true),
         jsonb_agg(jsonb_build_object(
           'item_id', i.item_id,
           'name', coalesce(nullif(r.name, ''), trim(coalesce(i.custom_name_hi, '') || ' ' || coalesce(i.custom_name_en, ''))),
           'price', i.price, 'unit', i.unit, 'qty', r.qty)),
         sum(i.price * r.qty)
  into v_count, v_matched, v_bad, v_lines, v_subtotal
  from req r
  left join public.shop_items i
    on i.shop_id = p_shop_id and i.item_id = r.item_id and i.in_stock;

  if v_bad then raise exception 'Bad quantity'; end if;
  if v_matched <> v_count then raise exception 'Item out of stock'; end if;

  if p_delivery_type = 'pickup' then
    if not v_shop.allows_pickup then raise exception 'Pickup not allowed'; end if;
  else
    if p_address is null or length(trim(p_address)) < 5 then raise exception 'Address required'; end if;
    if v_shop.free_delivery_min is not null and v_subtotal >= v_shop.free_delivery_min then
      v_fee := 0;
    else
      v_fee := v_shop.delivery_fee;
    end if;
  end if;

  insert into public.orders (customer_id, shop_id, items, subtotal, delivery_type, delivery_fee,
                             delivery_address, payment_method, total, status)
  values (v_uid, p_shop_id, v_lines, v_subtotal, p_delivery_type, v_fee,
          case when p_delivery_type = 'delivery' then left(trim(p_address), 300) end,
          p_payment, v_subtotal + v_fee, 'pending')
  returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.cancel_order(p_order_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.orders set status = 'cancelled'
  where id = p_order_id and customer_id = auth.uid() and status = 'pending';
  if not found then raise exception 'Order cannot be cancelled'; end if;
end;
$$;

-- Shop owner moves an order along: pending -> accepted/cancelled, accepted -> completed/cancelled
create or replace function public.shop_set_order_status(p_order_id uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_status not in ('accepted','cancelled','completed') then raise exception 'Bad status'; end if;
  update public.orders o set status = p_status
  where o.id = p_order_id
    and exists (select 1 from public.shops s where s.id = o.shop_id and s.owner_id = auth.uid())
    and ((o.status = 'pending'  and p_status in ('accepted','cancelled'))
      or (o.status = 'accepted' and p_status in ('completed','cancelled')));
  if not found then raise exception 'Status change not allowed'; end if;
end;
$$;

revoke all on function public.create_order_secure(uuid, jsonb, text, text, text) from public, anon;
revoke all on function public.cancel_order(uuid) from public, anon;
revoke all on function public.shop_set_order_status(uuid, text) from public, anon;
grant execute on function public.create_order_secure(uuid, jsonb, text, text, text) to authenticated;
grant execute on function public.cancel_order(uuid) to authenticated;
grant execute on function public.shop_set_order_status(uuid, text) to authenticated;

-- ---------------------------------------------------------------
-- 3. Referrals: owners can read/create their code, but cannot edit counters
-- ---------------------------------------------------------------
drop policy if exists "ref own" on public.referrals;
drop policy if exists "ref owner read" on public.referrals;
drop policy if exists "ref owner insert" on public.referrals;
drop policy if exists "ref admin all" on public.referrals;
create policy "ref owner read" on public.referrals for select using (auth.uid() = owner_id or public.is_admin());
create policy "ref owner insert" on public.referrals for insert with check (auth.uid() = owner_id and uses = 0);
create policy "ref admin all" on public.referrals for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------
-- 4. Indexes
-- ---------------------------------------------------------------
create index if not exists shops_verified_open_idx on public.shops (verified, is_open);
create index if not exists shops_owner_id_idx on public.shops (owner_id);
create index if not exists shop_items_shop_stock_idx on public.shop_items (shop_id, in_stock);
create index if not exists orders_customer_created_idx on public.orders (customer_id, created_at desc);
create index if not exists orders_shop_created_idx on public.orders (shop_id, created_at desc);
create index if not exists orders_status_idx on public.orders (status);
create index if not exists ratings_shop_id_idx on public.ratings (shop_id);

-- ---------------------------------------------------------------
-- 5. Admin access for socicalsall30@gmail.com
--    (a) promote now if the account/profile already exists
--    (b) auto-promote when that email registers later (AFTER INSERT so RLS check is unaffected)
--    (c) is_admin() also recognises the confirmed admin email
-- ---------------------------------------------------------------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
      or exists (select 1 from auth.users u where u.id = auth.uid()
                 and lower(u.email) = 'socicalsall30@gmail.com' and u.email_confirmed_at is not null);
$$;

create or replace function public.promote_admin_email() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if lower(coalesce(new.email, '')) = 'socicalsall30@gmail.com' then
    update public.profiles set role = 'admin' where id = new.id;
  end if;
  return null;
end $$;
drop trigger if exists trg_promote_admin_email on public.profiles;
create trigger trg_promote_admin_email after insert on public.profiles
  for each row execute function public.promote_admin_email();

update public.profiles set role = 'admin'
 where id in (select id from auth.users where lower(email) = 'socicalsall30@gmail.com');

-- ---------------------------------------------------------------
-- 6. Mark every EXISTING shop as verified (run once; new shops stay pending until admin verifies)
-- ---------------------------------------------------------------
update public.shops set verified = true;
