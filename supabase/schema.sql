-- Spray Away: Supabase setup. Paste this whole file into Supabase → SQL Editor → Run.
-- Owner = the only account that can read leads or use the video studio.
-- Change the email below if you ever log in with a different address.

create or replace function public.is_owner() returns boolean
language sql stable set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'email', '') = 'sprayawaypressurewashing843@gmail.com'
$$;

-- Quote requests from the website
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 100),
  phone text check (char_length(phone) <= 40),
  email text check (char_length(email) <= 120),
  address text check (char_length(address) <= 200),
  town text check (char_length(town) <= 60),
  home text check (char_length(home) <= 30),
  service text check (char_length(service) <= 80),
  notes text check (char_length(notes) <= 2000),
  photos text[] not null default '{}' check (cardinality(photos) <= 6),
  status text not null default 'new' check (status in ('new','contacted','quoted','booked','done','lost')),
  source text default 'website'
);
alter table public.leads enable row level security;
drop policy if exists "anyone can send a quote request" on public.leads;
create policy "anyone can send a quote request" on public.leads for insert to anon, authenticated
  with check (status = 'new');
drop policy if exists "owner reads leads" on public.leads;
create policy "owner reads leads" on public.leads for select to authenticated using (public.is_owner());
drop policy if exists "owner updates leads" on public.leads;
create policy "owner updates leads" on public.leads for update to authenticated using (public.is_owner()) with check (public.is_owner());

grant insert on public.leads to anon, authenticated;
grant select, update on public.leads to authenticated;

-- AI videos made in the private studio
create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  prompt text,
  model text,
  input_path text,
  output_path text,
  status text not null default 'done'
);
alter table public.videos enable row level security;
drop policy if exists "owner manages videos" on public.videos;
create policy "owner manages videos" on public.videos for all to authenticated using (public.is_owner()) with check (public.is_owner());

grant select, insert, update, delete on public.videos to authenticated;

-- Private file buckets (8 MB photos, 60 MB videos)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('quote-photos','quote-photos', false, 8388608, array['image/jpeg','image/png','image/webp']),
       ('videos','videos', false, 62914560, array['video/mp4','video/webm','image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "anyone uploads quote photos" on storage.objects;
create policy "anyone uploads quote photos" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'quote-photos');
drop policy if exists "owner reads quote photos" on storage.objects;
create policy "owner reads quote photos" on storage.objects for select to authenticated
  using (bucket_id = 'quote-photos' and public.is_owner());
drop policy if exists "owner manages videos files" on storage.objects;
create policy "owner manages videos files" on storage.objects for all to authenticated
  using (bucket_id = 'videos' and public.is_owner()) with check (bucket_id = 'videos' and public.is_owner());
