import { z, httpsUrl, optionalSlug, optionalUuid, timezone, hexColor } from '../lib/validate.js';
import { localToUtcISO } from '../../../shared/datetime.js';

const editorial = z.enum(['draft', 'published']);
const isoDate = z.preprocess((v) => (v === '' ? null : v), z.iso.datetime({ offset: true, message: 'Fecha no válida.' }).nullable());

export const eventInput = z
  .object({
    title: z.string().trim().min(1, 'Escribe un título.').max(140),
    slug: optionalSlug,
    description: z.string().max(20000).default(''),
    poster_id: optionalUuid,
    starts_at_local: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, 'Indica fecha y hora.'),
    timezone,
    city: z.string().trim().max(120).default(''),
    venue: z.string().trim().max(160).default(''),
    location_url: httpsUrl.optional(),
    ticket_url: httpsUrl.optional(),
    status: z.enum(['upcoming', 'sold_out', 'cancelled', 'finished']).default('upcoming'),
    is_featured: z.boolean().default(false),
    editorial_status: editorial.default('draft'),
  })
  .transform((v, ctx) => {
    const starts_at = localToUtcISO(v.starts_at_local, v.timezone);
    if (!starts_at) {
      ctx.addIssue({ code: 'custom', path: ['starts_at_local'], message: 'Fecha u hora no válidas en esa zona horaria.' });
      return z.NEVER;
    }
    const { starts_at_local, ...rest } = v;
    return { ...rest, starts_at };
  });

export const eventPatch = z.object({
  is_featured: z.boolean().optional(),
  status: z.enum(['upcoming', 'sold_out', 'cancelled', 'finished']).optional(),
  editorial_status: editorial.optional(),
}).refine((v) => Object.keys(v).length > 0, 'Nada que actualizar.');

export const postInput = z.object({
  title: z.string().trim().min(1, 'Escribe un título.').max(160),
  slug: optionalSlug,
  excerpt: z.string().trim().max(400).default(''),
  content: z.string().max(100000).default(''),
  cover_id: optionalUuid,
  tags: z.array(z.string().trim().max(30).regex(/^[\p{L}\p{N} _-]*$/u, 'Etiqueta con caracteres no válidos.')).max(12).default([]),
  is_featured: z.boolean().default(false),
  editorial_status: editorial.default('draft'),
  published_at: isoDate.optional(),
});

export const postPatch = z.object({
  is_featured: z.boolean().optional(),
  editorial_status: editorial.optional(),
}).refine((v) => Object.keys(v).length > 0, 'Nada que actualizar.');

const musicFields = {
  spotify_url: z.preprocess((v) => (v === '' ? null : v), z.string().max(500).nullable()),
  title: z.string().trim().max(140),
  subtitle: z.string().trim().max(140),
  collection: z.string().trim().max(60),
  note: z.string().trim().max(400),
  cover_id: z.preprocess((v) => (v === '' ? null : v), z.uuid().nullable()),
  is_visible: z.boolean(),
  is_featured: z.boolean(),
};
// Sin .default() en el parche: los campos ausentes no se tocan.
export const musicPatch = z.object(musicFields).partial().refine((v) => Object.keys(v).length > 0, 'Nada que actualizar.');
export const musicInput = z.object({
  ...musicFields,
  spotify_url: musicFields.spotify_url.optional(),
  cover_id: musicFields.cover_id.optional(),
  title: musicFields.title.default(''),
  subtitle: musicFields.subtitle.default(''),
  collection: musicFields.collection.default(''),
  note: musicFields.note.default(''),
  is_visible: musicFields.is_visible.default(false),
  is_featured: musicFields.is_featured.default(false),
});
export const reorderInput = z.object({ ids: z.array(z.uuid()).min(1).max(500) });
export const spotifyCheck = z.object({ url: z.string().max(600) });

const social = z.object({ label: z.string().trim().min(1).max(40), url: httpsUrl.refine((v) => v !== null, 'Falta el enlace.') });

export const settingsInput = z
  .object({
    artist_name: z.string().trim().min(1, 'El nombre no puede quedar vacío.').max(80),
    tagline: z.string().trim().max(160),
    welcome_title: z.string().trim().max(120),
    welcome_text: z.string().trim().max(2000),
    bio: z.string().max(10000),
    contact_email: z.preprocess((v) => (v === '' ? null : v), z.email('Correo no válido.').nullable()),
    collab_url: httpsUrl,
    socials: z.array(social).max(12),
    hero_image_id: optionalUuid,
    photo_id: optionalUuid,
    logo_id: optionalUuid,
    press_kit_id: optionalUuid,
    background_image_id: optionalUuid,
    accent_primary: hexColor,
    accent_secondary: hexColor,
    accent_tertiary: hexColor,
    background_style: z.enum(['noise', 'grid', 'stars', 'image']),
    default_timezone: timezone,
    sections: z.object({ events: z.boolean(), blog: z.boolean(), music: z.boolean(), about: z.boolean(), contact: z.boolean() }),
  })
  .partial();

export const privateSettingsInput = z.object({ admin_notes: z.string().max(5000) });
export const mediaPatch = z.object({ alt_text: z.string().trim().max(300) });
export const idParam = z.object({ id: z.uuid('Identificador no válido.') });
export const slugParam = z.object({ slug: z.string().trim().toLowerCase().max(80).regex(/^[a-z0-9-]+$/, 'Slug no válido.') });
