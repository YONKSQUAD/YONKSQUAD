import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import Window from '../components/Window.jsx';
import PixelIcon from '../components/PixelIcon.jsx';
import { Loading, ErrorBox, Empty, Notice } from '../components/Status.jsx';

export const ACCEPT = {
  image: 'image/jpeg,image/png,image/webp,image/gif,image/avif',
  document: 'application/pdf',
};
export const LIMIT_TEXT = { image: 'JPG, PNG, WEBP, GIF o AVIF · máx. 5 MB', document: 'PDF · máx. 10 MB' };

/** Validación previa en el navegador (el servidor vuelve a validar). */
export function precheck(file, kind) {
  const max = kind === 'document' ? 10 : 5;
  if (!ACCEPT[kind].split(',').includes(file.type)) return `Formato no admitido (${file.type || 'desconocido'}). Usa ${LIMIT_TEXT[kind]}.`;
  if (file.size > max * 1048576) return `El archivo pesa ${(file.size / 1048576).toFixed(1)} MB. Máximo ${max} MB.`;
  return null;
}

export function Uploader({ kind = 'image', onUploaded }) {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [alt, setAlt] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const choose = (f) => {
    setError(null);
    if (!f) return setFile(null);
    const problem = precheck(f, kind);
    if (problem) { setError(problem); setFile(null); return; }
    setFile(f);
  };
  const upload = async () => {
    setBusy(true);
    setError(null);
    try {
      const { data } = await api.admin.upload(file, alt);
      setFile(null);
      setAlt('');
      if (inputRef.current) inputRef.current.value = '';
      onUploaded?.(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="uploader">
      <div className="field">
        <label htmlFor={`up-${kind}`}>Subir {kind === 'document' ? 'documento' : 'imagen'}</label>
        <input id={`up-${kind}`} ref={inputRef} className="input" type="file" accept={ACCEPT[kind]} onChange={(e) => choose(e.target.files?.[0])} />
        <span className="hint">{LIMIT_TEXT[kind]}</span>
      </div>
      {kind === 'image' && (
        <div className="field">
          <label htmlFor={`alt-${kind}`}>Texto alternativo (describe la imagen)</label>
          <input id={`alt-${kind}`} className="input" value={alt} maxLength={300} onChange={(e) => setAlt(e.target.value)} placeholder="Ej. Cartel rosa con el nombre del evento" />
        </div>
      )}
      {error && <Notice type="error">{error}</Notice>}
      <button type="button" className="btn btn-primary" disabled={!file || busy} onClick={upload}>{busy ? 'Subiendo…' : 'Subir'}</button>
    </div>
  );
}

function LibraryDialog({ kind, onPick, onClose }) {
  const [state, setState] = useState({ loading: true });
  const load = () => {
    setState({ loading: true });
    api.admin.get(`/media?kind=${kind}&limit=100`).then((r) => setState({ items: r.data })).catch((error) => setState({ error }));
  };
  useEffect(load, [kind]);
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);
  return (
    <div className="dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <Window title="Biblioteca multimedia" className="dialog dialog-wide" onClose={onClose} role="dialog" aria-modal="true">
        <Uploader kind={kind} onUploaded={(m) => onPick(m)} />
        <hr className="sep" />
        {state.loading && <Loading />}
        {state.error && <ErrorBox error={state.error} onRetry={load} />}
        {state.items && !state.items.length && <Empty icon="image" title="Aún no hay archivos" />}
        {state.items?.length > 0 && (
          <ul className="media-grid small">
            {state.items.map((m) => (
              <li key={m.id}>
                <button type="button" className="media-tile" onClick={() => onPick(m)}>
                  {m.kind === 'image' ? <img src={m.public_url} alt={m.alt_text || m.file_name} loading="lazy" /> : <PixelIcon name="file" size={40} />}
                  <span>{m.file_name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Window>
    </div>
  );
}

/** Selector reutilizable: muestra el archivo actual, permite cambiarlo (subir o reutilizar) o quitarlo. */
export default function MediaPicker({ label, value, onChange, kind = 'image', changeLabel = 'Cambiar' }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="media-picker">
      <span className="field-label">{label}</span>
      <div className="media-preview">
        {value ? (
          kind === 'image' ? <img src={value.public_url} alt={value.alt_text || ''} /> : <a href={value.public_url} target="_blank" rel="noopener noreferrer"><PixelIcon name="file" size={32} /> {value.file_name}</a>
        ) : <span className="media-empty"><PixelIcon name={kind === 'image' ? 'image' : 'file'} size={32} />sin archivo</span>}
      </div>
      <div className="btn-row">
        <button type="button" className="btn btn-sm" onClick={() => setOpen(true)}>{changeLabel}</button>
        {value && <button type="button" className="btn btn-sm" onClick={() => onChange(null)}>Quitar</button>}
      </div>
      {open && <LibraryDialog kind={kind} onClose={() => setOpen(false)} onPick={(m) => { onChange(m); setOpen(false); }} />}
    </div>
  );
}
