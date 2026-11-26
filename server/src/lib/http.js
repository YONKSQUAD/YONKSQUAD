export class HttpError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (message, details) => new HttpError(400, 'bad_request', message, details);
export const notFound = (message = 'No encontrado.') => new HttpError(404, 'not_found', message);
export const conflict = (message, details) => new HttpError(409, 'conflict', message, details);

/** Convierte errores de PostgREST/Postgres en HttpError legibles. */
export function fromDbError(error, context = '') {
  if (!error) return null;
  if (error instanceof HttpError) return error;
  const code = error.code;
  if (code === '23505') return conflict('Ya existe un elemento con ese slug o valor único.', { field: 'slug' });
  if (code === '23503') return conflict('El elemento está en uso por otro contenido.');
  if (code === '23514') return badRequest('Algún dato no cumple las reglas (formato, longitud o estado).');
  if (code === '42501' || code === 'PGRST301') return new HttpError(403, 'forbidden', 'No tienes permiso para esta operación.');
  if (code === 'PGRST116') return notFound();
  const err = new HttpError(502, 'database_error', 'Error al comunicarse con la base de datos.');
  err.cause = error;
  err.context = context;
  return err;
}

/** Lanza si la respuesta de Supabase trae error y devuelve data. */
export function unwrap({ data, error, count }, context) {
  if (error) throw fromDbError(error, context);
  return count === undefined || count === null ? data : { data, count };
}
