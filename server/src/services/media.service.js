import { randomUUID } from 'node:crypto';
import { unwrap, badRequest, conflict, notFound, fromDbError } from '../lib/http.js';

export const MEDIA_BUCKET = 'media';
export const MEDIA_PUBLIC_FIELDS = 'id, public_url, alt_text, mime_type, kind, file_name';

export const UPLOAD_RULES = {
  'image/jpeg': { ext: 'jpg', kind: 'image', max: 5 * 1024 * 1024 },
  'image/png': { ext: 'png', kind: 'image', max: 5 * 1024 * 1024 },
  'image/webp': { ext: 'webp', kind: 'image', max: 5 * 1024 * 1024 },
  'image/gif': { ext: 'gif', kind: 'image', max: 5 * 1024 * 1024 },
  'image/avif': { ext: 'avif', kind: 'image', max: 5 * 1024 * 1024 },
  'application/pdf': { ext: 'pdf', kind: 'document', max: 10 * 1024 * 1024 },
};

/** Detecta el tipo real por los primeros bytes (no confiamos en la extensión). */
export function sniffMime(buf) {
  if (!buf || buf.length < 12) return null;
  const hex = buf.subarray(0, 12).toString('hex');
  const ascii = buf.subarray(0, 12).toString('latin1');
  if (hex.startsWith('ffd8ff')) return 'image/jpeg';
  if (hex.startsWith('89504e470d0a1a0a')) return 'image/png';
  if (ascii.startsWith('GIF87a') || ascii.startsWith('GIF89a')) return 'image/gif';
  if (ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP') return 'image/webp';
  if (ascii.slice(4, 12) === 'ftypavif' || ascii.slice(4, 12) === 'ftypavis') return 'image/avif';
  if (ascii.startsWith('%PDF-')) return 'application/pdf';
  return null;
}

export function validateUpload(file) {
  if (!file) throw badRequest('Selecciona un archivo.');
  const real = sniffMime(file.buffer);
  const rule = real && UPLOAD_RULES[real];
  if (!rule) throw badRequest('Formato no admitido. Usa JPG, PNG, WEBP, GIF, AVIF o PDF.');
  if (file.size > rule.max) {
    throw badRequest(`El archivo pesa ${(file.size / 1048576).toFixed(1)} MB. Máximo ${rule.max / 1048576} MB para este formato.`);
  }
  return { mime: real, ...rule };
}

/** Añade los objetos de media referenciados (poster_id → poster, etc.) a cada fila. */
export async function attachMedia(db, rows, fieldMap) {
  const list = Array.isArray(rows) ? rows : rows ? [rows] : [];
  const ids = new Set();
  for (const row of list) for (const col of Object.keys(fieldMap)) if (row[col]) ids.add(row[col]);
  let byId = new Map();
  if (ids.size) {
    const data = unwrap(await db.from('media_assets').select(MEDIA_PUBLIC_FIELDS).in('id', [...ids]), 'attachMedia');
    byId = new Map(data.map((m) => [m.id, m]));
  }
  for (const row of list) for (const [col, alias] of Object.entries(fieldMap)) row[alias] = row[col] ? byId.get(row[col]) || null : null;
  return rows;
}

export async function listMedia(db, { page, limit, kind }) {
  let q = db.from('media_assets').select('*', { count: 'exact' }).order('created_at', { ascending: false });
  if (kind) q = q.eq('kind', kind);
  const from = (page - 1) * limit;
  return unwrap(await q.range(from, from + limit - 1), 'listMedia');
}

export async function uploadMedia(db, userId, file, altText) {
  const rule = validateUpload(file);
  const now = new Date();
  const path = `${rule.kind}s/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}/${randomUUID()}.${rule.ext}`;
  const storage = db.storage.from(MEDIA_BUCKET);
  const { error: upErr } = await storage.upload(path, file.buffer, { contentType: rule.mime, upsert: false, cacheControl: '31536000' });
  if (upErr) throw fromDbError({ code: upErr.statusCode === '403' ? '42501' : 'storage', ...upErr }, 'storage.upload');
  const { data: urlData } = storage.getPublicUrl(path);
  const safeName = String(file.originalname || 'archivo').replace(/[^\w.\- ]+/g, '_').slice(0, 120);
  const { data, error } = await db
    .from('media_assets')
    .insert({
      bucket: MEDIA_BUCKET,
      path,
      public_url: urlData.publicUrl,
      file_name: safeName,
      mime_type: rule.mime,
      size_bytes: file.size,
      alt_text: (altText || '').slice(0, 300),
      kind: rule.kind,
      uploaded_by: userId,
    })
    .select('*')
    .single();
  if (error) {
    await storage.remove([path]); // no dejar archivos huérfanos
    throw fromDbError(error, 'media.insert');
  }
  return data;
}

export async function updateMedia(db, id, { alt_text }) {
  return unwrap(await db.from('media_assets').update({ alt_text }).eq('id', id).select('*').single(), 'updateMedia');
}

export async function mediaUsage(db, id) {
  return unwrap(await db.rpc('media_usage', { asset: id }), 'mediaUsage') || [];
}

export async function deleteMedia(db, id) {
  const asset = unwrap(await db.from('media_assets').select('*').eq('id', id).maybeSingle(), 'getMedia');
  if (!asset) throw notFound('El archivo no existe.');
  const usage = await mediaUsage(db, id);
  if (usage.length) {
    throw conflict('Este archivo se está usando. Quítalo de esos contenidos antes de eliminarlo.', { usage });
  }
  unwrap(await db.from('media_assets').delete().eq('id', id), 'deleteMedia');
  const { error } = await db.storage.from(MEDIA_BUCKET).remove([asset.path]);
  if (error) console.warn('[media] registro eliminado pero no el objeto de Storage:', asset.path, error.message);
  return { id };
}
