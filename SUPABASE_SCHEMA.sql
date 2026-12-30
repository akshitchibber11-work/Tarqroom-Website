-- TARQROOM Supabase Schema
-- Paste into Supabase SQL Editor when you connect your project.

-- 1. Public Storage bucket for poster & Polaroid design files
insert into storage.buckets (id, name, public)
values ('product-designs', 'product-designs', true)
on conflict (id) do nothing;

create policy "Public read product designs"
on storage.objects for select
using (bucket_id = 'product-designs');

-- 2. Products table (loaded directly by the storefront)
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  code text not null,
  title text not null,
  subtitle text not null default '',
  description text not null default '',
  category text not null check (category in ('polaroid-issues', 'letter-gifting', 'blind-drops', 'posters')),
  art text not null default 'after-hours',
  accent_hex text not null default '#D92B2B',
  image_path text, -- path inside `product-designs` bucket, e.g. 'posters/darkroom-01.jpg'
  image_url text,  -- optional direct external/public URL override
  badge text,
  edition_label text not null default 'EDITION 01',
  stock integer not null default 25,
  featured boolean not null default false,
  variants jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.products enable row level security;

create policy "Public read products"
on public.products for select
using (true);

-- 3. Orders table (Dehradun local drop zones)
create table if not exists public.orders (
  id text primary key,
  customer_name text not null,
  customer_email text not null,
  phone text not null,
  delivery_zone text not null, -- UPES, Bidholi | Kandoli Campus | Pondha Route | Premnagar
  landmark text not null,
  items_summary text not null,
  item_count integer not null default 1,
  total integer not null,
  status text not null default 'CONFIRMED',
  payment_id text,
  tracking_code text,
  created_at timestamptz not null default now()
);

alter table public.orders enable row level security;
