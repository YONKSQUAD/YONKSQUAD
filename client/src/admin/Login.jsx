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
  const [showPass, setShowPass] = useState(false);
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
            <div className="pass-wrap">                 
            <input id="password" className="input" type={showPass ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />                 
            <button type="button" className="pass-eye" onClick={() => setShowPass((v) => !v)} aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-pressed={showPass}>                     
            <svg viewBox="0 0 16 16" width="18" height="18" shapeRendering="crispEdges" aria-hidden="true">                     
            <path fill="currentColor" d="M5 4h6v1h2v1h1v1h1v2h-1v1h-1v1h-2v1H5v-1H3v-1H2V9H1V7h1V6h1V5h2zM7 6v1H6v2h1v1h2V9h1V7H9V6z" />                     
            {showPass ? null : <path fill="currentColor" d="M2 1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1H9V9H8V8H7V7H6V6H5V5H4V4H3V3H2z" />}                     
            </svg>                  
            </button>            
            </div>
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
