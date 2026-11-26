import { HttpError } from '../lib/http.js';

/**
 * Verifica en CADA petición protegida:
 *  1. Que haya un JWT válido emitido por Supabase Auth.
 *  2. Que el usuario tenga fila en admin_users (vía la función is_admin(), con RLS).
 * Deja en req.db un cliente con la identidad del usuario: RLS sigue aplicando.
 */
export function requireAdmin(supa) {
  return async (req, _res, next) => {
    try {
      const header = req.get('authorization') || '';
      const match = /^Bearer\s+(.+)$/i.exec(header);
      if (!match) throw new HttpError(401, 'unauthorized', 'Inicia sesión para continuar.');
      const token = match[1].trim();

      const user = await supa.getUser(token);
      if (!user) throw new HttpError(401, 'unauthorized', 'Tu sesión expiró o no es válida. Vuelve a iniciar sesión.');

      const db = supa.userClient(token);
      const { data: isAdmin, error } = await db.rpc('is_admin');
      if (error) throw new HttpError(502, 'auth_check_failed', 'No se pudo comprobar tu permiso de administrador.');
      if (isAdmin !== true) throw new HttpError(403, 'forbidden', 'Tu cuenta no tiene permiso de administrador.');

      req.user = user;
      req.db = db;
      next();
    } catch (err) {
      next(err);
    }
  };
}
