import { NavLink, Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import BrowserFrame from '../components/BrowserFrame.jsx';
import Taskbar from '../components/Taskbar.jsx';
import PixelIcon from '../components/PixelIcon.jsx';
import Window from '../components/Window.jsx';
import { ErrorBox, Loading } from '../components/Status.jsx';
import { DotFlower, ScribbleStar, Bolt } from '../components/Decor.jsx';
import { useSite } from '../lib/site.jsx';
import { useWindows } from '../windows/WindowManager.jsx';
import { PersistentPlayer, usePlayer } from '../player/PlayerProvider.jsx';
import { SECTIONS, sectionFor } from './sections.js';

export function LogoSticker({ settings, exeName }) {
  return (
    <Link to="/" className="logo-sticker" aria-label={`${settings?.artist_name || 'Artista'}: ir a inicio`}>
      {settings?.logo?.public_url ? (
        <img src={settings.logo.public_url} alt={settings.logo.alt_text || settings.artist_name} />
      ) : (
        <span className={`logo-text ${exeName.length > 14 ? 'is-long' : ''}`}><Bolt className="logo-bolt" /> <span>{exeName.replace(/_/g, '_\u200b')}</span></span>
      )}
    </Link>
  );
}

function Collage({ settings }) {
  const img = settings?.photo || settings?.hero_image;
  return (
    <figure className="side-collage" aria-label={img ? undefined : 'Espacio para foto del artista'}>
      <span className="tape" style={{ top: -10, left: 18, transform: 'rotate(-6deg)' }} />
      {img ? (
        <img className="photocopy" src={img.public_url} alt={img.alt_text || `Foto de ${settings.artist_name}`} />
      ) : (
        <div className="photo-placeholder" aria-hidden="true"><span>TU FOTO<br />AQUÍ</span></div>
      )}
      <ScribbleStar className="collage-star" />
      <span className="eq-deco" aria-hidden="true" title="decorativo"><i /><i /><i /><i /><i /></span>
    </figure>
  );
}

export default function PublicLayout() {
  const { settings, error, loading, reload, sections, exeName } = useSite();
  const win = useWindows();
  const { current } = usePlayer();
  const loc = useLocation();
  const navigate = useNavigate();
  const section = sectionFor(loc.pathname);
  const visible = SECTIONS.filter((s) => !s.key || sections[s.key] !== false);
  const title = `${exeName} — ${section?.label || 'Archivo no encontrado'}`;
  const artistFolder = exeName.replace(/\.EXE$/, '');
  const statusText = `C:\\${artistFolder}\\${section?.file || '404.err'}`;

  const menus = [
    { label: 'Archivo', items: [
      { label: 'Abrir en pestaña nueva', action: () => window.open(window.location.href, '_blank', 'noopener') },
      { label: 'Imprimir…', action: () => window.print() },
      { label: 'Cerrar ventana', action: () => win.close('browser') },
    ] },
    { label: 'Ver', items: [
      { label: win.state.browser.maximized ? 'Restaurar tamaño' : 'Maximizar', action: win.toggleMaximize },
      { label: 'Restaurar distribución', action: win.resetLayout },
    ] },
    { label: 'Favoritos', items: visible.map((s) => ({ label: s.file, action: () => navigate(s.to) })) },
    { label: 'Ayuda', items: [
      { label: 'Acerca de…', action: () => navigate('/sobre-mi') },
      { label: 'Contacto', action: () => navigate('/contacto') },
    ] },
  ];

  const taskWindows = [{ id: 'browser', label: title, icon: 'computer' }];
  if (current && !win.state.player.closed) taskWindows.push({ id: 'player', label: 'PLAYER v1.0', icon: 'play' });

  return (
    <div className="desktop" data-route={section?.key || 'home'}>
      <a href="#contenido" className="skip-link">Saltar al contenido</a>
      <div className="desktop-decor" aria-hidden="true">
        <DotFlower className="f1" /><DotFlower className="f2" /><DotFlower className="f3" /><DotFlower className="f4" />
      </div>

      {(win.state.browser.closed || win.state.browser.minimized) && (
        <nav className="desktop-icons" aria-label="Escritorio">
          {visible.map((s) => (
            <Link key={s.to} to={s.to} className="desk-icon" onClick={() => win.focus('browser')}>
              <PixelIcon name={s.icon === 'home' ? 'computer' : s.icon} size={40} />
              <span>{s.file}</span>
            </Link>
          ))}
        </nav>
      )}

      <BrowserFrame title={title} menus={menus} statusText={statusText}>
        <div className="site-grid">
          <aside className="site-side">
            <LogoSticker settings={settings} exeName={exeName} />
            <nav aria-label="Secciones">
              <ul className="side-nav">
                {visible.map((s) => (
                  <li key={s.to}>
                    <NavLink to={s.to} end={s.to === '/'} className="side-link">
                      <PixelIcon name={s.icon} size={26} /> <span>{s.label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
            <Collage settings={settings} />
          </aside>
          <main id="contenido" className="site-main tex-noise" tabIndex={-1}>
            {loading && !settings ? <Loading label="Arrancando el sistema…" /> : error && !settings ? (
              <Window title="error.log" className="mt"><ErrorBox error={error} onRetry={reload} title="No se pudo conectar con la computadora del artista" /></Window>
            ) : (
              <Outlet />
            )}
          </main>
        </div>
      </BrowserFrame>

      <PersistentPlayer />
      <Taskbar links={visible.map((s) => ({ to: s.to, label: s.file, icon: s.icon }))} windows={taskWindows} />
    </div>
  );
}
