import { useState } from 'react';
import { api } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';
import { usePageMeta } from '../lib/meta.js';
import { useToast } from '../lib/toast.jsx';
import Window from '../components/Window.jsx';
import PixelIcon from '../components/PixelIcon.jsx';
import Pager from '../components/Pager.jsx';
import { Loading, ErrorBox, Empty, Notice } from '../components/Status.jsx';
import { AdminTitle } from './AdminLayout.jsx';
import { Uploader } from './MediaPicker.jsx';

const USAGE_LABEL = { event: 'Evento', post: 'Entrada del diario', music: 'Música', settings: 'Configuración' };

function MediaItem({ m, onChanged, onDeleted }) {
  const toast = useToast();
  const [alt, setAlt] = useState(m.alt_text);
  const [busy, setBusy] = useState(false);
  const [usage, setUsage] = useState(null);
  const [confirm, setConfirm] = useState(false);

  const saveAlt = async () => {
    setBusy(true);
    try { const { data } = await api.admin.patch(`/media/${m.id}`, { alt_text: alt }); onChanged(data); toast('Texto alternativo guardado.', 'success'); }
    catch (err) { toast(err.message, 'error'); }
    finally { setBusy(false); }
  };
  const askDelete = async () => {
    setBusy(true);
    try {
      const { data } = await api.admin.get(`/media/${m.id}/usage`);
      setUsage(data);
      setConfirm(true);
    } catch (err) { toast(err.message, 'error'); }
    finally { setBusy(false); }
  };
  const remove = async () => {
    setBusy(true);
    try { await api.admin.del(`/media/${m.id}`); toast('Archivo eliminado.', 'success'); onDeleted(m.id); }
    catch (err) { setUsage(err.details?.usage || usage); toast(err.message, 'error'); }
    finally { setBusy(false); }
  };

  return (
    <li className="media-card">
      <div className="media-thumb">{m.kind === 'image' ? <img src={m.public_url} alt={m.alt_text || ''} loading="lazy" /> : <PixelIcon name="file" size={48} />}</div>
      <div className="media-meta">
        <strong title={m.file_name}>{m.file_name}</strong>
        <small>{m.mime_type.split('/')[1]} · {(m.size_bytes / 1024).toFixed(0)} KB</small>
        {m.kind === 'image' && (
          <div className="field">
            <label htmlFor={`alt-${m.id}`} className="sr-only">Texto alternativo</label>
            <input id={`alt-${m.id}`} className="input" value={alt} maxLength={300} onChange={(e) => setAlt(e.target.value)} placeholder="Texto alternativo" />
            {!m.alt_text && <span className="warn-text">Falta texto alternativo</span>}
          </div>
        )}
        <div className="btn-row">
          {m.kind === 'image' && <button type="button" className="btn btn-sm" disabled={busy || alt === m.alt_text} onClick={saveAlt}>Guardar alt</button>}
          <button type="button" className="btn btn-sm" onClick={() => navigator.clipboard?.writeText(m.public_url).then(() => toast('URL copiada.', 'success'))}>Copiar URL</button>
          <button type="button" className="btn btn-sm btn-danger" disabled={busy} onClick={askDelete}>Eliminar</button>
        </div>
      </div>
      {confirm && (
        <div className="dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setConfirm(false)}>
          <Window title="Eliminar archivo" className="dialog" onClose={() => setConfirm(false)} role="alertdialog" aria-modal="true">
            {usage?.length ? (
              <>
                <Notice type="error">Este archivo se está usando en:</Notice>
                <ul>{usage.map((u, i) => <li key={i}>{USAGE_LABEL[u.kind] || u.kind}: <strong>{u.label}</strong></li>)}</ul>
                <p>Cámbialo o quítalo de esos contenidos antes de eliminarlo.</p>
                <button type="button" className="btn" onClick={() => setConfirm(false)} autoFocus>Entendido</button>
              </>
            ) : (
              <>
                <p>¿Eliminar <strong>{m.file_name}</strong> de forma permanente?</p>
                <div className="btn-row"><button type="button" className="btn" onClick={() => setConfirm(false)} autoFocus>Cancelar</button><button type="button" className="btn btn-danger" disabled={busy} onClick={remove}>Eliminar</button></div>
              </>
            )}
          </Window>
        </div>
      )}
    </li>
  );
}

export default function MediaAdmin() {
  usePageMeta({ title: 'Multimedia · Panel' });
  const [page, setPage] = useState(1);
  const [kind, setKind] = useState('');
  const list = useApi((signal) => api.admin.get(`/media?page=${page}&limit=48${kind ? `&kind=${kind}` : ''}`, { signal }), [page, kind]);
  const items = list.data?.data || [];
  const replace = (fn) => list.setData({ ...list.data, data: fn(items) });

  return (
    <div>
      <AdminTitle crumb="Multimedia">Biblioteca multimedia</AdminTitle>
      <div className="admin-split has-editor media-split">
        <Window title="Subir archivos" icon={<PixelIcon name="image" size={14} />}>
          <Uploader kind="image" onUploaded={() => { setPage(1); list.reload(); }} />
          <hr className="sep" />
          <Uploader kind="document" onUploaded={() => { setPage(1); list.reload(); }} />
          <p className="hint">Los archivos se guardan en Supabase Storage y se pueden reutilizar en eventos, entradas, música y configuración.</p>
        </Window>
        <Window title={`Archivos${list.data ? ` (${list.data.meta.total})` : ''}`} icon={<PixelIcon name="folder" size={14} />}>
          <div className="list-tools">
            <label htmlFor="mk" className="sr-only">Tipo</label>
            <select id="mk" className="select" value={kind} onChange={(e) => { setKind(e.target.value); setPage(1); }}>
              <option value="">Todos</option><option value="image">Imágenes</option><option value="document">Documentos</option>
            </select>
          </div>
          {list.loading && <Loading />}
          {list.error && <ErrorBox error={list.error} onRetry={list.reload} />}
          {list.data && !items.length && <Empty icon="image" title="Todavía no hay archivos" />}
          <ul className="media-grid">
            {items.map((m) => <MediaItem key={m.id} m={m} onChanged={(d) => replace((l) => l.map((x) => (x.id === d.id ? d : x)))} onDeleted={(id) => replace((l) => l.filter((x) => x.id !== id))} />)}
          </ul>
          <Pager meta={list.data?.meta} onPage={setPage} />
        </Window>
      </div>
    </div>
  );
}
