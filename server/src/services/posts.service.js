import { unwrap, notFound } from '../lib/http.js';
import { attachMedia } from './media.service.js';
import { resolveSlug } from './events.service.js';

const MEDIA = { cover_id: 'cover' };
const LIST_FIELDS = 'id, title, slug, excerpt, cover_id, tags, is_featured, editorial_status, published_at, created_at, updated_at';

export async function listPublicPosts(db, { page = 1, limit = 12, tag, now = new Date() }) {
  let q = db
    .from('posts')
    .select(LIST_FIELDS, { count: 'exact' })
    .eq('editorial_status', 'published')
    .lte('published_at', now.toISOString())
    .order('published_at', { ascending: false });
  if (tag) q = q.contains('tags', [tag]);
  const from = (page - 1) * limit;
  const res = unwrap(await q.range(from, from + limit - 1), 'listPublicPosts');
  await attachMedia(db, res.data, MEDIA);
  return res;
}

export async function getPublicPost(db, slug, now = new Date()) {
  const row = unwrap(
    await db.from('posts').select('*').eq('slug', slug).eq('editorial_status', 'published').lte('published_at', now.toISOString()).maybeSingle(),
    'getPublicPost'
  );
  if (!row) throw notFound('Esta entrada del diario no existe o no está publicada.');
  return attachMedia(db, row, MEDIA);
}

export async function listAdminPosts(db, { page, limit, q }) {
  let query = db.from('posts').select(LIST_FIELDS, { count: 'exact' }).order('created_at', { ascending: false });
  if (q) query = query.ilike('title', `%${q.replace(/[%_,()]/g, '')}%`);
  const from = (page - 1) * limit;
  const res = unwrap(await query.range(from, from + limit - 1), 'listAdminPosts');
  await attachMedia(db, res.data, MEDIA);
  return res;
}

export async function getAdminPost(db, id) {
  const row = unwrap(await db.from('posts').select('*').eq('id', id).maybeSingle(), 'getAdminPost');
  if (!row) throw notFound('La publicación no existe.');
  return attachMedia(db, row, MEDIA);
}

function normalize(values, current) {
  if (values.tags) values.tags = [...new Set(values.tags.map((t) => t.trim().toLowerCase()).filter(Boolean))].slice(0, 12);
  if (values.editorial_status === 'published' && !(values.published_at || current?.published_at)) {
    values.published_at = new Date().toISOString();
  }
  return values;
}

export async function createPost(db, input) {
  const slug = await resolveSlug(db, 'posts', { requested: input.slug, title: input.title });
  const row = unwrap(await db.from('posts').insert(normalize({ ...input, slug })).select('*').single(), 'createPost');
  return attachMedia(db, row, MEDIA);
}

export async function updatePost(db, id, input) {
  const current = await getAdminPost(db, id);
  const values = { ...input };
  if (input.slug && input.slug !== current.slug) values.slug = await resolveSlug(db, 'posts', { requested: input.slug, excludeId: id });
  else delete values.slug;
  const row = unwrap(await db.from('posts').update(normalize(values, current)).eq('id', id).select('*').single(), 'updatePost');
  return attachMedia(db, row, MEDIA);
}

export async function deletePost(db, id) {
  await getAdminPost(db, id);
  unwrap(await db.from('posts').delete().eq('id', id), 'deletePost');
  return { id };
}
