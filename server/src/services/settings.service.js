import { unwrap } from '../lib/http.js';
import { attachMedia } from './media.service.js';

const MEDIA = {
  hero_image_id: 'hero_image',
  photo_id: 'photo',
  logo_id: 'logo',
  press_kit_id: 'press_kit',
  background_image_id: 'background_image',
};

export async function getSettings(db) {
  const row = unwrap(await db.from('site_settings').select('*').eq('id', 1).single(), 'getSettings');
  return attachMedia(db, row, MEDIA);
}

export async function updateSettings(db, input) {
  const row = unwrap(await db.from('site_settings').update(input).eq('id', 1).select('*').single(), 'updateSettings');
  return attachMedia(db, row, MEDIA);
}

export async function getPrivateSettings(db) {
  return unwrap(await db.from('private_settings').select('*').eq('id', 1).single(), 'getPrivateSettings');
}

export async function updatePrivateSettings(db, input) {
  return unwrap(await db.from('private_settings').update(input).eq('id', 1).select('*').single(), 'updatePrivateSettings');
}
