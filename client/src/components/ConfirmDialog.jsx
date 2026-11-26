import { useEffect, useRef } from 'react';
import Window from './Window.jsx';
import PixelIcon from './PixelIcon.jsx';

/** Confirmación para acciones destructivas. Esc o "Cancelar" la cierran. */
export default function ConfirmDialog({ open, title = 'Confirmar', message, confirmLabel = 'Eliminar', onConfirm, onCancel, busy }) {
  const cancelRef = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.activeElement;
    cancelRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); prev?.focus?.(); };
  }, [open, onCancel]);
  if (!open) return null;
  return (
    <div className="dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <Window title={title} className="dialog" onClose={onCancel} role="alertdialog" aria-modal="true">
        <div className="dialog-msg"><PixelIcon name="warning" size={32} /><div>{message}</div></div>
        <div className="btn-row" style={{ justifyContent: 'flex-end' }}>
          <button ref={cancelRef} type="button" className="btn" onClick={onCancel} disabled={busy}>Cancelar</button>
          <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={busy}>{busy ? 'Eliminando…' : confirmLabel}</button>
        </div>
      </Window>
    </div>
  );
}
