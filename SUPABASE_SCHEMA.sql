-- =============================================================================
-- TARQROOM — COMPLETE SUPABASE BACKEND MIGRATION
-- Local campus launch (Polaroids, Posters & Blind Drops — IG DM manual pay)
--
-- HOW TO RUN:
--   1. Replace 'YOUR_ADMIN_EMAIL@gmail.com' below inside `is_tarqroom_admin()`.
--   2. Paste this entire script into Supabase → SQL Editor → Run.
--   3. Enable Google Auth in Authentication → Providers → Google.
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. ADMIN HELPER (single source of truth for admin emails)
-- -----------------------------------------------------------------------------
create or replace function public.is_tarqroom_admin()
returns boolean
language sql
stable
set search_path = public
as $$
  select lower(coalesce((select auth.jwt()) ->> 'email', '')) in (
    'akshitchibber11@gmail.com',
    'tarqroom@gmail.com'
  );
$$;

-- -----------------------------------------------------------------------------
-- 2. TABLES
-- -----------------------------------------------------------------------------

-- 2a. Profiles (linked 1:1 to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  username text not null,
  level integer not null default 0 check (level >= 0),
  current_xp integer not null default 0 check (current_xp >= 0),
  rank text not null default 'INITIATE',
  created_at timestamptz not null default now()
);

-- 2b. Products catalog (public read for active items, admin-only write)
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  category text not null check (category in ('polaroid', 'poster', 'blind_drop')),
  image_url text not null,
  description text not null default '',
  price integer not null check (price > 0), -- INR, whole rupees
  offer_tag text,
  stock_qty integer check (stock_qty is null or stock_qty >= 0),
  xp_reward integer not null default 10 check (xp_reward >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2c. Orders (zero client trust — populated only via SECURITY DEFINER RPC)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text unique not null, -- e.g. '#TRQ-482'
  user_id uuid references public.profiles(id) on delete set null, -- nullable for guest checkout
  customer_name text not null,
  customer_email text not null,
  ig_handle text not null default '',
  address text not null,
  note text not null default '',
  subtotal integer not null check (subtotal >= 0),
  total_amount integer not null check (total_amount >= 0),
  payment_status text not null default 'pending_verification'
    check (payment_status in ('pending_verification', 'paid', 'cancelled')),
  fulfillment_status text not null default 'queued'
    check (fulfillment_status in ('queued', 'printed', 'handed_over')),
  created_at timestamptz not null default now()
);

-- 2d. Order Items (immutable snapshots of title, price, image at purchase time)
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  title_snapshot text not null,
  variant text not null default 'standard',
  image_url_snapshot text not null,
  quantity integer not null check (quantity >= 1),
  unit_price_snapshot integer not null check (unit_price_snapshot >= 0)
);

-- 2e. Admit Card Claim Codes (single-use QR codes slipped inside parcels)
create table if not exists public.claim_codes (
  code text primary key,
  xp_reward integer not null default 50 check (xp_reward >= 0),
  perk_text text not null default 'Early access to next drop',
  is_claimed boolean not null default false,
  claimed_by uuid references public.profiles(id) on delete set null,
  claimed_at timestamptz
);

create index if not exists idx_products_category_active
  on public.products (category, is_active);
create index if not exists idx_orders_user_id
  on public.orders (user_id, created_at desc);
create index if not exists idx_order_items_order_id
  on public.order_items (order_id);
create index if not exists idx_order_items_product_id
  on public.order_items (product_id);
create index if not exists idx_claim_codes_claimed_by
  on public.claim_codes (claimed_by);

-- -----------------------------------------------------------------------------
-- 3. STORAGE BUCKET FOR PRODUCT DESIGNS
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('product-designs', 'product-designs', true)
on conflict (id) do nothing;

drop policy if exists "Public read product designs" on storage.objects;
create policy "Public read product designs"
  on storage.objects for select
  using (bucket_id = 'product-designs');

drop policy if exists "Admin insert product designs" on storage.objects;
create policy "Admin insert product designs"
  on storage.objects for insert
  with check (bucket_id = 'product-designs' and public.is_tarqroom_admin());

drop policy if exists "Admin update product designs" on storage.objects;
create policy "Admin update product designs"
  on storage.objects for update
  using (bucket_id = 'product-designs' and public.is_tarqroom_admin());

drop policy if exists "Admin delete product designs" on storage.objects;
create policy "Admin delete product designs"
  on storage.objects for delete
  using (bucket_id = 'product-designs' and public.is_tarqroom_admin());

-- -----------------------------------------------------------------------------
-- 4. TRIGGERS: AUTO-PROFILE ON GOOGLE SIGN-IN + PROTECT XP/LEVEL/RANK
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
  v_prefix text;
begin
  v_email := coalesce(new.email, '');
  v_prefix := nullif(split_part(v_email, '@', 1), '');

  insert into public.profiles (id, email, username, level, current_xp, rank)
  values (
    new.id,
    v_email,
    coalesce(v_prefix, 'initiate_' || substr(new.id::text, 1, 6)),
    0,
    0,
    'INITIATE'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Guard trigger: blocks non-admin clients from tampering with XP, level, rank, email, or id
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Allow server-side / service-role / admin updates
  if current_user = 'postgres' or public.is_tarqroom_admin() then
    return new;
  end if;

  -- Silently lock immutable/progression fields for regular authenticated users
  new.id := old.id;
  new.email := old.email;
  new.level := old.level;
  new.current_xp := old.current_xp;
  new.rank := old.rank;
  new.created_at := old.created_at;

  return new;
end;
$$;

drop trigger if exists trg_protect_profile_fields on public.profiles;
create trigger trg_protect_profile_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- -----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (DEFAULT-DENY ON EVERY TABLE)
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.claim_codes enable row level security;

-- Force RLS even for table owners in normal PostgREST requests
alter table public.profiles force row level security;
alter table public.products force row level security;
alter table public.orders force row level security;
alter table public.order_items force row level security;
alter table public.claim_codes force row level security;

-- profiles policies
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id or public.is_tarqroom_admin());

drop policy if exists "profiles_update_own_username" on public.profiles;
create policy "profiles_update_own_username"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id or public.is_tarqroom_admin())
  with check ((select auth.uid()) = id or public.is_tarqroom_admin());

-- products policies
drop policy if exists "products_public_select_active" on public.products;
create policy "products_public_select_active"
  on public.products for select
  to anon, authenticated
  using (is_active = true or public.is_tarqroom_admin());

drop policy if exists "products_admin_insert" on public.products;
create policy "products_admin_insert"
  on public.products for insert
  to authenticated
  with check (public.is_tarqroom_admin());

drop policy if exists "products_admin_update" on public.products;
create policy "products_admin_update"
  on public.products for update
  to authenticated
  using (public.is_tarqroom_admin())
  with check (public.is_tarqroom_admin());

drop policy if exists "products_admin_delete" on public.products;
create policy "products_admin_delete"
  on public.products for delete
  to authenticated
  using (public.is_tarqroom_admin());

-- orders policies (no public SELECT/INSERT/UPDATE; inserts go via RPC)
drop policy if exists "orders_select_own_or_admin" on public.orders;
create policy "orders_select_own_or_admin"
  on public.orders for select
  to authenticated
  using ((select auth.uid()) = user_id or public.is_tarqroom_admin());

drop policy if exists "orders_admin_update" on public.orders;
create policy "orders_admin_update"
  on public.orders for update
  to authenticated
  using (public.is_tarqroom_admin())
  with check (public.is_tarqroom_admin());

-- order_items policies (no public SELECT/INSERT/UPDATE; inserts go via RPC)
drop policy if exists "order_items_select_own_or_admin" on public.order_items;
create policy "order_items_select_own_or_admin"
  on public.order_items for select
  to authenticated
  using (
    public.is_tarqroom_admin()
    or exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and o.user_id = (select auth.uid())
    )
  );

-- claim_codes policies (admin only direct access; redemption goes via RPC)
drop policy if exists "claim_codes_admin_all" on public.claim_codes;
create policy "claim_codes_admin_all"
  on public.claim_codes for all
  to authenticated
  using (public.is_tarqroom_admin())
  with check (public.is_tarqroom_admin());

-- -----------------------------------------------------------------------------
-- 6. ORDER CODE GENERATOR (#TRQ-XXX)
-- -----------------------------------------------------------------------------
create or replace function public.generate_tarqroom_order_code()
returns text
language plpgsql
set search_path = public
as $$
declare
  v_code text;
  v_exists boolean;
begin
  loop
    -- 3 digits first (e.g. #TRQ-482); expands cleanly if needed
    v_code := '#TRQ-' || lpad((floor(random() * 900) + 100)::int::text, 3, '0');
    select exists(select 1 from public.orders where order_code = v_code) into v_exists;
    exit when not v_exists;
  end loop;
  return v_code;
end;
$$;

-- -----------------------------------------------------------------------------
-- 7. RPC: create_tarqroom_order (ZERO CLIENT TRUST)
--
-- Input p_items JSONB shape:
--   [{ "product_id": "<uuid>", "quantity": 2, "variant": "A4" }]
--
-- Ignores any prices, totals, shipping, or XP sent by the client.
-- Recomputes everything strictly from `public.products` inside Postgres.
-- -----------------------------------------------------------------------------
create or replace function public.create_tarqroom_order(
  p_items jsonb,
  p_customer_name text,
  p_customer_email text,
  p_address text,
  p_ig_handle text default '',
  p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_min_order_value constant integer := 249; -- Configurable MOV (INR)
  v_elem jsonb;
  v_product_id uuid;
  v_qty integer;
  v_variant text;
  v_product public.products%rowtype;
  v_subtotal integer := 0;
  v_total_amount integer := 0;
  v_order_id uuid;
  v_order_code text;
  v_user_id uuid;
  v_items_snapshot jsonb := '[]'::jsonb;
  v_order_row public.orders%rowtype;
begin
  -- Basic input validation
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Cart is empty.';
  end if;

  if length(trim(coalesce(p_customer_name, ''))) < 2 then
    raise exception 'Customer name is required.';
  end if;

  if length(trim(coalesce(p_customer_email, ''))) < 5 or position('@' in p_customer_email) = 0 then
    raise exception 'A valid email address is required.';
  end if;

  if length(trim(coalesce(p_address, ''))) < 5 then
    raise exception 'Hostel / Campus address is required.';
  end if;

  -- Link to authenticated user if signed in (null for guest checkout)
  v_user_id := auth.uid();

  -- Pass 1: validate every item & compute authoritative subtotal from DB
  for v_elem in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := (v_elem ->> 'product_id')::uuid;

    -- Enforce strict integer quantity >= 1
    if (v_elem ->> 'quantity') is null or (v_elem ->> 'quantity') !~ '^\d+$' then
      raise exception 'Invalid quantity for product %.', v_product_id;
    end if;
    v_qty := (v_elem ->> 'quantity')::integer;
    if v_qty < 1 or v_qty > 100 then
      raise exception 'Quantity must be an integer between 1 and 100.';
    end if;

    v_variant := coalesce(nullif(trim(v_elem ->> 'variant'), ''), 'standard');

    select * into v_product
    from public.products
    where id = v_product_id and is_active = true
    for update; -- locks row for safe stock check

    if not found then
      raise exception 'Product % is unavailable.', v_product_id;
    end if;

    if v_product.stock_qty is not null and v_product.stock_qty < v_qty then
      raise exception 'Insufficient stock for %.', v_product.title;
    end if;

    v_subtotal := v_subtotal + (v_product.price * v_qty);
  end loop;

  -- Enforce minimum order value
  if v_subtotal < v_min_order_value then
    raise exception 'Minimum order value is ₹% (current subtotal: ₹%).', v_min_order_value, v_subtotal;
  end if;

  -- Manual IG DM campus launch: total equals server-calculated subtotal
  v_total_amount := v_subtotal;
  v_order_code := public.generate_tarqroom_order_code();

  -- Insert order header
  insert into public.orders (
    order_code,
    user_id,
    customer_name,
    customer_email,
    ig_handle,
    address,
    note,
    subtotal,
    total_amount,
    payment_status,
    fulfillment_status
  )
  values (
    v_order_code,
    v_user_id,
    trim(p_customer_name),
    lower(trim(p_customer_email)),
    trim(coalesce(p_ig_handle, '')),
    trim(p_address),
    trim(coalesce(p_note, '')),
    v_subtotal,
    v_total_amount,
    'pending_verification',
    'queued'
  )
  returning * into v_order_row;

  v_order_id := v_order_row.id;

  -- Pass 2: insert immutable order_items snapshots & decrement tracked stock
  for v_elem in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := (v_elem ->> 'product_id')::uuid;
    v_qty := (v_elem ->> 'quantity')::integer;
    v_variant := coalesce(nullif(trim(v_elem ->> 'variant'), ''), 'standard');

    select * into v_product
    from public.products
    where id = v_product_id;

    insert into public.order_items (
      order_id,
      product_id,
      title_snapshot,
      variant,
      image_url_snapshot,
      quantity,
      unit_price_snapshot
    )
    values (
      v_order_id,
      v_product.id,
      v_product.title,
      v_variant,
      v_product.image_url,
      v_qty,
      v_product.price
    );

    if v_product.stock_qty is not null then
      update public.products
      set stock_qty = stock_qty - v_qty
      where id = v_product.id;
    end if;

    v_items_snapshot := v_items_snapshot || jsonb_build_object(
      'product_id', v_product.id,
      'title', v_product.title,
      'variant', v_variant,
      'image_url', v_product.image_url,
      'quantity', v_qty,
      'unit_price', v_product.price,
      'line_total', v_product.price * v_qty
    );
  end loop;

  return jsonb_build_object(
    'id', v_order_row.id,
    'order_code', v_order_row.order_code,
    'customer_name', v_order_row.customer_name,
    'customer_email', v_order_row.customer_email,
    'ig_handle', v_order_row.ig_handle,
    'address', v_order_row.address,
    'note', v_order_row.note,
    'subtotal', v_order_row.subtotal,
    'total_amount', v_order_row.total_amount,
    'payment_status', v_order_row.payment_status,
    'fulfillment_status', v_order_row.fulfillment_status,
    'created_at', v_order_row.created_at,
    'items', v_items_snapshot
  );
end;
$$;

-- Allow both guests (anon) and logged-in users (authenticated) to place orders via RPC
revoke all on function public.create_tarqroom_order(jsonb, text, text, text, text, text) from public;
grant execute on function public.create_tarqroom_order(jsonb, text, text, text, text, text) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- 8. BONUS RPC: redeem_claim_code (SINGLE-USE ADMIT CARD QR CODES)
-- -----------------------------------------------------------------------------
create or replace function public.redeem_claim_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_row public.claim_codes%rowtype;
  v_new_xp integer;
  v_new_level integer;
  v_new_rank text;
begin
  if v_user_id is null then
    raise exception 'Sign in with Google to claim your Admit Card XP.';
  end if;

  select * into v_row
  from public.claim_codes
  where upper(code) = upper(trim(p_code))
  for update;

  if not found then
    raise exception 'Invalid claim code.';
  end if;

  if v_row.is_claimed then
    raise exception 'This code has already been claimed.';
  end if;

  update public.claim_codes
  set is_claimed = true,
      claimed_by = v_user_id,
      claimed_at = now()
  where code = v_row.code;

  update public.profiles
  set current_xp = current_xp + v_row.xp_reward
  where id = v_user_id
  returning current_xp into v_new_xp;

  v_new_level := floor(v_new_xp / 100);
  v_new_rank := case
    when v_new_xp >= 500 then 'ARCHIVIST'
    when v_new_xp >= 250 then 'COLLECTOR'
    when v_new_xp >= 100 then 'KEEPER'
    else 'INITIATE'
  end;

  update public.profiles
  set level = v_new_level,
      rank = v_new_rank
  where id = v_user_id;

  return jsonb_build_object(
    'code', v_row.code,
    'xp_awarded', v_row.xp_reward,
    'perk_text', v_row.perk_text,
    'current_xp', v_new_xp,
    'level', v_new_level,
    'rank', v_new_rank
  );
end;
$$;

revoke all on function public.redeem_claim_code(text) from public, anon;
grant execute on function public.redeem_claim_code(text) to authenticated;

-- Lock internal trigger & helper functions from direct Data API execution
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.protect_profile_fields() from public, anon, authenticated;
revoke execute on function public.generate_tarqroom_order_code() from public, anon, authenticated;
