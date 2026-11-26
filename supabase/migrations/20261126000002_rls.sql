-- ===============================================================
-- 002 · Permisos y Row Level Security
-- Visitantes: solo leen lo publicado.
-- Administradores (fila en admin_users): gestionan todo.
-- Nadie puede añadirse a admin_users desde la API (sin políticas de escritura).
-- ===============================================================

-- ¿El usuario autenticado es administrador?
-- security definer para poder leer admin_users sin depender de sus políticas.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

alter table public.admin_users      enable row level security;
alter table public.media_assets     enable row level security;
alter table public.site_settings    enable row level security;
alter table public.private_settings enable row level security;
alter table public.events           enable row level security;
alter table public.posts            enable row level security;
alter table public.music_items      enable row level security;

-- Privilegios de tabla mínimos (RLS decide qué filas)
revoke all on all tables in schema public from anon, authenticated;
grant select on public.site_settings, public.media_assets, public.events, public.posts, public.music_items to anon, authenticated;
grant insert, update, delete on public.media_assets, public.events, public.posts, public.music_items to authenticated;
grant update on public.site_settings to authenticated;
grant select, update on public.private_settings to authenticated;
grant select on public.admin_users to authenticated;

-- admin_users: cada usuario solo puede comprobar su propia fila. Sin insert/update/delete.
create policy admin_users_self_read on public.admin_users
  for select to authenticated using (user_id = auth.uid());

-- site_settings: lectura pública, edición de admins
create policy site_settings_read on public.site_settings
  for select to anon, authenticated using (true);
create policy site_settings_admin_update on public.site_settings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- private_settings: solo admins
create policy private_settings_admin_read on public.private_settings
  for select to authenticated using (public.is_admin());
create policy private_settings_admin_update on public.private_settings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- media_assets: los archivos del bucket son públicos; los metadatos también.
create policy media_read on public.media_assets
  for select to anon, authenticated using (true);
create policy media_admin_insert on public.media_assets
  for insert to authenticated with check (public.is_admin());
create policy media_admin_update on public.media_assets
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy media_admin_delete on public.media_assets
  for delete to authenticated using (public.is_admin());

-- events
create policy events_public_read on public.events
  for select to anon, authenticated using (editorial_status = 'published' or public.is_admin());
create policy events_admin_insert on public.events
  for insert to authenticated with check (public.is_admin());
create policy events_admin_update on public.events
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy events_admin_delete on public.events
  for delete to authenticated using (public.is_admin());

-- posts (publicados y con fecha alcanzada)
create policy posts_public_read on public.posts
  for select to anon, authenticated
  using ((editorial_status = 'published' and published_at <= now()) or public.is_admin());
create policy posts_admin_insert on public.posts
  for insert to authenticated with check (public.is_admin());
create policy posts_admin_update on public.posts
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy posts_admin_delete on public.posts
  for delete to authenticated using (public.is_admin());

-- music_items
create policy music_public_read on public.music_items
  for select to anon, authenticated using (is_visible or public.is_admin());
create policy music_admin_insert on public.music_items
  for insert to authenticated with check (public.is_admin());
create policy music_admin_update on public.music_items
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy music_admin_delete on public.music_items
  for delete to authenticated using (public.is_admin());

-- Uso de un archivo multimedia (para avisar antes de borrarlo). Solo admins.
create or replace function public.media_usage(asset uuid)
returns table (kind text, ref_id text, label text)
language sql
stable
security invoker
set search_path = public
as $$
  select 'event', e.id::text, e.title from public.events e where e.poster_id = asset
  union all
  select 'post', p.id::text, p.title from public.posts p
    where p.cover_id = asset
       or p.content like '%' || (select m.path from public.media_assets m where m.id = asset) || '%'
  union all
  select 'music', mi.id::text, coalesce(nullif(mi.title, ''), mi.spotify_url, 'elemento musical') from public.music_items mi where mi.cover_id = asset
  union all
  select 'settings', '1', c.col from public.site_settings s,
    lateral (values ('hero_image_id', s.hero_image_id), ('photo_id', s.photo_id), ('logo_id', s.logo_id),
                    ('press_kit_id', s.press_kit_id), ('background_image_id', s.background_image_id)) as c(col, val)
    where c.val = asset;
$$;
revoke all on function public.media_usage(uuid) from public;
grant execute on function public.media_usage(uuid) to authenticated;
