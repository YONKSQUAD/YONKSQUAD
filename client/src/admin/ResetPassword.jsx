import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import Window from '../components/Window.jsx';
import { Notice, Loading } from '../components/Status.jsx';
import { AdminShell } from './AdminLayout.jsx';

/** Destino del enlace de recuperación de Supabase Auth (/admin/restablecer). */
export default function ResetPassword() {
  const { session, status, updatePassword } = useAuth();
  const navigate = useNavigate();
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    if (pw.length < 10) return setMsg({ type: 'error', text: 'Usa al menos 10 caracteres.' });
    if (pw !== pw2) return setMsg({ type: 'error', text: 'Las contraseñas no coinciden.' });
    setBusy(true);
    try {
      await updatePassword(pw);
      navigate('/admin', { replace: true });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell>
      <div className="admin-center">
        <Window title="Nueva contraseña" className="login-window">
          {status === 'loading' ? <Loading /> : !session ? (
            <>
              <Notice type="error">El enlace no es válido o ya expiró.</Notice>
              <Link to="/admin/login" className="btn">Pedir un enlace nuevo</Link>
            </>
          ) : (
            <form onSubmit={submit}>
              {msg && <Notice type={msg.type}>{msg.text}</Notice>}
              <div className="field"><label htmlFor="pw">Nueva contraseña</label><input id="pw" className="input" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></div>
              <div className="field"><label htmlFor="pw2">Repite la contraseña</label><input id="pw2" className="input" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></div>
              <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar contraseña'}</button>
            </form>
          )}
        </Window>
      </div>
    </AdminShell>
  );
}
