-- Ayam Gunting Mahabbah: shared admin data
-- Run once in Supabase SQL Editor. Uses RLS; public visitors can read active content only.

create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  description text not null default '',
  price numeric(10,2) not null default 0 check (price >= 0),
  image_url text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.promotions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  description text not null default '',
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
alter table public.menu_items enable row level security;
alter table public.promotions enable row level security;

create policy "Admins can read their own admin record"
on public.admin_users for select to authenticated
using (user_id = auth.uid());

create policy "Public can read active menu items"
on public.menu_items for select to anon, authenticated
using (is_active = true);

create policy "Admins can manage menu items"
on public.menu_items for all to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

create policy "Public can read active promotions"
on public.promotions for select to anon, authenticated
using (is_active = true);

create policy "Admins can manage promotions"
on public.promotions for all to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-assets', 'site-assets', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "Public can view site assets"
on storage.objects for select to anon, authenticated
using (bucket_id = 'site-assets');

create policy "Admins can upload site assets"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'site-assets'
  and (storage.foldername(name))[1] = auth.uid()::text
  and exists (select 1 from public.admin_users a where a.user_id = auth.uid())
);

create policy "Admins can update their site assets"
on storage.objects for update to authenticated
using (
  bucket_id = 'site-assets'
  and (storage.foldername(name))[1] = auth.uid()::text
  and exists (select 1 from public.admin_users a where a.user_id = auth.uid())
)
with check (
  bucket_id = 'site-assets'
  and (storage.foldername(name))[1] = auth.uid()::text
  and exists (select 1 from public.admin_users a where a.user_id = auth.uid())
);

create policy "Admins can delete their site assets"
on storage.objects for delete to authenticated
using (
  bucket_id = 'site-assets'
  and (storage.foldername(name))[1] = auth.uid()::text
  and exists (select 1 from public.admin_users a where a.user_id = auth.uid())
);
