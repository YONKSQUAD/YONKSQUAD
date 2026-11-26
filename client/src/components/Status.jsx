import PixelIcon from './PixelIcon.jsx';

export function Loading({ label = 'Cargando archivos…' }) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <div className="loading-bar" aria-hidden="true"><span /></div>
      <span>{label}</span>
    </div>
  );
}

export function Empty({ icon = 'folder', title = 'Carpeta vacía', children }) {
  return (
    <div className="state-box">
      <PixelIcon name={icon} size={40} />
      <strong>{title}</strong>
      {children && <div>{children}</div>}
    </div>
  );
}

export function ErrorBox({ error, onRetry, title = 'No se pudo abrir el archivo' }) {
  return (
    <div className="state-box is-error" role="alert">
      <PixelIcon name="warning" size={40} />
      <strong>{title}</strong>
      <span>{error?.message || 'Error desconocido.'}</span>
      {onRetry && <button type="button" className="btn" onClick={onRetry}>Reintentar</button>}
    </div>
  );
}

export function Notice({ type = 'info', children }) {
  return <div className={`notice is-${type}`} role={type === 'error' ? 'alert' : 'status'}>{children}</div>;
}
