-- Spotify model: every account is a listener profile (username); an artist
-- page is optional and attached later from /compte. Follows point at an
-- artist *slug* rather than a row id, because curated artists live in the
-- seeded local catalogue, not in this database.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,30}$'),
  created_at timestamptz not null default now()
);

create table if not exists public.follows (
  user_id uuid not null references public.profiles(id) on delete cascade,
  artist_slug text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, artist_slug)
);

create index if not exists follows_artist_slug_idx on public.follows(artist_slug);

alter table public.profiles enable row level security;
alter table public.follows enable row level security;

-- Profiles and follows are public, like on Spotify: /profil/[username]
-- shows who someone follows, and artist pages show a follower count.
drop policy if exists "public read profiles" on public.profiles;
create policy "public read profiles" on public.profiles
  for select to anon, authenticated using (true);

drop policy if exists "public read follows" on public.follows;
create policy "public read follows" on public.follows
  for select to anon, authenticated using (true);

drop policy if exists "users follow as themselves" on public.follows;
create policy "users follow as themselves" on public.follows
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "users unfollow as themselves" on public.follows;
create policy "users unfollow as themselves" on public.follows
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Artist pages are now created by the signed-in owner from /compte, so the
-- insert runs under RLS instead of the service-role key.
drop policy if exists "owners create own artist row" on public.artists;
create policy "owners create own artist row" on public.artists
  for insert to authenticated with check ((select auth.uid()) = owner_id);

-- Profile row is created with the auth user, from the username passed as
-- sign-up metadata. No session exists yet at sign-up (email confirmation),
-- so a trigger is the only way to insert without the service-role key.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username)
  values (new.id, new.raw_user_meta_data ->> 'username');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill accounts created before this migration (artist-only sign-ups):
-- derive a username from their artist slug.
insert into public.profiles (id, username)
select
  a.owner_id,
  left(regexp_replace(replace(a.slug, '-', '_'), '[^a-z0-9_]', '', 'g'), 24)
    || '_' || substr(md5(a.owner_id::text), 1, 4)
from public.artists a
where not exists (select 1 from public.profiles p where p.id = a.owner_id)
on conflict do nothing;
