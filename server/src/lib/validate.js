import { z } from 'zod';
import { badRequest } from './http.js';
import { SLUG_RE, isValidTimeZone } from '../../../shared/datetime.js';

export { z };

const emptyToNull = (v) => (typeof v === 'string' && v.trim() === '' ? null : v);

export const httpsUrl = z.preprocess(
  emptyToNull,
  z
    .string()
    .trim()
    .max(500)
    .refine((v) => {
      try {
        const u = new URL(v);
        return u.protocol === 'https:' && !u.username && !u.password;
      } catch {
        return false;
      }
    }, 'Debe ser un enlace completo que empiece por https://')
    .nullable()
);

export const slug = z.string().trim().toLowerCase().max(80).regex(SLUG_RE, 'Solo minúsculas, números y guiones (ej. mi-evento).');
export const optionalSlug = z.preprocess(emptyToNull, slug.nullable()).optional();
export const uuid = z.uuid('Identificador no válido.');
export const optionalUuid = z.preprocess(emptyToNull, uuid.nullable()).optional();
export const timezone = z.string().refine(isValidTimeZone, 'Zona horaria no válida (ej. America/Mexico_City).');
export const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Color en formato #RRGGBB.');

export const pagination = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export function parse(schema, input, what = 'datos') {
  const result = schema.safeParse(input ?? {});
  if (!result.success) {
    const fields = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join('.') || '_';
      if (!fields[key]) fields[key] = issue.message;
    }
    throw badRequest(`Revisa los ${what}: hay campos con errores.`, { fields });
  }
  return result.data;
}
