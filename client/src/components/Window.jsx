import { useId, useState } from 'react';

export const Glyph = {
  min: <svg viewBox="0 0 10 10" aria-hidden="true"><rect x="1" y="7" width="6" height="2" fill="currentColor" /></svg>,
  max: <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M0 0h10v10H0zM1 2v7h8V2z" fill="currentColor" /></svg>,
  restore: <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 0h8v7H8v3H0V3h2zm1 1v2h5v3h1V1zM1 5v4h6V5z" fill="currentColor" /></svg>,
  close: <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1 1h2l2 2 2-2h2v1L6 5l3 3v1H7L5 7 3 9H1V8l3-3-3-3z" fill="currentColor" /></svg>,
};

/**
 * Ventana retro reutilizable.
 * - collapsible: el botón "_" pliega el contenido (útil dentro de páginas).
 * - onMinimize/onMaximize/onClose: controles reales cuando la ventana los soporta.
 * Nunca se pintan controles que no hagan nada.
 */
export default function Window({
  title, icon, children, className = '', bodyClass = '', status, inactive = false,
  collapsible = false, onMinimize, onMaximize, maximized, onClose, titleTag: TitleTag = 'h2',
  titleBarProps = {}, as: Tag = 'section', style, ...rest
}) {
  const [collapsed, setCollapsed] = useState(false);
  const id = useId();
  const minimize = onMinimize || (collapsible ? () => setCollapsed((c) => !c) : null);
  return (
    <Tag className={`win ${inactive ? 'is-inactive' : ''} ${collapsed ? 'is-collapsed' : ''} ${className}`} aria-labelledby={`${id}-t`} style={style} {...rest}>
      <div className="win-titlebar" {...titleBarProps}>
        <TitleTag className="win-title" id={`${id}-t`}>{icon}{title}</TitleTag>
        <div className="win-controls">
          {minimize && (
            <button type="button" className="tb-btn" onClick={minimize} aria-label={collapsed ? `Restaurar ${title}` : `Minimizar ${title}`} aria-expanded={collapsible ? !collapsed : undefined}>
              {collapsed ? Glyph.restore : Glyph.min}
            </button>
          )}
          {onMaximize && (
            <button type="button" className="tb-btn" onClick={onMaximize} aria-label={maximized ? `Restaurar tamaño de ${title}` : `Maximizar ${title}`}>
              {maximized ? Glyph.restore : Glyph.max}
            </button>
          )}
          {onClose && (
            <button type="button" className="tb-btn" onClick={onClose} aria-label={`Cerrar ${title}`}>{Glyph.close}</button>
          )}
        </div>
      </div>
      <div className={`win-body ${bodyClass}`}>{children}</div>
      {status && <div className="win-status">{(Array.isArray(status) ? status : [status]).map((s, i) => <span key={i}>{s}</span>)}</div>}
    </Tag>
  );
}
