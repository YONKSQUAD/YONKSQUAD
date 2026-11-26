import { unwrap, notFound, badRequest } from '../lib/http.js';
import { parseSpotifyUrl, buildEmbedUrl } from '../../../shared/spotify.js';
import { attachMedia } from './media.service.js';

/** Construye el embed SOLO desde tipo + id validados. */
export function withEmbed(item) {
  return {
    ...item,
    embed_url: item.spotify_type && item.spotify_id ? buildEmbedUrl(item.spotify_type, item.spotify_id) : null,
  };
}

export async function listPublicMusic(db) {
  const rows = unwrap(
    await db.from('music_items').select('id, title, subtitle, collection, note, cover_id, spotify_url, spotify_type, spotify_id, is_featured, sort_order').eq('is_visible', true).order('sort_order', { ascending: true }),
    'listPublicMusic'
  );
  const visible = rows.filter((r) => r.spotify_url);
  await attachMedia(db, visible, { cover_id: 'cover' });
  return visible.map(withEmbed);
}

export async function listAdminMusic(db) {
  const rows = unwrap(await db.from('music_items').select('*').order('sort_order', { ascending: true }), 'listAdminMusic');
  await attachMedia(db, rows, { cover_id: 'cover' });
  return rows.map(withEmbed);
}

/** Convierte el campo spotify_url del formulario en columnas validadas. */
export function spotifyColumns(rawUrl) {
  if (rawUrl === null || rawUrl === undefined || rawUrl === '') return { spotify_url: null, spotify_type: null, spotify_id: null };
  const parsed = parseSpotifyUrl(rawUrl);
  if (!parsed.ok) throw badRequest(parsed.error, { fields: { spotify_url: parsed.error } });
  return { spotify_url: parsed.url, spotify_type: parsed.type, spotify_id: parsed.id };
}

function toRow(input) {
  const { spotify_url, ...rest } = input;
  const row = { ...rest };
  if (spotify_url !== undefined) Object.assign(row, spotifyColumns(spotify_url));
  return row;
}

function checkVisible(row, current) {
  const url = 'spotify_url' in row ? row.spotify_url : current?.spotify_url;
  const visible = 'is_visible' in row ? row.is_visible : current?.is_visible;
  if (visible && !url) throw badRequest('Para mostrar este elemento en la web primero pega un enlace de Spotify válido.', { fields: { spotify_url: 'Falta el enlace.' } });
}

export async function createMusic(db, input) {
  const row = toRow(input);
  checkVisible(row);
  if (row.sort_order === undefined) {
    const last = unwrap(await db.from('music_items').select('sort_order').order('sort_order', { ascending: false }).limit(1), 'lastOrder');
    row.sort_order = (last[0]?.sort_order ?? 0) + 1;
  }
  return withEmbed(unwrap(await db.from('music_items').insert(row).select('*').single(), 'createMusic'));
}

export async function updateMusic(db, id, input) {
  const current = unwrap(await db.from('music_items').select('*').eq('id', id).maybeSingle(), 'getMusic');
  if (!current) throw notFound('El elemento musical no existe.');
  const row = toRow(input);
  checkVisible(row, current);
  return withEmbed(unwrap(await db.from('music_items').update(row).eq('id', id).select('*').single(), 'updateMusic'));
}

export async function reorderMusic(db, ids) {
  for (let i = 0; i < ids.length; i++) {
    unwrap(await db.from('music_items').update({ sort_order: i + 1 }).eq('id', ids[i]), 'reorderMusic');
  }
  return listAdminMusic(db);
}

export async function deleteMusic(db, id) {
  const rows = unwrap(await db.from('music_items').delete().eq('id', id).select('id'), 'deleteMusic');
  if (!rows?.length) throw notFound('El elemento musical no existe.');
  return { id };
}
