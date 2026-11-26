# YNKY.EXE — web retro punk del artista

Sitio público + panel de control para un artista, con estética de computadora personal de finales de los 90 (ventanas 95/98, reproductor tipo Winamp/Ares, fanzine, collage).

- **Frontend:** React 19 + Vite 8 + React Router 7, CSS propio con variables (`client/src/styles`).
- **Backend:** Node 22 + Express 5, API REST con validación (zod) y errores centralizados.
- **Datos:** Supabase (PostgreSQL + Auth + Storage) con RLS.
- **Despliegue:** Render (Static Site + Web Service) mediante `render.yaml`.

El nombre provisional es `[NOMBRE DEL INFLUENCER]`. Nombre, textos, fotos, colores, redes y secciones se cambian desde **/admin**.

---

## 1. Estructura

```
/client                 Vite + React (sitio público y /admin)
  src/components        Window, BrowserFrame, Taskbar, PixelIcon, ConfirmDialog…
  src/player            Reproductor persistente (embed oficial de Spotify)
  src/pages             inicio.exe, eventos/, diario.txt, musica.mp3, sobre_mi/, contacto.exe, 404
  src/admin             Panel de control (login, eventos, publicaciones, música, multimedia, apariencia, configuración)
  src/styles            tokens.css, retro.css, layout.css, pages.css, admin.css
/server                 Express
  src/routes            public.routes.js, admin.routes.js
  src/controllers       validación de entrada + respuesta
  src/services          acceso a Supabase (eventos, posts, música, ajustes, media)
  src/middleware        requireAdmin (auth), errores
  scripts/create-admin.js
  test/                 pruebas (Vitest + supertest) y arnés local
/shared                 spotify.js y datetime.js (usados por cliente y servidor)
/supabase/migrations    esquema, RLS y Storage
/supabase/seed.sql      datos de ejemplo ficticios
/supabase/tests         pruebas de RLS en PostgreSQL local
render.yaml             Blueprint de Render
```

## 2. Instalación local

Requisitos: Node 22+ y un proyecto de Supabase.

```bash
npm install                       # instala client y server (workspaces)
cp server/.env.example server/.env
cp client/.env.example client/.env
# rellena las variables (ver sección 4)
npm run dev                       # API en :4000 y web en :5173
```

| Comando | Qué hace |
|---|---|
| `npm run dev` | API (con recarga) + Vite |
| `npm run build` | build del frontend en `client/dist` |
| `npm start` | API en modo producción |
| `npm test` | pruebas del servidor y del cliente |
| `npm run test:db` | migraciones + seed + pruebas RLS en un PostgreSQL 16 local desechable (requiere binarios de Postgres; no se ejecuta como root) |

## 3. Supabase

### 3.1 Migraciones
Opción A (CLI): `supabase link --project-ref TU_REF` y `supabase db push`.
Opción B (panel): en **SQL Editor** ejecuta en orden:
1. `supabase/migrations/20261126000001_schema.sql`
2. `supabase/migrations/20261126000002_rls.sql`
3. `supabase/migrations/20261126000003_storage.sql` (crea el bucket público `media`, límite 10 MB y tipos permitidos)

Después, opcionalmente, `supabase/seed.sql` (datos claramente ficticios).

### 3.2 Modelo de datos
| Tabla | Para qué | Lectura pública |
|---|---|---|
| `admin_users` | quién es administrador (privada) | no |
| `site_settings` | nombre, textos, bio, redes, colores, fondo, secciones (fila única) | sí |
| `private_settings` | notas privadas de admins | no |
| `events` | eventos con `starts_at` (UTC) + `timezone` IANA, estado y estado editorial | solo `published` |
| `posts` | diario/blog en Markdown, etiquetas, destacados | solo `published` con fecha alcanzada |
| `music_items` | enlaces oficiales de Spotify validados, orden, visibilidad, carpeta, destacado | solo `is_visible` |
| `media_assets` | metadatos de archivos en Storage (alt, tipo, tamaño) | sí |

Restricciones: slugs únicos y con formato, URLs `https://`, colores `#RRGGBB`, un elemento musical visible debe tener enlace, la URL de Spotify debe coincidir con tipo+id, FKs `on delete restrict` hacia `media_assets` (no se puede borrar un archivo en uso). `updated_at` automático por trigger.

### 3.3 Permisos (RLS)
- `public.is_admin()` (security definer) comprueba `auth.uid()` en `admin_users`.
- Visitantes (`anon`): solo lectura de lo publicado; sin acceso a borradores ni a `private_settings`.
- Admins: CRUD completo. `admin_users` **no tiene políticas de escritura**: nadie puede asignarse permisos desde la API.
- Storage `media`: lectura pública; subir/editar/borrar solo `is_admin()`.

### 3.4 Auth
1. **Authentication → Providers → Email**: desactiva *Allow new users to sign up* (no hay registro público).
2. **Authentication → URL Configuration**:
   - *Site URL*: la URL pública del frontend (p. ej. `https://artista-web.onrender.com`).
   - *Redirect URLs*: añade `https://TU-FRONTEND/admin/restablecer` (y `http://localhost:5173/admin/restablecer` para local). Es la página donde se elige la nueva contraseña tras "¿Olvidaste tu contraseña?".

### 3.5 Crear el primer administrador
Opción A (panel):
1. **Authentication → Users → Add user** (marca *Auto confirm*).
2. En **SQL Editor**:
   ```sql
   insert into public.admin_users (user_id, email)
   select id, email from auth.users where email = 'tu-correo@ejemplo.com';
   ```
Opción B (script, desde tu máquina): pon `SUPABASE_SERVICE_ROLE_KEY` en `server/.env` y ejecuta
`npm run create-admin --workspace server -- tu-correo@ejemplo.com 'contraseña-larga'`.
Es la **única** operación que usa service_role; la API nunca la usa.

## 4. Variables de entorno

**Servidor** (`server/.env` / Render Web Service)
| Variable | Ejemplo |
|---|---|
| `PORT` | la pone Render; en local 4000 |
| `SUPABASE_URL` | `https://xxxx.supabase.co` |
| `SUPABASE_ANON_KEY` | clave pública anon/publishable |
| `CORS_ORIGINS` | `https://artista-web.onrender.com,https://tudominio.com` |
| `PUBLIC_SITE_URL` | `https://artista-web.onrender.com` |
| `SUPABASE_SERVICE_ROLE_KEY` | solo para `create-admin`, **no** en Render |

**Frontend** (`client/.env` / Render Static Site) — todo lo `VITE_*` es público
| Variable | Ejemplo |
|---|---|
| `VITE_API_URL` | `https://artista-api.onrender.com` |
| `VITE_SUPABASE_URL` | `https://xxxx.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | clave pública anon |

Nunca pongas `service_role` ni secretos en variables `VITE_*`.

## 5. Despliegue en Render
1. Sube el repositorio a GitHub/GitLab.
2. Render → **New → Blueprint** → elige el repo. Se crean `artista-api` (Web Service) y `artista-web` (Static Site) desde `render.yaml`.
3. Rellena las variables `sync:false`. Como cada servicio necesita la URL del otro, primero crea ambos, copia sus URLs públicas y luego ajusta `VITE_API_URL`, `CORS_ORIGINS` y `PUBLIC_SITE_URL`; vuelve a desplegar el Static Site (las `VITE_*` se leen en el build).
4. La API escucha en `process.env.PORT` y `0.0.0.0`. Health check: `/api/health`.
5. El Static Site incluye el rewrite `/* → /index.html` para que las rutas funcionen al recargar.
6. Si usas dominio propio, añádelo en Render, en `CORS_ORIGINS`, `PUBLIC_SITE_URL` y en las URLs de Supabase Auth.

Costes y límites: no los he verificado para tu cuenta. Revisa los planes vigentes de Render (los servicios gratuitos pueden "dormirse" y tardar en el primer acceso) y de Supabase antes de elegir.

Las imágenes se guardan en Supabase Storage, nunca en el disco de Render.

## 6. API

Respuestas: `{ data, meta? }`. Errores: `{ error: { code, message, details? } }` (400 validación con `details.fields`, 401 sin sesión, 403 sin permiso, 404, 409 conflicto/slug repetido/archivo en uso, 413 tamaño).

Públicas: `GET /api/health`, `/api/settings`, `/api/home`, `/api/events?scope=upcoming|past&page&limit`, `/api/events/:slug`, `/api/posts?page&limit&tag`, `/api/posts/:slug`, `/api/music`.

Admin (todas pasan por `requireAdmin`: verifica el JWT con Supabase Auth y `is_admin()` en cada petición, y usan un cliente de Supabase por petición con el token del usuario, así RLS sigue aplicando):
`/api/admin/me`, `/dashboard`, `events` (GET/POST/PUT/PATCH/DELETE), `posts` (ídem), `music` (GET/POST/PATCH/DELETE, `POST /music/reorder`, `POST /spotify/validate`), `settings` (GET/PUT), `media` (GET, POST multipart, PATCH alt, GET `/:id/usage`, DELETE con aviso 409 si está en uso).

Límites: JSON 1 MB, imágenes 5 MB (JPG/PNG/WEBP/GIF/AVIF), PDF 10 MB, tipo detectado por los bytes del archivo; rate limit por IP.

## 7. Música / Spotify
- El admin pega enlaces `https://open.spotify.com/{track|album|playlist|artist|episode|show}/{id}` (también acepta prefijos `intl-xx`, `?si=` y URIs `spotify:`). Se rechazan otros dominios, enlaces cortos `spotify.link` y cualquier HTML.
- El embed se construye en el servidor solo desde tipo + id validados: `https://open.spotify.com/embed/{tipo}/{id}`.
- Se usa el **embed oficial** con sus controles y atribución visibles. No se extrae audio ni se usan credenciales de desarrollador. Lo que suena (vista previa o completo) depende de la cuenta del visitante; siempre hay "Abrir en Spotify".
- El sonido solo empieza cuando el visitante pulsa play en el reproductor oficial.
- El reproductor se mantiene montado al navegar entre secciones públicas (se convierte en mini ventana; en móvil, barra fija). **Una recarga completa del navegador reinicia la reproducción.** Cerrar la ventana del reproductor la detiene.
- El ecualizador de la barra lateral y el altavoz de la barra de tareas son **decorativos** (marcados `aria-hidden`); no representan datos de reproducción.

## 8. Vistas previas sociales (Open Graph)
Un Static Site sirve el mismo `index.html` para todas las rutas, y los bots de redes no ejecutan JavaScript, así que no ven el título/imagen de cada evento.

**Implementado:** la API sirve `GET /share/eventos/:slug` y `GET /share/diario/:slug` con metadatos OG (título, descripción, cartel/portada) y redirige a la página real. El botón "Compartir" de eventos y entradas usa esa URL. Además cada página actualiza `document.title` y metadatos en el navegador.

**Pendiente (opcional):** si quieres que la URL normal (`/eventos/slug`) tenga OG para bots, hace falta un proxy delante del Static Site (p. ej. Cloudflare Worker o servir el frontend desde el Web Service) que inyecte metadatos según el user-agent.

## 9. Verificación
Ver `VERIFICACION.md`.
