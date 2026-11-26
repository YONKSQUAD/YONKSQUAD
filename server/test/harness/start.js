// ARNÉS LOCAL DE VERIFICACIÓN (no es para producción).
// Levanta la API real (createApp) sobre el doble en memoria de Supabase,
// más un mini endpoint de Auth compatible con supabase-js, para poder
// probar la interfaz completa en un navegador sin credenciales reales.
//   node test/harness/start.js   → http://localhost:4100
import express from 'express';
import cors from 'cors';
import { createApp } from '../../src/app.js';
import { createFakeSupabase } from '../fake-supabase.js';

const PORT = Number(process.env.HARNESS_PORT) || 4100;
const BASE = `http://localhost:${PORT}`;
const fake = createFakeSupabase({ publicBase: BASE });
const admin = fake.addUser({ token: 'admin-token', email: 'admin@example.com', admin: true });
const fan = fake.addUser({ token: 'fan-token', email: 'fan@example.com', admin: false });
const PASSWORDS = { 'admin@example.com': ['harness-admin-pass', 'admin-token', admin], 'fan@example.com': ['harness-fan-pass', 'fan-token', fan] };

// ---- datos ficticios (equivalentes a supabase/seed.sql) ----
const day = 86400000;
const at = (d, h) => { const x = new Date(Date.now() + d * day); x.setUTCHours(h, 0, 0, 0); return x.toISOString(); };
Object.assign(fake.state.tables.site_settings[0], {
  tagline: 'ruido casero · fanzines · fiestas en sótanos',
  welcome_title: 'bienvenidx a mi computadora',
  welcome_text: 'Esto no es una web, es mi disco duro. Abre carpetas, lee mi diario y pon música. Todo lo que ves aquí es contenido de ejemplo: cámbialo desde el panel de control.',
  bio: 'Soy [NOMBRE DEL INFLUENCER] (texto de ejemplo). Empecé grabando canciones con un micrófono de karaoke.\n\nEsta biografía es ficticia: edítala en **Panel de control → Configuración**.',
  contact_email: 'contacto@example.com', collab_url: 'https://example.com/colaboraciones',
  socials: [{ label: 'Instagram', url: 'https://example.com/instagram' }, { label: 'TikTok', url: 'https://example.com/tiktok' }, { label: 'YouTube', url: 'https://example.com/youtube' }],
});
const ev = (o) => fake.insert('events', { timezone: 'America/Mexico_City', published_at: new Date().toISOString(), editorial_status: 'published', ...o });
ev({ title: 'Sótano Ruidoso Vol. 3 (ejemplo)', slug: 'sotano-ruidoso-vol-3', description: 'Noche de ejemplo con bandas inventadas.\n\nTrae tu cinta, cambiamos **stickers**.', starts_at: at(12, 3), city: 'Ciudad Ficticia', venue: 'Foro Inventado 404', location_url: 'https://example.com/mapa', ticket_url: 'https://example.com/boletos', is_featured: true });
ev({ title: 'Tocada en la Lavandería (ejemplo)', slug: 'tocada-lavanderia', description: 'Set acústico entre lavadoras.', starts_at: at(26, 1), city: 'Pueblo de Prueba', venue: 'Lavandería La Espuma', ticket_url: 'https://example.com/b2', status: 'sold_out' });
ev({ title: 'Gira Fanzine Express — Bogotá (ejemplo)', slug: 'gira-fanzine-bogota', description: 'Otra zona horaria.', starts_at: at(45, 1), timezone: 'America/Bogota', city: 'Bogotá (ficticio)', venue: 'Bodega Demo', status: 'cancelled' });
ev({ title: 'Fiesta de lanzamiento del fanzine #1 (ejemplo)', slug: 'lanzamiento-fanzine-1', starts_at: at(-40, 2), city: 'Ciudad Ficticia', venue: 'Galería Fotocopia', status: 'finished' });
ev({ title: 'Borrador: festival secreto (ejemplo)', slug: 'festival-secreto', starts_at: at(90, 2), editorial_status: 'draft', published_at: null });
const po = (o) => fake.insert('posts', { editorial_status: 'published', ...o });
po({ title: 'diario: cómo grabé mi primera cinta', slug: 'como-grabe-mi-primera-cinta', excerpt: 'Un micrófono de karaoke y demasiado café. (Entrada de ejemplo.)', content: '# querido diario\n\nHoy terminé de grabar la cinta. *Texto de ejemplo.*\n\n- micrófono de karaoke\n- cobijas en las paredes\n\n> "si suena mal, súbele el volumen"\n\nMás info en [este enlace](https://example.com).\n\n<script>alert("xss")</script><img src=x onerror="alert(1)">', tags: ['grabacion', 'diy'], is_featured: true, published_at: new Date(Date.now() - 3 * day).toISOString() });
po({ title: 'lista de cosas que me inspiran', slug: 'cosas-que-me-inspiran', excerpt: 'Fanzines, webs viejas y casetes.', content: '## cosas que me inspiran\n\n1. Páginas personales de los 90\n2. Fotocopiadoras\n3. Stickers en postes', tags: ['inspiracion', 'fanzine'], published_at: new Date(Date.now() - 10 * day).toISOString() });
po({ title: 'crónica: sótano ruidoso vol. 2', slug: 'cronica-sotano-ruidoso-2', excerpt: 'Crónica ficticia.', content: 'Llegamos a las 9. **Todo inventado.**', tags: ['cronica'], published_at: new Date(Date.now() - 35 * day).toISOString() });
po({ title: 'borrador: letras nuevas', slug: 'borrador-letras-nuevas', excerpt: 'Privado.', content: 'Notas privadas.', tags: ['letras'], editorial_status: 'draft', published_at: null });
// Música: sin enlaces (como el seed). Se añaden desde el panel durante la verificación.
[['Sencillo principal (pega el enlace)', 'En repeat', true], ['Álbum / EP (pega el enlace)', 'En repeat', false], ['Playlist "Antes del show"', 'Antes del show', true]].forEach(([title, collection, is_featured], i) =>
  fake.insert('music_items', { title, collection, is_featured, sort_order: i + 1 }));

// ---- servidor ----
const outer = express();
const authCors = cors({ origin: true, credentials: false, allowedHeaders: '*' });
const auth = express.Router();
auth.use(authCors, express.json());
auth.options('/{*any}', authCors);
const sessionFor = ([, token, user]) => ({
  access_token: token, token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: `refresh-${token}`,
  user: { id: user.id, email: user.email, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() },
});
auth.post('/token', (req, res) => {
  if (req.query.grant_type === 'password') {
    const entry = PASSWORDS[req.body.email];
    if (!entry || entry[0] !== req.body.password) return res.status(400).json({ error: 'invalid_grant', error_description: 'Invalid login credentials', msg: 'Invalid login credentials', code: 'invalid_credentials' });
    return res.json(sessionFor(entry));
  }
  if (req.query.grant_type === 'refresh_token') {
    const entry = Object.values(PASSWORDS).find((e) => `refresh-${e[1]}` === req.body.refresh_token);
    if (!entry) return res.status(400).json({ error: 'invalid_grant', msg: 'Invalid Refresh Token' });
    return res.json(sessionFor(entry));
  }
  res.status(400).json({ msg: 'unsupported' });
});
auth.get('/user', (req, res) => {
  const token = (req.get('authorization') || '').replace(/^Bearer /, '');
  const entry = Object.values(PASSWORDS).find((e) => e[1] === token);
  if (!entry) return res.status(401).json({ msg: 'invalid' });
  res.json(sessionFor(entry).user);
});
auth.post('/logout', (req, res) => res.status(204).end());
auth.post('/recover', (req, res) => res.json({}));
outer.use('/auth/v1', auth);

outer.get('/storage/v1/object/public/:bucket/{*path}', (req, res) => {
  const key = `${req.params.bucket}/${[].concat(req.params.path).join('/')}`;
  const obj = fake.state.objects.get(key);
  if (!obj) return res.status(404).end();
  res.set('Access-Control-Allow-Origin', '*').type(obj.contentType).send(obj.buffer);
});

const config = { port: PORT, nodeEnv: 'development', corsOrigins: ['http://localhost:5173', 'http://localhost:4173'], publicSiteUrl: 'http://localhost:5173' };
outer.use(createApp({ config, supa: fake.supa }));
outer.listen(PORT, '0.0.0.0', () => console.log(`[harness] API + Auth falsos en ${BASE} · admin@example.com / harness-admin-pass`));
