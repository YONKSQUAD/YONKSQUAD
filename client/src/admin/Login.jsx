import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { usePageMeta } from '../lib/meta.js';
import Window from '../components/Window.jsx';
import PixelIcon from '../components/PixelIcon.jsx';
import { Notice } from '../components/Status.jsx';
import { AdminShell } from './AdminLayout.jsx';

export default function Login() {
  const { status, signIn, requestReset } = useAuth();
  const loc = useLocation();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  usePageMeta({ title: 'Iniciar sesión' });

  if (status === 'admin') return <Navigate to={loc.state?.from || '/admin'} replace />;
  if (status === 'recovery') return <Navigate to="/admin/restablecer" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      if (mode === 'login') {
        await signIn(email.trim(), password);
        navigate(loc.state?.from || '/admin', { replace: true });
      } else {
        await requestReset(email.trim());
        setMsg({ type: 'success', text: 'Si el correo existe, te enviamos un enlace para crear una nueva contraseña.' });
      }
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell>
      <div className="admin-center">
        <Window title={mode === 'login' ? 'Iniciar sesión en el Panel de control' : 'Recuperar contraseña'} icon={<PixelIcon name="computer" size={14} />} className="login-window">
          <div className="login-body">
            <PixelIcon name="computer" size={64} />
            <form onSubmit={submit} noValidate>
              {status === 'unconfigured' && <Notice type="error">Supabase no está configurado en el frontend (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).</Notice>}
              {status === 'notAdmin' && <Notice type="error">Esta cuenta no tiene permiso de administrador.</Notice>}
              {msg && <Notice type={msg.type}>{msg.text}</Notice>}
              <div className="field">
                <label htmlFor="email">Correo</label>
                <input id="email" className="input" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              {mode === 'login' && (
                <div className="field">
                  <label htmlFor="password">Contraseña</label>
                  <input id="password" className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>
              )}
              <div className="btn-row">
                <button type="submit" className="btn btn-primary" disabled={busy || !email || (mode === 'login' && !password) || status === 'unconfigured'}>
                  {busy ? 'Un momento…' : mode === 'login' ? 'Aceptar' : 'Enviar enlace'}
                </button>
                <button type="button" className="btn" onClick={() => { setMode(mode === 'login' ? 'reset' : 'login'); setMsg(null); }}>
                  {mode === 'login' ? '¿Olvidaste tu contraseña?' : 'Volver'}
                </button>
              </div>
              <p className="hint mt-sm">No hay registro público. Las cuentas de administrador se crean desde Supabase (ver README).</p>
            </form>
          </div>
        </Window>
      </div>
    </AdminShell>
  );
}
