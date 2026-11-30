-- STREET MOB billing database schema
-- Run this in Supabase Dashboard > SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  price numeric(12,2) not null check (price > 0),
  sizes text[] not null default '{}',
  colors text[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  bill_no text not null unique,
  customer text,
  payment_method text not null check (payment_method in ('Cash','UPI')),
  discount numeric(12,2) not null default 0,
  total numeric(12,2) not null check (total >= 0),
  received_amount numeric(12,2) not null default 0 check (received_amount >= 0),
  change_due numeric(12,2) not null default 0 check (change_due >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  category text not null,
  size text,
  color text,
  unit_price numeric(12,2) not null,
  quantity integer not null check (quantity > 0),
  line_total numeric(12,2) not null
);

-- Owner-only access: create your owner account in Supabase Auth, then add its UUID below.
-- Replace 46646b6f-627f-4687-a969-1c55effe289d with the Auth user's actual UUID before running these policies.
alter table public.products enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;

create policy "Owner manages products" on public.products for all to authenticated
using (auth.uid() = '46646b6f-627f-4687-a969-1c55effe289d'::uuid)
with check (auth.uid() = '46646b6f-627f-4687-a969-1c55effe289d'::uuid);

create policy "Owner manages sales" on public.sales for all to authenticated
using (auth.uid() = '46646b6f-627f-4687-a969-1c55effe289d'::uuid)
with check (auth.uid() = '46646b6f-627f-4687-a969-1c55effe289d'::uuid);

create policy "Owner manages sale items" on public.sale_items for all to authenticated
using (auth.uid() = '46646b6f-627f-4687-a969-1c55effe289d'::uuid)
with check (auth.uid() = '46646b6f-627f-4687-a969-1c55effe289d'::uuid);

-- If you already created the sales table before adding cash-change support, run this migration:
-- alter table public.sales add column if not exists received_amount numeric(12,2) not null default 0;
-- alter table public.sales add column if not exists change_due numeric(12,2) not null default 0;
