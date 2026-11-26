import { unwrap, notFound, conflict } from '../lib/http.js';
import { attachMedia } from './media.service.js';
import { slugify } from '../../../shared/datetime.js';

const MEDIA = { poster_id: 'poster' };
// Un evento sigue en "próximos" hasta 6 h después de su inicio.
const GRACE_MS = 6 * 3600 * 1000;

export async function listPublicEvents(db, { scope = 'upcoming', page = 1, limit = 12, now = new Date() }) {
  const cutoff = new Date(now.getTime() - GRACE_MS).toISOString();
  let q = db.from('events').select('*', { count: 'exact' }).eq('editorial_status', 'published');
  if (scope === 'past') {
    q = q.or(`starts_at.lt.${cutoff},status.eq.finished`).order('starts_at', { ascending: false });
  } else {
    q = q.gte('starts_at', cutoff).neq('status', 'finished').order('starts_at', { ascending: true });
  }
  const from = (page - 1) * limit;
  const res = unwrap(await q.range(from, from + limit - 1), 'listPublicEvents');
  await attachMedia(db, res.data, MEDIA);
  return res;
}

export async function getPublicEvent(db, slug) {
  const row = unwrap(await db.from('events').select('*').eq('slug', slug).eq('editorial_status', 'published').maybeSingle(), 'getPublicEvent');
  if (!row) throw notFound('Este evento no existe o no está publicado.');
  return attachMedia(db, row, MEDIA);
}

export async function getFeaturedEvent(db, now = new Date()) {
  const cutoff = new Date(now.getTime() - GRACE_MS).toISOString();
  const base = () => db.from('events').select('*').eq('editorial_status', 'published').gte('starts_at', cutoff).neq('status', 'finished');
  let rows = unwrap(await base().eq('is_featured', true).order('starts_at', { ascending: true }).limit(1), 'featured');
  if (!rows.length) rows = unwrap(await base().order('starts_at', { ascending: true }).limit(1), 'nextEvent');
  return rows[0] ? attachMedia(db, rows[0], MEDIA) : null;
}

// ---------- admin ----------
export async function listAdminEvents(db, { page, limit, q }) {
  let query = db.from('events').select('*', { count: 'exact' }).order('starts_at', { ascending: false });
  if (q) query = query.ilike('title', `%${q.replace(/[%_,()]/g, '')}%`);
  const from = (page - 1) * limit;
  const res = unwrap(await query.range(from, from + limit - 1), 'listAdminEvents');
  await attachMedia(db, res.data, MEDIA);
  return res;
}

export async function getAdminEvent(db, id) {
  const row = unwrap(await db.from('events').select('*').eq('id', id).maybeSingle(), 'getAdminEvent');
  if (!row) throw notFound('El evento no existe.');
  return attachMedia(db, row, MEDIA);
}

export async function resolveSlug(db, table, { requested, title, excludeId }) {
  const explicit = Boolean(requested);
  const base = requested || slugify(title) || 'sin-titulo';
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? base : `${base}-${i + 1}`;
    let q = db.from(table).select('id').eq('slug', candidate);
    if (excludeId) q = q.neq('id', excludeId);
    const rows = unwrap(await q.limit(1), 'resolveSlug');
    if (!rows.length) return candidate;
    if (explicit) throw conflict(`El slug "${candidate}" ya está en uso. Elige otro.`, { fields: { slug: 'Slug repetido.' } });
  }
  throw conflict('No se pudo generar un slug único.');
}

function applyPublishing(values, current) {
  if (values.editorial_status === 'published' && !(current?.published_at || values.published_at)) {
    values.published_at = new Date().toISOString();
  }
  return values;
}

export async function createEvent(db, input) {
  const slug = await resolveSlug(db, 'events', { requested: input.slug, title: input.title });
  const values = applyPublishing({ ...input, slug });
  const row = unwrap(await db.from('events').insert(values).select('*').single(), 'createEvent');
  return attachMedia(db, row, MEDIA);
}

export async function updateEvent(db, id, input) {
  const current = await getAdminEvent(db, id);
  const values = { ...input };
  if ('slug' in input || 'title' in input) {
    if (input.slug && input.slug !== current.slug) values.slug = await resolveSlug(db, 'events', { requested: input.slug, excludeId: id });
    else delete values.slug;
  }
  applyPublishing(values, current);
  const row = unwrap(await db.from('events').update(values).eq('id', id).select('*').single(), 'updateEvent');
  return attachMedia(db, row, MEDIA);
}

export async function deleteEvent(db, id) {
  await getAdminEvent(db, id);
  unwrap(await db.from('events').delete().eq('id', id), 'deleteEvent');
  return { id };
}
