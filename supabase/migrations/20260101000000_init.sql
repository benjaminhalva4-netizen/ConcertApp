-- Core schema: profiles, preferences, favourites, follows, push tokens, server-side cache.
-- Every user-owned table has Row Level Security so people can only touch their own rows.

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 60),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------- user preferences
create table public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  home_country text check (home_country is null or char_length(home_country) = 2),
  home_city text,
  preferred_countries text[] not null default '{}',
  preferred_genres text[] not null default '{}',
  language text not null default 'system' check (language in ('system', 'en', 'nl')),
  theme text not null default 'aurora' check (theme in ('aurora', 'ocean', 'sunset')),
  notify_reminders boolean not null default false,
  notify_followed boolean not null default false,
  notify_tours boolean not null default false,
  updated_at timestamptz not null default now()
);
create trigger user_preferences_updated before update on public.user_preferences
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------- favourites
create table public.favorite_artists (
  user_id uuid not null references auth.users (id) on delete cascade,
  artist_id text not null,
  name text not null,
  image_url text,
  genre text,
  created_at timestamptz not null default now(),
  primary key (user_id, artist_id)
);

create table public.favorite_events (
  user_id uuid not null references auth.users (id) on delete cascade,
  event_id text not null,
  snapshot jsonb not null,           -- the event as it was when saved, so favourites work offline
  starts_on date,
  is_festival boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, event_id)
);

create table public.followed_artists (
  user_id uuid not null references auth.users (id) on delete cascade,
  artist_id text not null,
  name text not null,
  image_url text,
  genre text,
  created_at timestamptz not null default now(),
  primary key (user_id, artist_id)
);
create index followed_artists_artist_idx on public.followed_artists (artist_id);

-- ------------------------------------------------- notification subscriptions
create table public.notification_subscriptions (
  user_id uuid not null references auth.users (id) on delete cascade,
  expo_push_token text not null,
  platform text,
  created_at timestamptz not null default now(),
  primary key (user_id, expo_push_token)
);

-- --------------------------------------------- server-side caches (no client access)
create table public.cached_concert_metadata (
  cache_key text primary key,
  payload jsonb not null,
  fetched_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index cached_concert_metadata_expires_idx on public.cached_concert_metadata (expires_at);

-- events already seen per followed artist, used by notify-followed to detect new announcements
create table public.artist_event_seen (
  artist_id text not null,
  event_id text not null,
  seen_at timestamptz not null default now(),
  primary key (artist_id, event_id)
);

-- ------------------------------------------------------ new-user bootstrap
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  insert into public.user_preferences (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------- row level security
alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.favorite_artists enable row level security;
alter table public.favorite_events enable row level security;
alter table public.followed_artists enable row level security;
alter table public.notification_subscriptions enable row level security;
alter table public.cached_concert_metadata enable row level security;
alter table public.artist_event_seen enable row level security;
-- cached_concert_metadata and artist_event_seen get NO policies: only the service role (Edge Functions) can use them.

create policy "profiles: read own" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "profiles: insert own" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "profiles: update own" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "preferences: own rows" on public.user_preferences for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "favorite_artists: own rows" on public.favorite_artists for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "favorite_events: own rows" on public.favorite_events for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "followed_artists: own rows" on public.followed_artists for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "notification_subscriptions: own rows" on public.notification_subscriptions for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
