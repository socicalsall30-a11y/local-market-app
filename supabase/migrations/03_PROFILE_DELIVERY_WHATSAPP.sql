-- Local Market: owner profile, delivery rules and WhatsApp support.
-- Safe to re-run. Apply this file manually in Supabase SQL Editor after the
-- existing base schema and 20261203_security_hardening.sql are installed.
-- This migration is intentionally not executed by the repository workflow.

begin;

-- -----------------------------------------------------------------------------
-- 1. Shop profile and delivery columns
-- -----------------------------------------------------------------------------
alter table public.shops
  add column if not exists owner_code text,
  add column if not exists shop_bio text,
  add column if not exists opening_date date,
  add column if not exists profile_photo_updated_at timestamptz,
  add column if not exists whatsapp_number text,
  add column if not exists delivery_mode text,
  add column if not exists free_delivery_min_order numeric(10,2),
  add column if not exists free_delivery_radius_km numeric(7,2),
  add column if not exists outside_radius_fee numeric(10,2),
  add column if not exists per_distance_fee numeric(10,2),
  add column if not exists per_distance_meters integer,
  add column if not exists per_distance_enabled boolean;

-- -----------------------------------------------------------------------------
-- 2. Unique eight-character owner IDs with lowercase, uppercase, digit, symbol
-- -----------------------------------------------------------------------------
create or replace function public.generate_owner_code()
returns text
language plpgsql
volatile
set search_path = public
as $$
declare
  v_lower text := 'abcdefghijklmnopqrstuvwxyz';
  v_upper text := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  v_digits text := '0123456789';
  v_special text := '!@#$%&?*';
  v_all text := 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%&?*';
  v_chars text[];
  v_candidate text;
  v_i integer;
  v_attempt integer;
begin
  for v_attempt in 1..100 loop
    v_chars := array[
      substr(v_lower, floor(random() * length(v_lower))::integer + 1, 1),
      substr(v_upper, floor(random() * length(v_upper))::integer + 1, 1),
      substr(v_digits, floor(random() * length(v_digits))::integer + 1, 1),
      substr(v_special, floor(random() * length(v_special))::integer + 1, 1)
    ];
    for v_i in 1..4 loop
      v_chars := array_append(v_chars, substr(v_all, floor(random() * length(v_all))::integer + 1, 1));
    end loop;
    select string_agg(ch, '') into v_candidate
      from (select unnest(v_chars) as ch order by random()) shuffled;
    if not exists (select 1 from public.shops s where s.owner_code = v_candidate) then
      return v_candidate;
    end if;
  end loop;
  raise exception 'Could not generate a unique owner code';
end;
$$;

update public.shops
   set owner_code = public.generate_owner_code()
 where owner_code is null or btrim(owner_code) = '';

alter table public.shops alter column owner_code set not null;
create unique index if not exists shops_owner_code_uidx on public.shops (owner_code);

-- -----------------------------------------------------------------------------
-- 3. Backfill new delivery rules from the existing columns, then set defaults
-- -----------------------------------------------------------------------------
update public.shops
   set delivery_mode = case when free_delivery_min is not null then 'free_conditional' else 'paid_distance' end
 where delivery_mode is null;
update public.shops set free_delivery_min_order = free_delivery_min
 where free_delivery_min_order is null and free_delivery_min is not null;
update public.shops set free_delivery_radius_km = 2
 where free_delivery_radius_km is null;
update public.shops set outside_radius_fee = coalesce(delivery_fee, 0)
 where outside_radius_fee is null;
update public.shops set per_distance_fee = 10
 where per_distance_fee is null;
update public.shops set per_distance_meters = 200
 where per_distance_meters is null or per_distance_meters <= 0;
update public.shops set per_distance_enabled = false
 where per_distance_enabled is null;

-- Existing photo timestamps are unknown. Backdate existing photos so the first
-- post-migration change is permitted; the trigger starts the 72-hour cooldown.
update public.shops
   set profile_photo_updated_at = now() - interval '72 hours'
 where owner_photo_url is not null and profile_photo_updated_at is null;

alter table public.shops
  alter column delivery_mode set default 'paid_distance',
  alter column delivery_mode set not null,
  alter column free_delivery_radius_km set default 2,
  alter column free_delivery_radius_km set not null,
  alter column outside_radius_fee set default 0,
  alter column outside_radius_fee set not null,
  alter column per_distance_fee set default 10,
  alter column per_distance_fee set not null,
  alter column per_distance_meters set default 200,
  alter column per_distance_meters set not null,
  alter column per_distance_enabled set default false,
  alter column per_distance_enabled set not null;

-- Idempotently install validation constraints.
do $$
begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.shops'::regclass and conname = 'shops_owner_code_format_check') then
    alter table public.shops add constraint shops_owner_code_format_check
      check (owner_code ~ '^[A-Za-z0-9!@#$%&?*]{8}$'
        and owner_code ~ '[a-z]' and owner_code ~ '[A-Z]' and owner_code ~ '[0-9]' and owner_code ~ '[!@#$%&?*]');
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.shops'::regclass and conname = 'shops_delivery_mode_check') then
    alter table public.shops add constraint shops_delivery_mode_check
      check (delivery_mode in ('pickup_only', 'free_conditional', 'paid_distance'));
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.shops'::regclass and conname = 'shops_delivery_values_nonnegative_check') then
    alter table public.shops add constraint shops_delivery_values_nonnegative_check
      check ((free_delivery_min_order is null or free_delivery_min_order >= 0)
        and free_delivery_radius_km >= 0
        and outside_radius_fee >= 0
        and per_distance_fee >= 0
        and per_distance_meters > 0);
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- 4. Preserve verification/owner protection and enforce a 72-hour photo cooldown
-- -----------------------------------------------------------------------------
create or replace function public.protect_shop_verified()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if tg_op = 'INSERT' then
    if new.owner_code is null or btrim(new.owner_code) = '' then
      new.owner_code := public.generate_owner_code();
    end if;
    if new.owner_photo_url is not null and new.profile_photo_updated_at is null then
      new.profile_photo_updated_at := now();
    end if;
    if v_uid is not null then
      if new.owner_id is distinct from v_uid and not public.is_admin() then
        raise exception 'A shop can only be registered for the signed-in owner';
      end if;
      if new.verified is distinct from false and not public.is_admin() then
        raise exception 'Only an admin can verify a shop';
      end if;
    end if;
    return new;
  end if;

  if v_uid is not null and new.verified is distinct from old.verified and not public.is_admin() then
    raise exception 'Only an admin can change verification';
  end if;
  if v_uid is not null and new.owner_id is distinct from old.owner_id and not public.is_admin() then
    raise exception 'Shop owner cannot be changed';
  end if;
  if v_uid is not null and new.owner_code is distinct from old.owner_code and not public.is_admin() then
    raise exception 'Owner ID cannot be changed';
  end if;

  if new.owner_photo_url is distinct from old.owner_photo_url then
    if old.profile_photo_updated_at is not null
       and now() < old.profile_photo_updated_at + interval '72 hours' then
      raise exception 'Owner photo can only be changed once every 72 hours; available after %',
        old.profile_photo_updated_at + interval '72 hours';
    end if;
    new.profile_photo_updated_at := now();
  else
    -- Do not allow a client to edit or clear the authoritative cooldown clock.
    new.profile_photo_updated_at := old.profile_photo_updated_at;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_shop_verified on public.shops;
create trigger trg_protect_shop_verified
  before insert or update on public.shops
  for each row execute function public.protect_shop_verified();

-- -----------------------------------------------------------------------------
-- 5. Preserve the existing secure order RPC contract and calculate delivery fee
--    from saved profiles.lat/lng; never trust client-supplied coordinates/prices.
-- -----------------------------------------------------------------------------
create or replace function public.create_order_secure(
  p_shop_id uuid,
  p_items jsonb,
  p_delivery_type text,
  p_address text,
  p_payment text
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_shop public.shops%rowtype;
  v_lines jsonb;
  v_count integer;
  v_matched integer;
  v_bad boolean;
  v_subtotal numeric(10,2);
  v_fee numeric(10,2) := 0;
  v_customer_lat double precision;
  v_customer_lng double precision;
  v_distance_km double precision;
  v_haversine double precision;
  v_id uuid;
begin
  if v_uid is null then raise exception 'Not logged in'; end if;
  if p_delivery_type not in ('delivery', 'pickup') then raise exception 'Bad delivery type'; end if;
  if p_payment not in ('COD', 'UPI_ON_DELIVERY') then raise exception 'Bad payment method'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 100 then
    raise exception 'Bad items';
  end if;

  select * into v_shop from public.shops where id = p_shop_id and verified = true;
  if not found then raise exception 'Shop not found'; end if;
  if v_shop.owner_id = v_uid then raise exception 'Cannot order from your own shop'; end if;
  if not v_shop.is_open then raise exception 'Shop is closed'; end if;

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
    if v_shop.delivery_mode = 'pickup_only' then raise exception 'Delivery is disabled; pickup only'; end if;
    if p_address is null or length(trim(p_address)) < 5 then raise exception 'Address required'; end if;

    select p.lat, p.lng into v_customer_lat, v_customer_lng
      from public.profiles p where p.id = v_uid;
    if v_customer_lat between -90 and 90 and v_customer_lng between -180 and 180
       and v_shop.lat between -90 and 90 and v_shop.lng between -180 and 180 then
      v_haversine := power(sin(radians(v_shop.lat - v_customer_lat) / 2), 2)
        + cos(radians(v_customer_lat)) * cos(radians(v_shop.lat))
        * power(sin(radians(v_shop.lng - v_customer_lng) / 2), 2);
      v_distance_km := 6371 * 2 * asin(sqrt(least(1.0, greatest(0.0, v_haversine))));
    end if;

    if v_shop.delivery_mode = 'free_conditional' then
      if v_shop.free_delivery_min_order is not null
         and v_subtotal >= v_shop.free_delivery_min_order
         and v_distance_km is not null
         and v_distance_km <= v_shop.free_delivery_radius_km then
        v_fee := 0;
      else
        v_fee := coalesce(v_shop.outside_radius_fee, v_shop.delivery_fee, 0);
      end if;
    elsif v_shop.delivery_mode = 'paid_distance' then
      v_fee := coalesce(v_shop.outside_radius_fee, v_shop.delivery_fee, 0);
      if v_shop.per_distance_enabled and v_distance_km is not null then
        v_fee := v_fee + ceil((v_distance_km * 1000) / v_shop.per_distance_meters) * v_shop.per_distance_fee;
      end if;
    else
      raise exception 'Unsupported delivery mode';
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

revoke all on function public.generate_owner_code() from public, anon, authenticated;
revoke all on function public.create_order_secure(uuid, jsonb, text, text, text) from public, anon;
grant execute on function public.create_order_secure(uuid, jsonb, text, text, text) to authenticated;

-- -----------------------------------------------------------------------------
-- 6. Extend API privileges for newly added shop columns; existing RLS remains active
-- -----------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select on table public.shops to anon, authenticated;
grant insert, update on table public.shops to authenticated;
grant select (
  owner_code, shop_bio, opening_date, profile_photo_updated_at, whatsapp_number,
  delivery_mode, free_delivery_min_order, free_delivery_radius_km,
  outside_radius_fee, per_distance_fee, per_distance_meters, per_distance_enabled
) on public.shops to anon, authenticated;
grant update (
  owner_name, name, phone, email, opening_year, gst_no, owner_photo_url, shop_photo_url,
  shop_bio, opening_date, whatsapp_number, delivery_mode, free_delivery_min_order,
  free_delivery_radius_km, outside_radius_fee, per_distance_fee, per_distance_meters,
  per_distance_enabled
) on public.shops to authenticated;

commit;
