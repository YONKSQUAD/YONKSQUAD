import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';
import { usePageMeta } from '../lib/meta.js';
import { useToast } from '../lib/toast.jsx';
import { parseSpotifyUrl, embedHeight, SPOTIFY_TYPE_LABELS } from '@shared/spotify.js';
import Window from '../components/Window.jsx';
import PixelIcon from '../components/PixelIcon.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { Loading, ErrorBox, Empty, Notice } from '../components/Status.jsx';
import { AdminTitle, StatCard } from './AdminLayout.jsx';
import MediaPicker from './MediaPicker.jsx';
import { useForm, fieldProps, FieldError } from './form.jsx';

const empty = () => ({ spotify_url: '', title: '', subtitle: '', collection: '', note: '', cover: null, is_visible: false, is_featured: false });

function MusicEditor({ item, onSaved, onDeleted, onClose }) {
  const toast = useToast();
  const form = useForm(item ? { ...empty(), ...item, spotify_url: item.spotify_url || '' } : empty());
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(null);
  const [formError, setFormError] = useState(null);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => { if (item && form.values.id === item.id) return; form.setValues(item ? { ...empty(), ...item, spotify_url: item.spotify_url || '' } : empty()); setSaved(null); setFormError(null); form.setErrors({}); /* eslint-disable-next-line */ }, [item?.id]);

  const v = form.values;
  const parsed = v.spotify_url ? parseSpotifyUrl(v.spotify_url) : null;

  const save = async () => {
    setBusy(true); setSaved(null); setFormError(null);
    const body = { spotify_url: v.spotify_url || null, title: v.title, subtitle: v.subtitle, collection: v.collection, note: v.note, cover_id: v.cover?.id || null, is_visible: v.is_visible, is_featured: v.is_featured };
    try {
      const { data } = item ? await api.admin.patch(`/music/${item.id}`, body) : await api.admin.post('/music', body);
      form.setValues({ ...empty(), ...data, spotify_url: data.spotify_url || '' });
      setSaved(data.is_visible ? 'Guardado y visible en musica.mp3.' : 'Guardado (oculto al público).');
      onSaved(data, !item);
    } catch (err) {
      form.setErrors(err.fields || {});
      setFormError(err.message);
    } finally { setBusy(false); }
  };
  const remove = async () => {
    setBusy(true);
    try { await api.admin.del(`/music/${item.id}`); toast('Elemento eliminado.', 'success'); onDeleted(); }
    catch (err) { toast(err.message, 'error'); }
    finally { setBusy(false); setConfirm(false); }
  };

  return (
    <Window title={item ? 'Editar elemento' : 'Añadir enlace de Spotify'} icon={<PixelIcon name="cd" size={14} />} onClose={onClose} className="editor-win">
      <form onSubmit={(e) => { e.preventDefault(); save(); }} noValidate>
        <div className="field">
          <label htmlFor="mu-url">Enlace de Spotify</label>
          <input className="input" placeholder="https://open.spotify.com/track/…" {...fieldProps(form, 'spotify_url', 'mu-url')} />
          <span className="hint">En Spotify: Compartir → Copiar enlace. Se admiten canciones, álbumes, playlists, artistas, episodios y podcasts. No pegues código HTML.</span>
          <FieldError form={form} name="spotify_url" id="mu-url" />
          {parsed && !parsed.ok && <span className="error-text" role="alert">{parsed.error}</span>}
          {parsed?.ok && <span className="hint">✔ {SPOTIFY_TYPE_LABELS[parsed.type]} reconocida</span>}
        </div>
        {parsed?.ok && (
          <div className="embed-preview">
            <span className="field-label">Vista previa del reproductor oficial</span>
            <iframe title="Vista previa de Spotify" src={parsed.embedUrl} width="100%" height={embedHeight(parsed.type)} style={{ border: 0 }} allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" />
            <span className="hint">Si no carga aquí, comprueba que el enlace sea público en Spotify.</span>
          </div>
        )}
        <div className="form-grid">
          <div className="field"><label htmlFor="mu-title">Título editorial</label><input className="input" maxLength={140} {...fieldProps(form, 'title', 'mu-title')} placeholder="Ej. Ruido de fondo" /></div>
          <div className="field"><label htmlFor="mu-sub">Artista / subtítulo</label><input className="input" maxLength={140} {...fieldProps(form, 'subtitle', 'mu-sub')} /></div>
          <div className="field"><label htmlFor="mu-col">Carpeta</label><input className="input" maxLength={60} {...fieldProps(form, 'collection', 'mu-col')} placeholder="Ej. En repeat" /><span className="hint">Agrupa en el árbol de la biblioteca</span></div>
        </div>
        <div className="field"><label htmlFor="mu-note">Nota (interna o descriptiva)</label><input className="input" maxLength={400} {...fieldProps(form, 'note', 'mu-note')} /></div>
        <MediaPicker label="Portada para tarjeta destacada (opcional)" value={v.cover} onChange={form.set('cover')} />
        <div className="btn-row mt-sm">
          <label className="check"><input type="checkbox" checked={v.is_visible} onChange={form.set('is_visible')} /> Mostrar en la web</label>
          <label className="check"><input type="checkbox" checked={v.is_featured} onChange={form.set('is_featured')} /> Destacado</label>
        </div>
        {saved && <Notice type="success">✔ {saved}</Notice>}
        {formError && <Notice type="error">{formError}</Notice>}
        <div className="editor-actions">
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar'}</button>
          {item && <button type="button" className="link-danger" onClick={() => setConfirm(true)}>Eliminar</button>}
        </div>
      </form>
      <ConfirmDialog open={confirm} title="Eliminar elemento" message="¿Quitar este elemento de la biblioteca? (No afecta a Spotify.)" onConfirm={remove} onCancel={() => setConfirm(false)} busy={busy} />
    </Window>
  );
}

export default function MusicAdmin() {
  usePageMeta({ title: 'Música · Panel' });
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const editing = params.get('editar');
  const list = useApi((signal) => api.admin.get('/music', { signal }).then((r) => r.data), []);
  const items = list.data || [];
  const current = editing && editing !== 'nuevo' ? items.find((i) => i.id === editing) : null;

  const move = async (idx, dir) => {
    const ids = items.map((i) => i.id);
    const j = idx + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[idx], ids[j]] = [ids[j], ids[idx]];
    try { const { data } = await api.admin.post('/music/reorder', { ids }); list.setData(data); }
    catch (err) { toast(err.message, 'error'); }
  };
  const toggle = async (item, key) => {
    try {
      const { data } = await api.admin.patch(`/music/${item.id}`, { [key]: !item[key] });
      list.setData(items.map((i) => (i.id === data.id ? data : i)));
    } catch (err) { toast(err.message, 'error'); }
  };

  return (
    <div>
      <AdminTitle crumb="Música / Spotify">Música / Spotify</AdminTitle>
      <div className="stat-row">
        <StatCard icon="cd" value={items.filter((i) => i.is_visible).length} label="visibles" />
        <StatCard icon="warning" value={items.filter((i) => !i.spotify_url).length} label="sin enlace" />
        <StatCard icon="star" value={items.filter((i) => i.is_featured).length} label="destacados" />
      </div>
      <div className={`admin-split ${editing ? 'has-editor' : ''}`}>
        <Window title="Biblioteca" icon={<PixelIcon name="folder" size={14} />} className="list-win">
          <div className="list-tools"><button type="button" className="btn" onClick={() => setParams({ editar: 'nuevo' })}>+ Añadir enlace</button><span className="hint">El orden de esta lista es el de la web.</span></div>
          {list.loading && <Loading />}
          {list.error && <ErrorBox error={list.error} onRetry={list.reload} />}
          {list.data && !items.length && <Empty icon="cd" title="Sin música todavía" />}
          {items.length > 0 && (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th scope="col">Orden</th><th scope="col">Título</th><th scope="col">Tipo</th><th scope="col">Web</th><th scope="col">★</th></tr></thead>
                <tbody>
                  {items.map((i, idx) => (
                    <tr key={i.id} className={editing === i.id ? 'is-selected' : ''}>
                      <td className="nowrap">
                        <button type="button" className="btn btn-sm btn-icon" onClick={() => move(idx, -1)} disabled={idx === 0} aria-label={`Subir ${i.title}`}>▲</button>
                        <button type="button" className="btn btn-sm btn-icon" onClick={() => move(idx, 1)} disabled={idx === items.length - 1} aria-label={`Bajar ${i.title}`}>▼</button>
                      </td>
                      <td><button type="button" className="row-btn" onClick={() => setParams({ editar: i.id })}>{i.title || '(sin título)'}</button>{!i.spotify_url && <small className="warn-text"> · falta enlace</small>}</td>
                      <td>{i.spotify_type ? SPOTIFY_TYPE_LABELS[i.spotify_type] : '—'}</td>
                      <td><label className="check"><input type="checkbox" checked={i.is_visible} onChange={() => toggle(i, 'is_visible')} disabled={!i.spotify_url} /><span className="sr-only">Mostrar {i.title} en la web</span></label></td>
                      <td><label className="check"><input type="checkbox" checked={i.is_featured} onChange={() => toggle(i, 'is_featured')} /><span className="sr-only">Destacar {i.title}</span></label></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Window>
        {editing && (editing === 'nuevo' || current) && (
          <MusicEditor item={current} onClose={() => setParams({})}
            onSaved={(d, wasNew) => { list.setData(wasNew ? [...items, d] : items.map((i) => (i.id === d.id ? d : i))); if (wasNew) setParams({ editar: d.id }); }}
            onDeleted={() => { setParams({}); list.reload(); }} />
        )}
      </div>
    </div>
  );
}
