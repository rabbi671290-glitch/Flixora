-- Flixora Complete Supabase Schema & RLS Setup
-- Run this inside Supabase Dashboard -> SQL Editor

create extension if not exists "pgcrypto";

-- 1. Movies, Anime & Series Table
create table if not exists public.movies (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  type text not null default 'movie' check (type in ('movie', 'anime', 'series')),
  release_year integer,
  rating numeric(3,1),
  language text,
  genres text[] default '{}',
  poster_url text,
  backdrop_url text,
  trailer_url text,
  source_url text,
  stream_url text,
  download_720p text,
  download_1080p text,
  file_size text,
  synopsis text,
  characters jsonb default '[]'::jsonb,
  featured boolean not null default false,
  trending boolean not null default false,
  published boolean not null default true,
  views_count integer not null default 0,
  downloads_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Admin Allowlist Table (controls who can edit/publish)
create table if not exists public.admin_users (
  email text primary key,
  created_at timestamptz not null default now()
);

-- Insert your admin email here (replace with your Supabase Auth email):
-- insert into public.admin_users (email) values ('your-admin@example.com') on conflict do nothing;

-- 3. Automatic updated_at Trigger
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_movies_updated_at on public.movies;
create trigger trg_movies_updated_at
before update on public.movies
for each row execute function public.set_updated_at();

-- 4. Atomic View & Download Counter RPC
create or replace function public.increment_movie_stat(movie_id uuid, stat_type text)
returns void language plpgsql security definer as $$
begin
  if stat_type = 'view' then
    update public.movies set views_count = coalesce(views_count, 0) + 1 where id = movie_id;
  elsif stat_type = 'download' then
    update public.movies set downloads_count = coalesce(downloads_count, 0) + 1 where id = movie_id;
  end if;
end;
$$;

-- 5. Row Level Security (RLS)
alter table public.movies enable row level security;
alter table public.admin_users enable row level security;

-- Public visitors can read published titles
drop policy if exists "Public read published movies" on public.movies;
create policy "Public read published movies"
on public.movies for select
using (published = true or (auth.jwt() ->> 'email') in (select email from public.admin_users));

-- Allowlisted admins can insert, update, delete
drop policy if exists "Admins manage movies" on public.movies;
create policy "Admins manage movies"
on public.movies for all
using ((auth.jwt() ->> 'email') in (select email from public.admin_users))
with check ((auth.jwt() ->> 'email') in (select email from public.admin_users));

drop policy if exists "Admins read allowlist" on public.admin_users;
create policy "Admins read allowlist"
on public.admin_users for select
using ((auth.jwt() ->> 'email') = email);

-- 6. Storage Bucket for Poster Uploads
insert into storage.buckets (id, name, public)
values ('movie-art', 'movie-art', true)
on conflict (id) do nothing;

drop policy if exists "Public view movie art" on storage.objects;
create policy "Public view movie art"
on storage.objects for select
using (bucket_id = 'movie-art');

drop policy if exists "Admins upload movie art" on storage.objects;
create policy "Admins upload movie art"
on storage.objects for insert
with check (
  bucket_id = 'movie-art'
  and (auth.jwt() ->> 'email') in (select email from public.admin_users)
);
