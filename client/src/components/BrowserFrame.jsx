import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Glyph } from './Window.jsx';
import PixelIcon from './PixelIcon.jsx';
import { Skull } from './Decor.jsx';
import { useWindows } from '../windows/WindowManager.jsx';
import { useToast } from '../lib/toast.jsx';

function Menu({ label, items }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') { setOpen(false); ref.current?.querySelector('button')?.focus(); } };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div className="menu" ref={ref}>
      <button type="button" className="menu-btn" aria-haspopup="true" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{label}</button>
      {open && (
        <ul className="menu-list" role="menu">
          {items.map((it) => (
            <li key={it.label} role="none">
              <button type="button" role="menuitem" className="menu-item" onClick={() => { setOpen(false); it.action(); }}>{it.label}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Ventana de navegador que envuelve el sitio (público y admin).
 * Barra de título con controles reales, menús con acciones reales y barra de
 * dirección que refleja la ruta actual (y permite escribir una ruta del sitio).
 */
export default function BrowserFrame({ title, children, menus = [], statusText, header }) {
  const win = useWindows();
  const loc = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const { browser } = win.state;
  const address = `${window.location.origin}${loc.pathname}${loc.search}`;
  const [draft, setDraft] = useState(address);
  useEffect(() => setDraft(address), [address]);
  const scrollRef = useRef(null);
  useEffect(() => { scrollRef.current?.scrollTo?.(0, 0); }, [loc.pathname]);

  const go = (e) => {
    e.preventDefault();
    try {
      const u = new URL(draft, window.location.origin);
      if (u.origin !== window.location.origin) { window.open(u.href, '_blank', 'noopener'); return; }
      navigate(`${u.pathname}${u.search}`);
    } catch { toast('Esa dirección no es válida.', 'error'); }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(address); toast('Enlace copiado al portapapeles.', 'success'); }
    catch { toast('No se pudo copiar. Copia la dirección manualmente.', 'error'); }
  };

  const hidden = browser.minimized || browser.closed;
  return (
    <div
      className={`browser win ${browser.maximized ? 'is-maximized' : ''} ${hidden ? 'is-hidden' : ''} ${win.isFront('browser') ? '' : 'is-inactive'}`}
      style={{ zIndex: win.zIndex('browser') }}
      onMouseDown={() => !win.isFront('browser') && win.focus('browser')}
      aria-hidden={hidden || undefined}
      inert={hidden || undefined}
    >
      <div className="win-titlebar" onDoubleClick={win.toggleMaximize}>
        <span className="win-title"><Skull className="title-skull" /> {title}</span>
        <div className="win-controls">
          <button type="button" className="tb-btn" onClick={() => win.minimize('browser')} aria-label="Minimizar ventana">{Glyph.min}</button>
          <button type="button" className="tb-btn hide-mobile" onClick={win.toggleMaximize} aria-label={browser.maximized ? 'Restaurar tamaño' : 'Maximizar'}>{browser.maximized ? Glyph.restore : Glyph.max}</button>
          <button type="button" className="tb-btn" onClick={() => win.close('browser')} aria-label="Cerrar ventana">{Glyph.close}</button>
        </div>
      </div>
      {menus.length > 0 && (
        <nav className="menubar hide-mobile" aria-label="Menú de la ventana">
          {menus.map((m) => <Menu key={m.label} {...m} />)}
        </nav>
      )}
      <div className="addressbar">
        <button type="button" className="btn btn-icon btn-sm" onClick={() => navigate(-1)} aria-label="Atrás">←</button>
        <button type="button" className="btn btn-icon btn-sm hide-mobile" onClick={() => navigate(1)} aria-label="Adelante">→</button>
        <button type="button" className="btn btn-icon btn-sm" onClick={() => navigate('/')} aria-label="Inicio"><PixelIcon name="home" size={16} /></button>
        <form className="address-form" onSubmit={go} role="search">
          <label htmlFor="address" className="sr-only">Dirección</label>
          <PixelIcon name="file" size={14} />
          <input id="address" className="address-input" value={draft} onChange={(e) => setDraft(e.target.value)} spellCheck="false" autoComplete="off" />
          <button type="submit" className="btn btn-sm hide-mobile">Ir</button>
        </form>
        <button type="button" className="btn btn-icon btn-sm" onClick={copy} aria-label="Copiar enlace de esta página" title="Copiar enlace"><PixelIcon name="star" size={16} /></button>
      </div>
      <div className="browser-scroll" ref={scrollRef}>
        {header}
        {children}
      </div>
      <div className="win-status browser-status">
        <span>{statusText}</span>
        <span className="hide-mobile">Internet</span>
      </div>
    </div>
  );
}
