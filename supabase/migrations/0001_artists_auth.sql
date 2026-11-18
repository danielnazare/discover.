-- Self-publication: one artist row per auth user, plus their releases and
-- tracks. Mirrors the `Publishable` / `Artist` / `Release` / `Track` shapes
-- in src/lib/types.ts so the Supabase adapter needs no field remapping
-- beyond snake_case <-> camelCase.
--
-- Scope (see /Users/daniel/.claude/plans/generic-twirling-music.md):
-- self-published rows are readable by anyone once `status = 'published'`,
-- but the curated gallery/homepage keep reading only from the seeded local
-- catalogue — nothing here is wired into that path.

create table if not exists public.artists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  slug text not null unique,
  source text not null default 'self-published' check (source in ('curated', 'self-published')),
  status text not null default 'published' check (status in ('draft', 'published', 'hidden')),
  name text not null,
  tagline text,
  bio text,
  location text,
  tags text[] not null default '{}',
  links jsonb not null default '[]',
  image_url text,
  banner_url text,
  surface text,
  category_slug text,
  listeners_estimate integer,
  spotlighted boolean not null default false,
  added_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.releases (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade,
  slug text not null unique,
  source text not null default 'self-published' check (source in ('curated', 'self-published')),
  status text not null default 'published' check (status in ('draft', 'published', 'hidden')),
  artist_id uuid not null references public.artists(id) on delete cascade,
  title text not null,
  kind text not null check (kind in ('single', 'ep', 'album')),
  cover_url text,
  released_at timestamptz not null default now(),
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.tracks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade,
  slug text not null unique,
  source text not null default 'self-published' check (source in ('curated', 'self-published')),
  status text not null default 'published' check (status in ('draft', 'published', 'hidden')),
  artist_id uuid not null references public.artists(id) on delete cascade,
  release_id uuid references public.releases(id) on delete set null,
  title text not null,
  duration_sec integer not null check (duration_sec > 0),
  audio_url text not null,
  license text not null check (
    license in ('cc0', 'cc-by', 'cc-by-sa', 'cc-by-nc', 'cc-by-nc-sa', 'all-rights-reserved')
  ),
  tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists tracks_artist_id_idx on public.tracks(artist_id);
create index if not exists releases_artist_id_idx on public.releases(artist_id);

alter table public.artists enable row level security;
alter table public.releases enable row level security;
alter table public.tracks enable row level security;

-- Public read: anyone (including anon) sees published rows only.
create policy "public read published artists" on public.artists
  for select
  to anon, authenticated
  using (status = 'published');

-- Owners can read and update their own row regardless of status.
-- No INSERT policy: the single artist row per user is created server-side
-- with the service role key at sign-up, which bypasses RLS entirely.
create policy "owners read own artist row" on public.artists
  for select
  to authenticated
  using ((select auth.uid()) = owner_id);

create policy "owners update own artist row" on public.artists
  for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "public read published releases" on public.releases
  for select
  to anon, authenticated
  using (status = 'published');

-- `for all` covers select/insert/update/delete with one owner check, and
-- additionally verifies artist_id belongs to the same owner so an
-- authenticated user cannot attach a release to someone else's artist row.
create policy "owners manage own releases" on public.releases
  for all
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check (
    (select auth.uid()) = owner_id
    and artist_id in (select id from public.artists where owner_id = (select auth.uid()))
  );

create policy "public read published tracks" on public.tracks
  for select
  to anon, authenticated
  using (status = 'published');

create policy "owners manage own tracks" on public.tracks
  for all
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check (
    (select auth.uid()) = owner_id
    and artist_id in (select id from public.artists where owner_id = (select auth.uid()))
    and (
      release_id is null
      or release_id in (select id from public.releases where owner_id = (select auth.uid()))
    )
  );
