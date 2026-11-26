-- ===============================================================
-- 001 · Esquema base
-- ===============================================================
create extension if not exists pgcrypto;

-- Utilidad: updated_at automático
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------
-- Administradores (privado). Solo se crean desde SQL / script con service_role.
-- ---------------------------------------------------------------
create table public.admin_users (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  email      text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- Biblioteca multimedia
-- ---------------------------------------------------------------
create table public.media_assets (
  id          uuid primary key default gen_random_uuid(),
  bucket      text not null default 'media',
  path        text not null unique,
  public_url  text not null,
  file_name   text not null,
  mime_type   text not null,
  size_bytes  integer not null check (size_bytes > 0 and size_bytes <= 10485760),
  alt_text    text not null default '' check (char_length(alt_text) <= 300),
  kind        text not null default 'image' check (kind in ('image', 'document')),
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index media_assets_created_idx on public.media_assets (created_at desc);
create trigger media_assets_updated before update on public.media_assets
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------
-- Configuración pública del sitio (fila única id = 1)
-- ---------------------------------------------------------------
create table public.site_settings (
  id                smallint primary key default 1 check (id = 1),
  artist_name       text not null default '[NOMBRE DEL INFLUENCER]' check (char_length(artist_name) between 1 and 80),
  tagline           text not null default '' check (char_length(tagline) <= 160),
  welcome_title     text not null default '' check (char_length(welcome_title) <= 120),
  welcome_text      text not null default '' check (char_length(welcome_text) <= 2000),
  bio               text not null default '' check (char_length(bio) <= 10000),
  contact_email     text check (contact_email is null or contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  collab_url        text check (collab_url is null or collab_url ~* '^https://'),
  socials           jsonb not null default '[]'::jsonb check (jsonb_typeof(socials) = 'array'),
  hero_image_id     uuid references public.media_assets(id) on delete restrict,
  photo_id          uuid references public.media_assets(id) on delete restrict,
  logo_id           uuid references public.media_assets(id) on delete restrict,
  press_kit_id      uuid references public.media_assets(id) on delete restrict,
  background_image_id uuid references public.media_assets(id) on delete restrict,
  accent_primary    text not null default '#1f3dff' check (accent_primary ~* '^#[0-9a-f]{6}$'),
  accent_secondary  text not null default '#ff2d6f' check (accent_secondary ~* '^#[0-9a-f]{6}$'),
  accent_tertiary   text not null default '#d4ff00' check (accent_tertiary ~* '^#[0-9a-f]{6}$'),
  background_style  text not null default 'noise' check (background_style in ('noise', 'grid', 'stars', 'image')),
  default_timezone  text not null default 'America/Mexico_City',
  sections          jsonb not null default '{"events":true,"blog":true,"music":true,"about":true,"contact":true}'::jsonb,
  updated_at        timestamptz not null default now()
);
create trigger site_settings_updated before update on public.site_settings
  for each row execute function public.set_updated_at();

-- Configuración privada (solo administradores). Nunca se expone en la API pública.
create table public.private_settings (
  id          smallint primary key default 1 check (id = 1),
  admin_notes text not null default '',
  updated_at  timestamptz not null default now()
);
create trigger private_settings_updated before update on public.private_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------
-- Eventos
-- ---------------------------------------------------------------
create table public.events (
  id               uuid primary key default gen_random_uuid(),
  title            text not null check (char_length(title) between 1 and 140),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description      text not null default '' check (char_length(description) <= 20000),
  poster_id        uuid references public.media_assets(id) on delete restrict,
  starts_at        timestamptz not null,
  timezone         text not null default 'America/Mexico_City',
  city             text not null default '' check (char_length(city) <= 120),
  venue            text not null default '' check (char_length(venue) <= 160),
  location_url     text check (location_url is null or location_url ~* '^https://'),
  ticket_url       text check (ticket_url is null or ticket_url ~* '^https://'),
  status           text not null default 'upcoming' check (status in ('upcoming', 'sold_out', 'cancelled', 'finished')),
  is_featured      boolean not null default false,
  editorial_status text not null default 'draft' check (editorial_status in ('draft', 'published')),
  published_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index events_public_idx on public.events (editorial_status, starts_at);
create index events_featured_idx on public.events (is_featured) where is_featured;
create trigger events_updated before update on public.events
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------
-- Diario / blog
-- ---------------------------------------------------------------
create table public.posts (
  id               uuid primary key default gen_random_uuid(),
  title            text not null check (char_length(title) between 1 and 160),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  excerpt          text not null default '' check (char_length(excerpt) <= 400),
  content          text not null default '' check (char_length(content) <= 100000),
  cover_id         uuid references public.media_assets(id) on delete restrict,
  tags             text[] not null default '{}',
  is_featured      boolean not null default false,
  editorial_status text not null default 'draft' check (editorial_status in ('draft', 'published')),
  published_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint posts_published_has_date check (editorial_status = 'draft' or published_at is not null)
);
create index posts_public_idx on public.posts (editorial_status, published_at desc);
create index posts_tags_idx on public.posts using gin (tags);
create trigger posts_updated before update on public.posts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------
-- Música (enlaces oficiales de Spotify, validados en el servidor)
-- ---------------------------------------------------------------
create table public.music_items (
  id            uuid primary key default gen_random_uuid(),
  spotify_url   text check (spotify_url is null or spotify_url ~ '^https://open\.spotify\.com/(track|album|playlist|artist|episode|show)/[A-Za-z0-9]{22}$'),
  spotify_type  text check (spotify_type is null or spotify_type in ('track', 'album', 'playlist', 'artist', 'episode', 'show')),
  spotify_id    text check (spotify_id is null or spotify_id ~ '^[A-Za-z0-9]{22}$'),
  title         text not null default '' check (char_length(title) <= 140),
  subtitle      text not null default '' check (char_length(subtitle) <= 140), -- p. ej. nombre del artista
  collection    text not null default '' check (char_length(collection) <= 60), -- carpeta en la biblioteca
  note          text not null default '' check (char_length(note) <= 400),
  cover_id      uuid references public.media_assets(id) on delete restrict, -- portada para tarjetas destacadas
  sort_order    integer not null default 0,
  is_visible    boolean not null default false,
  is_featured   boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  -- Un elemento visible debe tener un enlace validado
  constraint music_visible_has_url check (not is_visible or spotify_url is not null),
  constraint music_url_consistent check (
    (spotify_url is null and spotify_type is null and spotify_id is null)
    or (spotify_url = 'https://open.spotify.com/' || spotify_type || '/' || spotify_id)
  )
);
create index music_items_order_idx on public.music_items (sort_order, created_at);
create trigger music_items_updated before update on public.music_items
  for each row execute function public.set_updated_at();

insert into public.site_settings (id) values (1) on conflict do nothing;
insert into public.private_settings (id) values (1) on conflict do nothing;
