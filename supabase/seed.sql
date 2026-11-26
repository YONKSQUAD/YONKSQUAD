-- ===============================================================
-- Datos de ejemplo CLARAMENTE FICTICIOS.
-- Recintos, ciudades y textos son inventados. Reemplázalos desde /admin.
-- Las fechas futuras se calculan desde now() para que siempre haya "próximos".
-- Los elementos musicales NO llevan enlaces de Spotify: están ocultos hasta
-- que el administrador pegue enlaces oficiales del artista.
-- ===============================================================

update public.site_settings set
  artist_name   = '[NOMBRE DEL INFLUENCER]',
  tagline       = 'ruido casero · fanzines · fiestas en sótanos',
  welcome_title = 'bienvenidx a mi computadora',
  welcome_text  = 'Esto no es una web, es mi disco duro. Abre carpetas, lee mi diario y pon música. Todo lo que ves aquí es contenido de ejemplo: cámbialo desde el panel de control.',
  bio           = E'Soy [NOMBRE DEL INFLUENCER] (texto de ejemplo). Empecé grabando canciones con un micrófono de karaoke y una computadora heredada.\n\nHoy hago música, fanzines y fiestas pequeñas. Esta biografía es ficticia: edítala en **Panel de control → Configuración**.',
  contact_email = 'contacto@example.com',
  collab_url    = 'https://example.com/colaboraciones',
  socials       = '[{"label":"Instagram","url":"https://example.com/instagram"},{"label":"TikTok","url":"https://example.com/tiktok"},{"label":"YouTube","url":"https://example.com/youtube"}]'::jsonb
where id = 1;

insert into public.events (title, slug, description, starts_at, timezone, city, venue, location_url, ticket_url, status, is_featured, editorial_status, published_at) values
('Sótano Ruidoso Vol. 3 (ejemplo)', 'sotano-ruidoso-vol-3',
 E'Noche de ejemplo con bandas inventadas y fotocopias gratis en la entrada.\n\nTrae tu cinta, cambiamos stickers.',
 date_trunc('hour', now() + interval '12 days') + interval '21 hours', 'America/Mexico_City',
 'Ciudad Ficticia', 'Foro Inventado 404', 'https://example.com/mapa', 'https://example.com/boletos',
 'upcoming', true, 'published', now()),
('Tocada en la Lavandería (ejemplo)', 'tocada-lavanderia',
 'Set acústico entre lavadoras. Evento ficticio para mostrar el estado "agotado".',
 date_trunc('hour', now() + interval '26 days') + interval '19 hours', 'America/Mexico_City',
 'Pueblo de Prueba', 'Lavandería La Espuma (ficticia)', null, 'https://example.com/boletos-2',
 'sold_out', false, 'published', now()),
('Gira Fanzine Express — Bogotá (ejemplo)', 'gira-fanzine-bogota',
 'Fecha ficticia en otra zona horaria para comprobar que la hora se muestra en la zona del evento.',
 date_trunc('hour', now() + interval '45 days') + interval '20 hours', 'America/Bogota',
 'Bogotá (ficticio)', 'Bodega Demo', null, null,
 'cancelled', false, 'published', now()),
('Fiesta de lanzamiento del fanzine #1 (ejemplo)', 'lanzamiento-fanzine-1',
 'Evento pasado de ejemplo. Aparece en el archivo.',
 now() - interval '40 days', 'America/Mexico_City',
 'Ciudad Ficticia', 'Galería Fotocopia', null, null,
 'finished', false, 'published', now() - interval '60 days'),
('Borrador: festival secreto (ejemplo)', 'festival-secreto',
 'Este evento es un BORRADOR. Los visitantes no deben verlo.',
 now() + interval '90 days', 'America/Mexico_City',
 'Por anunciar', 'Por anunciar', null, null,
 'upcoming', false, 'draft', null);

insert into public.posts (title, slug, excerpt, content, tags, is_featured, editorial_status, published_at) values
('diario: cómo grabé mi primera cinta', 'como-grabe-mi-primera-cinta',
 'Un micrófono de karaoke, una computadora heredada y demasiado café. (Entrada de ejemplo.)',
 E'# querido diario\n\nHoy terminé de grabar la cinta. *Esto es texto de ejemplo.*\n\n- micrófono de karaoke\n- un programa de grabación gratuito\n- mi cuarto con cobijas en las paredes\n\n> "si suena mal, súbele el volumen"\n\nMás info en [este enlace de ejemplo](https://example.com).',
 '{grabacion,diy}', true, 'published', now() - interval '3 days'),
('lista de cosas que me inspiran', 'cosas-que-me-inspiran',
 'Fanzines, webs viejas y canciones que suenan a casete. (Entrada de ejemplo.)',
 E'## cosas que me inspiran\n\n1. Las páginas personales de los 90\n2. Las fotocopiadoras de la esquina\n3. Los stickers en postes de luz\n\n`fin del archivo`',
 '{inspiracion,fanzine}', false, 'published', now() - interval '10 days'),
('crónica: sótano ruidoso vol. 2', 'cronica-sotano-ruidoso-2',
 'Lo que pasó en la última fiesta. Crónica ficticia.',
 E'Llegamos a las 9, el foro estaba lleno. **Todo esto es inventado** para mostrar el diseño del diario.\n\nGracias a quienes trajeron stickers.',
 '{cronica,eventos}', false, 'published', now() - interval '35 days'),
('borrador: letras nuevas', 'borrador-letras-nuevas',
 'Borrador privado. No debe verse en la web pública.',
 'Notas privadas de ejemplo.', '{letras}', false, 'draft', null);

-- Elementos musicales sin enlace: el administrador pega los enlaces oficiales.
insert into public.music_items (title, subtitle, collection, note, sort_order, is_visible, is_featured) values
('Sencillo principal (pega el enlace)', '[NOMBRE DEL INFLUENCER]', 'En repeat', 'Ejemplo: pega aquí el enlace de tu canción destacada.', 1, false, true),
('Álbum / EP (pega el enlace)', '[NOMBRE DEL INFLUENCER]', 'En repeat', 'Ejemplo: pega aquí el enlace del álbum.', 2, false, false),
('Playlist "Antes del show" (pega el enlace)', 'Playlist', 'Antes del show', 'Ejemplo: playlist para calentar.', 3, false, true),
('Playlist "Para la madrugada" (pega el enlace)', 'Playlist', 'Para la madrugada', 'Ejemplo: playlist nocturna.', 4, false, true);
