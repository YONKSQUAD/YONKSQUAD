import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { embedHeight, SPOTIFY_TYPE_LABELS } from '@shared/spotify.js';
import { useWindows } from '../windows/WindowManager.jsx';
import { Glyph } from '../components/Window.jsx';
import PixelIcon from '../components/PixelIcon.jsx';

const Ctx = createContext(null);
export const usePlayer = () => useContext(Ctx);

const MOBILE_Q = '(max-width: 760px)';
function useMedia(q) {
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [q]);
  return m;
}
export { useMedia, MOBILE_Q };

/**
 * Estado del reproductor. Vive por encima de las rutas públicas para que el
 * embed de Spotify NO se desmonte al navegar entre secciones.
 * (Una recarga completa del navegador sí reinicia la reproducción.)
 */
export function PlayerProvider({ children }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [currentId, setCurrentId] = useState(null);
  const [slotEl, setSlotEl] = useState(null);
  const windows = useWindows();

  const load = useCallback(async () => {
    setError(null);
    try {
      const { data } = await api.get('/api/music');
      setItems(data);
    } catch (err) {
      setError(err);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const current = items?.find((i) => i.id === currentId) || null;

  const select = useCallback((item) => {
    setCurrentId(item.id);
    windows.open('player');
  }, [windows]);

  return (
    <Ctx.Provider value={{ items, error, reload: load, current, select, setCurrentId, slotEl, setSlotEl }}>
      {children}
    </Ctx.Provider>
  );
}

/** Hueco que reserva la página musica.mp3 para el reproductor persistente. */
export function PlayerSlot({ className = '' }) {
  const { setSlotEl } = usePlayer();
  const ref = useRef(null);
  useLayoutEffect(() => {
    setSlotEl(ref.current);
    return () => setSlotEl(null);
  }, [setSlotEl]);
  return <div ref={ref} className={`player-slot ${className}`} />;
}

function clamp(pos, el) {
  const w = el?.offsetWidth || 320;
  const h = el?.offsetHeight || 200;
  const tb = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--taskbar-h'), 10) || 44;
  return {
    x: Math.min(Math.max(0, pos.x), Math.max(0, window.innerWidth - w)),
    y: Math.min(Math.max(0, pos.y), Math.max(0, window.innerHeight - tb - h)),
  };
}

export function PersistentPlayer() {
  const { current, slotEl } = usePlayer();
  const win = useWindows();
  const isMobile = useMedia(MOBILE_Q);
  const boxRef = useRef(null);
  const [rect, setRect] = useState(null);
  const drag = useRef(null);

  const state = win.state.player;
  const browserHidden = win.state.browser.minimized || win.state.browser.closed;
  const docked = Boolean(slotEl) && !browserHidden;
  const hidden = state.minimized || (Boolean(slotEl) && browserHidden);

  // Posicionar sobre el hueco de musica.mp3 (sigue el scroll y los cambios de tamaño)
  useLayoutEffect(() => {
    if (!docked || !slotEl) { setRect(null); return undefined; }
    const scroller = slotEl.closest('.browser-scroll');
    let raf = 0;
    const sync = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = slotEl.getBoundingClientRect();
        const s = scroller?.getBoundingClientRect() || { top: 0, bottom: window.innerHeight, left: 0, right: window.innerWidth };
        setRect({ top: r.top, left: r.left, width: r.width, clipTop: Math.max(0, s.top - r.top), clipBottom: Math.max(0, r.bottom - s.bottom) });
      });
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(slotEl);
    if (scroller) ro.observe(scroller);
    scroller?.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); scroller?.removeEventListener('scroll', sync); window.removeEventListener('resize', sync); };
  }, [docked, slotEl]);

  // El hueco toma la altura real del reproductor
  useLayoutEffect(() => {
    if (!docked || !slotEl || !boxRef.current) return undefined;
    const ro = new ResizeObserver(() => { slotEl.style.height = `${boxRef.current.offsetHeight}px`; });
    ro.observe(boxRef.current);
    return () => ro.disconnect();
  }, [docked, slotEl, current]);

  // Reservar espacio en móvil para la barra fija del reproductor
  useLayoutEffect(() => {
    const root = document.documentElement;
    const visible = current && !state.closed && !hidden && !docked && isMobile;
    if (!visible || !boxRef.current) { root.style.setProperty('--mini-player-h', '0px'); return undefined; }
    const ro = new ResizeObserver(() => root.style.setProperty('--mini-player-h', `${boxRef.current.offsetHeight}px`));
    ro.observe(boxRef.current);
    return () => { ro.disconnect(); root.style.setProperty('--mini-player-h', '0px'); };
  }, [current, state.closed, hidden, docked, isMobile]);

  // Mantener la ventana flotante dentro de la pantalla al redimensionar
  useEffect(() => {
    if (docked || isMobile) return undefined;
    const onResize = () => state.pos && win.setPlayerPos(clamp(state.pos, boxRef.current));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [docked, isMobile, state.pos, win]);

  if (!current || state.closed) return null;

  const floating = !docked;
  const compact = floating;
  const height = embedHeight(current.spotify_type, compact);
  const label = current.title || SPOTIFY_TYPE_LABELS[current.spotify_type];

  const onPointerDown = (e) => {
    if (!floating || isMobile || e.button !== 0 || e.target.closest('button,a')) return;
    const box = boxRef.current.getBoundingClientRect();
    drag.current = { dx: e.clientX - box.left, dy: e.clientY - box.top };
    e.currentTarget.setPointerCapture(e.pointerId);
    win.focus('player');
  };
  const onPointerMove = (e) => {
    if (!drag.current) return;
    win.setPlayerPos(clamp({ x: e.clientX - drag.current.dx, y: e.clientY - drag.current.dy }, boxRef.current));
  };
  const onPointerUp = () => { drag.current = null; };
  const onKeyDown = (e) => {
    if (!floating || isMobile) return;
    const step = e.shiftKey ? 40 : 10;
    const delta = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!delta) return;
    e.preventDefault();
    const b = boxRef.current.getBoundingClientRect();
    win.setPlayerPos(clamp({ x: b.left + delta[0], y: b.top + delta[1] }, boxRef.current));
  };

  let style;
  let mode;
  if (docked && rect) {
    mode = 'docked';
    style = { top: rect.top, left: rect.left, width: rect.width, clipPath: `inset(${rect.clipTop}px 0 ${rect.clipBottom}px 0)` };
  } else if (docked) {
    mode = 'docked';
    style = { visibility: 'hidden' };
  } else if (isMobile) {
    mode = 'bar';
  } else {
    mode = 'float';
    style = state.pos ? { left: state.pos.x, top: state.pos.y, right: 'auto', bottom: 'auto' } : undefined;
  }

  return (
    <div
      ref={boxRef}
      className={`persistent-player is-${mode} ${hidden ? 'is-hidden' : ''}`}
      style={{ ...style, zIndex: mode === 'docked' ? 150 : 400 + win.zIndex('player') }}
      onMouseDown={() => floating && win.focus('player')}
      aria-hidden={hidden || undefined}
      inert={hidden || undefined}
    >
      {floating && (
        <div className="win-titlebar" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
          tabIndex={isMobile ? undefined : 0} onKeyDown={onKeyDown} aria-label={isMobile ? undefined : 'Reproductor. Usa las flechas para mover la ventana.'}>
          <span className="win-title"><PixelIcon name="play" size={14} /> PLAYER v1.0 — {label}</span>
          <div className="win-controls">
            <Link className="tb-btn player-expand" to="/musica" aria-label="Abrir biblioteca musica.mp3"><PixelIcon name="cd" size={14} /></Link>
            <button type="button" className="tb-btn" onClick={() => win.minimize('player')} aria-label="Minimizar reproductor">{Glyph.min}</button>
            <button type="button" className="tb-btn" onClick={() => win.close('player')} aria-label="Cerrar reproductor (detiene la música)">{Glyph.close}</button>
          </div>
        </div>
      )}
      <div className="player-embed">
        <iframe
          key={current.id}
          title={`Reproductor de Spotify: ${label}`}
          src={current.embed_url}
          width="100%"
          height={height}
          style={{ border: 0, display: 'block' }}
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
        />
      </div>
      <div className="player-foot">
        <a href={current.spotify_url} target="_blank" rel="noopener noreferrer">Abrir en Spotify ↗</a>
        {!floating && <span className="player-hint">Dale play en el reproductor oficial. Si no suena completo, ábrelo en Spotify.</span>}
      </div>
    </div>
  );
}
