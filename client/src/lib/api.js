// Cliente HTTP de la API. VITE_API_URL apunta al Web Service de Render.
const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, '');
export const API_URL = BASE;

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.error?.message || `Error ${status}`);
    this.status = status;
    this.code = body?.error?.code;
    this.details = body?.error?.details;
    this.fields = body?.error?.details?.fields || {};
  }
}

let tokenGetter = async () => null;
/** El AuthProvider registra cómo obtener el token actual de Supabase. */
export function setTokenGetter(fn) { tokenGetter = fn; }

export async function apiFetch(path, { method = 'GET', body, auth = false, signal, form } = {}) {
  const headers = {};
  if (auth) {
    const token = await tokenGetter();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  let payload;
  if (form) payload = form;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(`${BASE}${path}`, { method, headers, body: payload, signal });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError(0, { error: { code: 'network', message: 'No hay conexión con el servidor. Revisa tu internet o inténtalo en un momento.' } });
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, json);
  return json;
}

export const api = {
  get: (p, o) => apiFetch(p, o),
  admin: {
    get: (p, o) => apiFetch(`/api/admin${p}`, { ...o, auth: true }),
    post: (p, body) => apiFetch(`/api/admin${p}`, { method: 'POST', body, auth: true }),
    put: (p, body) => apiFetch(`/api/admin${p}`, { method: 'PUT', body, auth: true }),
    patch: (p, body) => apiFetch(`/api/admin${p}`, { method: 'PATCH', body, auth: true }),
    del: (p) => apiFetch(`/api/admin${p}`, { method: 'DELETE', auth: true }),
    upload: (file, alt = '') => {
      const form = new FormData();
      form.append('alt_text', alt);
      form.append('file', file);
      return apiFetch('/api/admin/media', { method: 'POST', form, auth: true });
    },
  },
};

/** URL de vista previa social (servida por la API con metadatos OG). */
export const shareUrl = (kind, slug) => `${BASE}/share/${kind}/${encodeURIComponent(slug)}`;
