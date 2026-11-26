import { Navigate, NavLink, Outlet, useLocation, Link } from 'react-router-dom';
import BrowserFrame from '../components/BrowserFrame.jsx';
import Taskbar from '../components/Taskbar.jsx';
import PixelIcon from '../components/PixelIcon.jsx';
import Window from '../components/Window.jsx';
import { Loading, ErrorBox, Notice } from '../components/Status.jsx';
import { DotFlower } from '../components/Decor.jsx';
import { useAuth } from '../lib/auth.jsx';
import { useSite } from '../lib/site.jsx';
import { LogoSticker } from '../pages/PublicLayout.jsx';

export const ADMIN_NAV = [
  { to: '/admin', label: 'Resumen', icon: 'computer', end: true },
  { to: '/admin/eventos', label: 'Eventos', icon: 'calendar' },
  { to: '/admin/publicaciones', label: 'Publicaciones', icon: 'notebook' },
  { to: '/admin/musica', label: 'Música / Spotify', icon: 'cd' },
  { to: '/admin/multimedia', label: 'Multimedia', icon: 'image' },
  { to: '/admin/apariencia', label: 'Apariencia', icon: 'star' },
  { to: '/admin/configuracion', label: 'Configuración', icon: 'gear' },
];

export function AdminShell({ children, header }) {
  const { exeName } = useSite();
  const loc = useLocation();
  const current = [...ADMIN_NAV].reverse().find((n) => (n.end ? loc.pathname === n.to : loc.pathname.startsWith(n.to)));
  const title = `${exeName} — Panel de control`;
  return (
    <div className="desktop admin-desktop">
      <a href="#admin-main" className="skip-link">Saltar al contenido</a>
      <div className="desktop-decor" aria-hidden="true"><DotFlower className="f1" /><DotFlower className="f3" /></div>
      <BrowserFrame title={title} statusText={`C:\\WINDOWS\\control\\${current ? current.label.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]+/g, '_') : 'acceso'}`} header={header}>
        {children}
      </BrowserFrame>
      <Taskbar links={[...ADMIN_NAV.map((n) => ({ to: n.to, label: n.label, icon: n.icon })), { to: '/', label: 'Ver sitio público', icon: 'home' }]} windows={[{ id: 'browser', label: title, icon: 'gear' }]} />
    </div>
  );
}

export default function AdminLayout() {
  const { status, user, signOut, retry } = useAuth();
  const { settings, exeName } = useSite();
  const loc = useLocation();

  if (status === 'unconfigured') {
    return (
      <AdminShell>
        <div className="admin-center">
          <Window title="Configuración pendiente">
            <Notice type="error">Faltan <code>VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_ANON_KEY</code> en el frontend. Revisa el README.</Notice>
          </Window>
        </div>
      </AdminShell>
    );
  }
  if (status === 'loading') return <AdminShell><Loading label="Comprobando permisos con el servidor…" /></AdminShell>;
  if (status === 'signedOut' || status === 'recovery') return <Navigate to="/admin/login" replace state={{ from: loc.pathname + loc.search }} />;
  if (status === 'error') return <AdminShell><div className="admin-center"><Window title="Error"><ErrorBox error={{ message: 'No se pudo comprobar tu sesión con el servidor.' }} onRetry={retry} /></Window></div></AdminShell>;
  if (status === 'notAdmin') {
    return (
      <AdminShell>
        <div className="admin-center">
          <Window title="Acceso denegado" icon={<PixelIcon name="warning" size={14} />}>
            <p>Tu cuenta inició sesión, pero <strong>no tiene permiso de administrador</strong>. Pide a quien administra el sitio que te añada.</p>
            <button type="button" className="btn" onClick={signOut}>Cerrar sesión</button>
          </Window>
        </div>
      </AdminShell>
    );
  }

  const header = (
    <header className="admin-header">
      <LogoSticker settings={settings} exeName={exeName} />
      {(settings?.hero_image || settings?.photo) && <img className="admin-header-photo photocopy" src={(settings.hero_image || settings.photo).public_url} alt="" />}
      <div className="admin-user">
        <span>Hola, <strong>admin</strong><small className="hide-mobile"> ({user?.email})</small></span>
        <button type="button" className="btn" onClick={signOut}>Cerrar sesión</button>
      </div>
    </header>
  );

  return (
    <AdminShell header={header}>
      <div className="admin-grid">
        <nav className="admin-side" aria-label="Panel de control">
          <ul>
            {ADMIN_NAV.map((n) => (
              <li key={n.to}><NavLink to={n.to} end={n.end} className="admin-link"><PixelIcon name={n.icon} size={24} /> <span>{n.label}</span></NavLink></li>
            ))}
            <li><Link to="/" className="admin-link" target="_blank" rel="noopener"><PixelIcon name="home" size={24} /> <span>Ver sitio ↗</span></Link></li>
          </ul>
        </nav>
        <main id="admin-main" className="admin-main" tabIndex={-1}><Outlet /></main>
      </div>
    </AdminShell>
  );
}

export function AdminTitle({ crumb, children }) {
  return (
    <header className="admin-title">
      <p className="crumbs"><Link to="/admin">Panel de control</Link>{crumb && <> / {crumb}</>}</p>
      <h1 className="mega admin-mega">{children}</h1>
    </header>
  );
}

export function StatCard({ icon, value, label, to }) {
  const inner = <><PixelIcon name={icon} size={36} /><strong>{value}</strong> <span>{label}</span></>;
  return to ? <Link className="stat-card" to={to}>{inner}</Link> : <div className="stat-card">{inner}</div>;
}
