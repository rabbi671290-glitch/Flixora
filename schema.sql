-- Flixora database setup
-- Run this entire script in Supabase Dashboard > SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.movies (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  type text not null default 'movie' check (type in ('movie','series')),
  release_year integer,
  rating numeric(3,1) check (rating is null or (rating >= 0 and rating <= 10)),
  language text,
  genres text[] not null default '{}',
  poster_url text,
  backdrop_url text,
  trailer_url text,
  source_url text,
  synopsis text,
  featured boolean not null default false,
  trending boolean not null default false,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists movies_published_created_idx on public.movies (published, created_at desc);
create index if not exists movies_genres_idx on public.movies using gin (genres);

-- Dedicated allowlist: only user IDs added here can manage the catalogue.
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;

-- Admins can read their own allowlist row; there is intentionally no public insert policy.
drop policy if exists "Admins can read own admin row" on public.admin_users;
create policy "Admins can read own admin row"
on public.admin_users for select to authenticated
using (user_id = auth.uid());

create or replace function public.is_flixora_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users
    where user_id = (select auth.uid())
  );
$$;

alter table public.movies enable row level security;

drop policy if exists "Anyone can read published titles" on public.movies;
create policy "Anyone can read published titles"
on public.movies for select
using (published = true or public.is_flixora_admin());

drop policy if exists "Authenticated admins can insert titles" on public.movies;
create policy "Authenticated admins can insert titles"
on public.movies for insert to authenticated
with check (public.is_flixora_admin());

drop policy if exists "Authenticated admins can update titles" on public.movies;
create policy "Authenticated admins can update titles"
on public.movies for update to authenticated
using (public.is_flixora_admin()) with check (public.is_flixora_admin());

drop policy if exists "Authenticated admins can delete titles" on public.movies;
create policy "Authenticated admins can delete titles"
on public.movies for delete to authenticated
using (public.is_flixora_admin());

-- Create a Storage bucket for posters and backdrops.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('movie-art', 'movie-art', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "Public can view movie art" on storage.objects;
create policy "Public can view movie art"
on storage.objects for select
using (bucket_id = 'movie-art');

drop policy if exists "Authenticated users can upload movie art" on storage.objects;
create policy "Flixora admins can upload movie art"
on storage.objects for insert to authenticated
with check (bucket_id = 'movie-art' and public.is_flixora_admin());

drop policy if exists "Authenticated users can update movie art" on storage.objects;
create policy "Flixora admins can update movie art"
on storage.objects for update to authenticated
using (bucket_id = 'movie-art' and public.is_flixora_admin())
with check (bucket_id = 'movie-art' and public.is_flixora_admin());

drop policy if exists "Authenticated users can delete movie art" on storage.objects;
create policy "Flixora admins can delete movie art"
on storage.objects for delete to authenticated
using (bucket_id = 'movie-art' and public.is_flixora_admin());

-- After creating your admin account in Supabase Auth, copy its User UID and run:
-- insert into public.admin_users (user_id) values ('PASTE-AUTH-USER-UUID-HERE');
-- Only allowlisted user IDs can create, edit, delete titles or upload artwork.

-- Explicit table/schema/function privileges used by the browser client.
grant usage on schema public to anon, authenticated;
grant select on table public.movies to anon;
grant select, insert, update, delete on table public.movies to authenticated;
grant select on table public.admin_users to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.is_flixora_admin() to authenticated;
