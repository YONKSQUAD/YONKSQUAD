import { createClient } from '@supabase/supabase-js';

/**
 * Fábrica de clientes de Supabase.
 * - publicClient(): clave anon, sin sesión → RLS de visitante.
 * - userClient(token): clave anon + JWT del usuario → RLS con su identidad (uno por petición).
 * - getUser(token): verifica el JWT contra Supabase Auth.
 * No se usa service_role en la API.
 */
export function createSupabaseFactory({ supabaseUrl, supabaseAnonKey }) {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Faltan SUPABASE_URL y/o SUPABASE_ANON_KEY en el entorno del servidor.');
  }
  const opts = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
  const publicSingleton = createClient(supabaseUrl, supabaseAnonKey, opts);
  return {
    publicClient: () => publicSingleton,
    userClient: (token) =>
      createClient(supabaseUrl, supabaseAnonKey, {
        ...opts,
        global: { headers: { Authorization: `Bearer ${token}` } },
      }),
    async getUser(token) {
      const { data, error } = await publicSingleton.auth.getUser(token);
      if (error || !data?.user) return null;
      return { id: data.user.id, email: data.user.email };
    },
  };
}
