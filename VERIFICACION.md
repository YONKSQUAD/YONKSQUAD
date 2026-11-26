# Verificación (26-nov-2026)

## Qué se comprobó y cómo

### Base de datos (PostgreSQL 16 real, local) — `npm run test:db`
Migraciones + seed + 24 comprobaciones de RLS sobre un Postgres con un esquema mínimo que simula `auth.uid()`, roles `anon`/`authenticated` y `storage` de Supabase:
- anon ve 4 eventos y 3 posts publicados, **no** ve borradores, música oculta ni `private_settings`.
- anon no puede actualizar eventos ni subir a Storage.
- usuario autenticado sin permiso: no ve borradores, no modifica posts, no crea eventos, **no puede insertarse en `admin_users`**.
- admin: ve borradores, crea/publica, sube a Storage, lee notas privadas.
- restricciones: slug único, música visible sin enlace rechazada, URL de Spotify de otro dominio rechazada.
- `media_usage()` funciona.

### API (Vitest + supertest, 77 pruebas) — `npm test -w server`
Ejecutada contra un doble en memoria de Supabase que reproduce las políticas RLS:
- Autorización: 9 rutas protegidas × (sin token → 401, token inválido → 401, usuario no admin → 403); admin → 200; cabeceras/cookies falsas (`isAdmin=true`) no dan acceso.
- CORS rechaza orígenes no permitidos.
- Publicación: borrador invisible → publicar → visible; retirar oculta; publicaciones programadas ocultas hasta su fecha; separación próximos/archivo; paginación.
- Slugs: explícito repetido → 409; automático → sufijo `-2`.
- Validación con mensajes por campo (título vacío, fecha, zona horaria, `javascript:` en URL).
- Spotify: 7 formatos válidos y 11 inválidos (otro dominio, subdominio falso, http, spotify.link, tipo no admitido, id corto, HTML de iframe, credenciales en URL…); el embed solo se construye desde tipo+id.
- Fechas: CDMX 22:00 → 04:00 UTC del día siguiente; horario de verano de Madrid; ida y vuelta en Bogotá.
- Multimedia: PNG válido se sube y registra; archivo falso con extensión .png rechazado; >5 MB rechazado; borrar un archivo usado por un evento → 409 con la lista de usos.
- Configuración pública reflejada; notas privadas nunca aparecen en la API pública.
- `/api/health`, 404 consistente, JSON inválido → 400, página `/share/eventos/:slug` con OG escapado.

### Cliente (Vitest, 4 pruebas) — `npm test -w client`
Markdown saneado (sin `<script>`, `onerror`, `javascript:`, `<iframe>`), enlaces externos con `rel="noopener"`, validación previa de archivos.

### Navegador (Playwright, Chromium) — `server/test/harness/e2e-flow.cjs`
Frontend compilado + API real sobre el arnés en memoria (`npm run harness -w server`) con un endpoint de Auth compatible con supabase-js:
- `/admin/eventos` sin sesión redirige a `/admin/login`; contraseña incorrecta muestra error; login OK.
- Crear evento: URL inválida marca el campo; subir cartel desde la biblioteca; guardar borrador (API pública 404); publicar (API pública 200); recarga conserva cambios.
- Música: enlace de YouTube → mensaje "Solo se admiten enlaces de open.spotify.com." (cliente y servidor); enlace válido → vista previa con `https://open.spotify.com/embed/track/…`; guardar visible.
- Cambiar nombre del artista → la portada pública lo muestra.
- `musica.mp3` monta el embed; al ir a eventos **el mismo iframe sigue en el DOM** (mini ventana); arrastre limitado al borde (x=0, y=0); minimizar y restaurar desde la barra de tareas.
- Detalle de evento abierto directamente por URL; 404 para borradores y rutas inexistentes.
- Usuario sin permiso: "no tiene permiso de administrador" en la UI y la API responde 403 aunque se ponga `isAdmin` en localStorage.
- 360 px: todas las páginas públicas sin desbordamiento horizontal; el reproductor pasa a barra fija sobre la barra de tareas; panel admin usable.
- Build de producción y los comandos de build/arranque de `render.yaml` probados en una copia limpia.

## Qué NO se pudo verificar aquí (requiere tus credenciales / red)
- **Supabase real** (Auth, PostgREST, Storage): no hay credenciales. Las políticas se probaron en Postgres local y la API contra un doble; falta un recorrido con tu proyecto.
- **Reproducción de Spotify**: el entorno de pruebas bloquea `open.spotify.com`, así que el iframe se monta con la URL correcta pero no pude ver el reproductor cargado ni darle play. Pruébalo con un enlace real del artista.
- **Correo de recuperación de contraseña** (depende de la configuración SMTP/URLs de Supabase).
- **Despliegue en Render** (requiere tu cuenta).

## Checklist tras configurar credenciales
1. Ejecutar migraciones y crear el primer admin.
2. Entrar en `/admin/login`, crear un evento borrador y comprobar en una ventana privada que no aparece; publicarlo y ver que aparece.
3. Subir un cartel y recargar.
4. Pegar un enlace real de Spotify del artista, marcar "Mostrar en la web" y darle play en `/musica`; navegar a otra sección y comprobar que sigue sonando.
5. Abrir `/eventos/<slug>` directamente en el dominio de Render.
6. Probar "¿Olvidaste tu contraseña?".
