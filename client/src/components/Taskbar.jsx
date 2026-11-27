import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import PixelIcon from './PixelIcon.jsx';
import { Skull } from './Decor.jsx';
import { useWindows } from '../windows/WindowManager.jsx';

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(t);
  }, []);
  const time = now.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const date = now.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return <time className="tray-clock" dateTime={now.toISOString()} title={date}>{time}</time>;
}

/**
 * Barra de tareas: menú Inicio con todas las secciones, botones de ventanas
 * abiertas (restaurar/enfocar/minimizar) y reloj real del visitante.
 */
export default function Taskbar({ links, windows: winButtons, extra }) {
  const win = useWindows();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  return (
    <div className="taskbar" role="navigation" aria-label="Barra de tareas">
      <div className="start" ref={ref}>
        <button type="button" className="start-btn" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((o) => !o)}>
          <Skull className="start-skull" /> Inicio
        </button>
        {open && (
          <div className="start-menu" role="menu">
            <div className="start-side" aria-hidden="true">YNKY.EXE</div>
            <ul>
              {links.map((l) => (
                <li key={l.to} role="none">
                  <Link role="menuitem" to={l.to} className="start-item" onClick={() => { setOpen(false); win.focus('browser'); }}>
                    <PixelIcon name={l.icon} size={22} /> {l.label}
                  </Link>
                </li>
              ))}
              <li role="separator" className="start-sep" />
              <li role="none">
                <button type="button" role="menuitem" className="start-item" onClick={() => { win.resetLayout(); setOpen(false); }}>
                  <PixelIcon name="computer" size={22} /> Restaurar distribución
                </button>
              </li>
              {extra}
            </ul>
          </div>
        )}
      </div>
      <div className="task-windows">
        {winButtons.map((b) => (
          <button key={b.id} type="button" className="task-btn" aria-pressed={!win.state[b.id].minimized && !win.state[b.id].closed && win.isFront(b.id)} onClick={() => win.taskbarClick(b.id)}>
            <PixelIcon name={b.icon} size={16} /> <span>{b.label}</span>
          </button>
        ))}
      </div>
      <div className="tray">
        <span className="tray-deco" title="Icono decorativo" aria-hidden="true"><PixelIcon name="speaker" size={18} /></span>
        <Clock />
      </div>
    </div>
  );
}
