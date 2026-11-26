import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase, supabaseConfigured } from './supabase.js';
import { api, setTokenGetter } from './api.js';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

/**
 * status:
 *  loading | unconfigured | signedOut | notAdmin | admin | recovery
 * El permiso de admin lo confirma SIEMPRE el servidor (/api/admin/me).
 * Nada en el navegador concede permisos.
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined); // undefined = aún comprobando
  const [status, setStatus] = useState(supabaseConfigured ? 'loading' : 'unconfigured');
  const [user, setUser] = useState(null);

  useEffect(() => {
    if (!supabase) return undefined;
    setTokenGetter(async () => (await supabase.auth.getSession()).data.session?.access_token || null);
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'PASSWORD_RECOVERY') setStatus('recovery');
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const verify = useCallback(async () => {
    try {
      const { data } = await api.admin.get('/me');
      setUser(data);
      setStatus((s) => (s === 'recovery' ? s : 'admin'));
    } catch (err) {
      setUser(null);
      setStatus((s) => (s === 'recovery' ? s : err.status === 403 ? 'notAdmin' : err.status === 401 ? 'signedOut' : 'error'));
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;
    if (session === null) {
      setStatus((s) => (s === 'loading' || s === 'admin' || s === 'notAdmin' || s === 'error' ? 'signedOut' : s));
      setUser(null);
      return;
    }
    if (session) verify();
  }, [session, verify]);

  const signIn = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Correo o contraseña incorrectos.' : error.message);
  };
  const signOut = async () => {
    await supabase.auth.signOut();
    setStatus('signedOut');
  };
  const requestReset = async (email) => {
    const redirectTo = `${window.location.origin}/admin/restablecer`;
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) throw new Error(error.message);
  };
  const updatePassword = async (password) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw new Error(error.message);
    setStatus('loading');
    await verify();
  };

  return (
    <AuthCtx.Provider value={{ session, status, user, signIn, signOut, requestReset, updatePassword, retry: verify }}>
      {children}
    </AuthCtx.Provider>
  );
}
