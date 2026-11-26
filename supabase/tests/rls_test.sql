-- Pruebas de RLS. Termina con error si alguna aserción falla.
\set ON_ERROR_STOP on
insert into auth.users values ('00000000-0000-0000-0000-00000000000a','admin@example.com'),('00000000-0000-0000-0000-00000000000b','fan@example.com');
insert into public.admin_users values ('00000000-0000-0000-0000-00000000000a','admin@example.com');

create or replace function pg_temp.assert(cond boolean, msg text) returns void language plpgsql as $$
begin if not cond then raise exception 'FALLO: %', msg; end if; raise notice 'OK: %', msg; end $$;

-- Visitante anónimo
set role anon;
select pg_temp.assert((select count(*) from public.events where editorial_status='draft') = 0, 'anon no ve eventos borrador');
select pg_temp.assert((select count(*) from public.events) = 4, 'anon ve 4 eventos publicados');
select pg_temp.assert((select count(*) from public.posts) = 3, 'anon ve 3 posts publicados');
select pg_temp.assert((select count(*) from public.music_items) = 0, 'anon no ve música oculta');
select pg_temp.assert((select count(*) from public.site_settings) = 1, 'anon lee site_settings');
do $$ begin
  begin update public.events set title='hack'; raise exception 'FALLO: anon pudo actualizar';
  exception when insufficient_privilege then raise notice 'OK: anon no puede actualizar eventos'; end;
  begin perform * from public.private_settings; raise exception 'FALLO: anon leyó private_settings';
  exception when insufficient_privilege then raise notice 'OK: anon no lee private_settings'; end;
  begin insert into storage.objects(bucket_id,name) values ('media','x.png'); raise exception 'FALLO: anon subió archivo';
  exception when insufficient_privilege then raise notice 'OK: anon no puede subir a Storage'; end;
end $$;
reset role;

-- Usuario autenticado sin permiso de admin
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000b', false);
select pg_temp.assert(not public.is_admin(), 'fan no es admin');
select pg_temp.assert((select count(*) from public.posts) = 3, 'fan no ve borradores');
do $$ declare n int; begin
  update public.posts set title='hack' where true; get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALLO: fan actualizó posts'; end if; raise notice 'OK: fan no puede modificar posts';
  begin insert into public.admin_users values ('00000000-0000-0000-0000-00000000000b','fan@example.com');
    raise exception 'FALLO: fan se hizo admin';
  exception when insufficient_privilege then raise notice 'OK: fan no puede asignarse admin'; end;
  begin insert into public.events(title,slug,starts_at) values ('x','x',now()); raise exception 'FALLO: fan creó evento';
  exception when insufficient_privilege then raise notice 'OK: fan no puede crear eventos'; end;
end $$;
select pg_temp.assert((select count(*) from public.admin_users) = 0, 'fan no lista admins ajenos');
reset role;

-- Administrador
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a', false);
select pg_temp.assert(public.is_admin(), 'admin es admin');
select pg_temp.assert((select count(*) from public.events) = 5, 'admin ve borradores de eventos');
select pg_temp.assert((select count(*) from public.music_items) = 4, 'admin ve música oculta');
insert into public.events(title,slug,starts_at) values ('Nuevo','nuevo',now());
update public.posts set editorial_status='published', published_at=now() where slug='borrador-letras-nuevas';
insert into storage.objects(bucket_id,name) values ('media','ok.png');
select pg_temp.assert((select count(*) from public.private_settings) = 1, 'admin lee private_settings');
do $$ begin
  begin update public.music_items set is_visible = true where spotify_url is null;
    raise exception 'FALLO: música visible sin enlace';
  exception when check_violation then raise notice 'OK: no se publica música sin enlace'; end;
  begin insert into public.events(title,slug,starts_at) values ('dup','nuevo',now()); raise exception 'FALLO: slug duplicado';
  exception when unique_violation then raise notice 'OK: slugs únicos'; end;
  begin insert into public.music_items(spotify_url,spotify_type,spotify_id) values ('https://evil.com/track/aaaaaaaaaaaaaaaaaaaaaa','track','aaaaaaaaaaaaaaaaaaaaaa');
    raise exception 'FALLO: url no spotify';
  exception when check_violation then raise notice 'OK: la BD rechaza dominios ajenos'; end;
end $$;
insert into public.music_items(spotify_url,spotify_type,spotify_id,is_visible) values ('https://open.spotify.com/track/aaaaaaaaaaaaaaaaaaaaaa','track','aaaaaaaaaaaaaaaaaaaaaa',true);
reset role;
select set_config('request.jwt.claim.sub','', false);
set role anon;
select pg_temp.assert((select count(*) from public.posts) = 4, 'post publicado ahora visible para anon');
select pg_temp.assert((select count(*) from public.music_items) = 1, 'solo la música visible es pública para anon');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a', false);
select pg_temp.assert((select count(*) from public.media_usage(gen_random_uuid())) = 0, 'media_usage funciona');
reset role;
\echo TODAS LAS PRUEBAS RLS PASARON
