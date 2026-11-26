import multer from 'multer';
import { HttpError } from '../lib/http.js';

export function notFoundHandler(req, res) {
  res.status(404).json({ error: { code: 'not_found', message: `Ruta no encontrada: ${req.method} ${req.path}` } });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  let status = 500;
  let body = { code: 'internal_error', message: 'Error interno del servidor.' };

  if (err instanceof HttpError) {
    status = err.status;
    body = { code: err.code, message: err.message, ...(err.details ? { details: err.details } : {}) };
  } else if (err instanceof multer.MulterError) {
    status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    body = {
      code: 'upload_error',
      message: err.code === 'LIMIT_FILE_SIZE' ? 'El archivo supera el tamaño máximo (10 MB).' : 'No se pudo procesar el archivo.',
    };
  } else if (err?.type === 'entity.too.large') {
    status = 413;
    body = { code: 'payload_too_large', message: 'La petición es demasiado grande.' };
  } else if (err?.type === 'entity.parse.failed') {
    status = 400;
    body = { code: 'bad_json', message: 'El cuerpo de la petición no es JSON válido.' };
  } else if (err?.message === 'cors_denied') {
    status = 403;
    body = { code: 'cors_denied', message: 'Origen no permitido.' };
  }

  if (status >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('[api]', req.method, req.path, err?.context || '', err?.cause || err);
  }
  res.status(status).json({ error: body });
}
