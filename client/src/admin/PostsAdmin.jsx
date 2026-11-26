import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';
import { usePageMeta } from '../lib/meta.js';
import { useToast } from '../lib/toast.jsx';
import { slugify } from '@shared/datetime.js';
import Window from '../components/Window.jsx';
import PixelIcon from '../components/PixelIcon.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Pager from '../components/Pager.jsx';
import { Loading, ErrorBox, Empty, Notice } from '../components/Status.jsx';
import { AdminTitle, StatCard } from './AdminLayout.jsx';
import MediaPicker from './MediaPicker.jsx';
import MarkdownEditor from './MarkdownEditor.jsx';
import { useForm, fieldProps, FieldError } from './form.jsx';

const toLocal = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const z = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`;
};
const empty = () => ({ title: '', slug: '', excerpt: '', content: '', cover: null, tagsText: '', is_featured: false, editorial_status: 'draft', published_local: '' });
const fromPost = (p) => ({ ...p, cover: p.cover, tagsText: p.tags.join(', '), published_local: toLocal(p.published_at) });

function PostEditor({ id, onSaved, onDeleted, onClose }) {
  const toast = useToast();
  const form = useForm(empty());
  const isNew = id === 'nuevo';
  const [loading, setLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(null);
  const [formError, setFormError] = useState(null);
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    if (form.values?.id && form.values.id === id) return; // recién creado: conservar mensaje
    setSaved(null); setFormError(null); form.setErrors({});
    if (isNew) { form.setValues(empty()); setLoading(false); return; }
    setLoading(true);
    api.admin.get(`/posts/${id}`).then((r) => form.setValues(fromPost(r.data))).catch(setLoadError).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const save = async (editorial) => {
    setBusy(true); setSaved(null); setFormError(null);
    const v = form.values;
    const body = {
      title: v.title, slug: v.slug || null, excerpt: v.excerpt, content: v.content, cover_id: v.cover?.id || null,
      tags: v.tagsText.split(',').map((t) => t.trim()).filter(Boolean), is_featured: v.is_featured, editorial_status: editorial,
      published_at: v.published_local ? new Date(v.published_local).toISOString() : null,
    };
    try {
      const { data } = isNew ? await api.admin.post('/posts', body) : await api.admin.put(`/posts/${id}`, body);
      form.setValues(fromPost(data));
      const scheduled = editorial === 'published' && new Date(data.published_at) > new Date();
      setSaved(editorial === 'draft' ? 'Borrador guardado. No es visible al público.' : scheduled ? `Programada: se publicará el ${new Date(data.published_at).toLocaleString('es-MX')}.` : 'Publicada. Ya se ve en el diario.');
      onSaved(data, isNew);
    } catch (err) {
      form.setErrors(err.fields || {});
      setFormError(err.message);
    } finally { setBusy(false); }
  };
  const remove = async () => {
    setBusy(true);
    try { await api.admin.del(`/posts/${id}`); toast('Publicación eliminada.', 'success'); onDeleted(); }
    catch (err) { toast(err.message, 'error'); }
    finally { setBusy(false); setConfirm(false); }
  };

  const v = form.values;
  return (
    <Window title={isNew ? 'Nueva entrada' : 'Editar entrada'} icon={<PixelIcon name="notebook" size={14} />} onClose={onClose} className="editor-win">
      {loading ? <Loading /> : loadError ? <ErrorBox error={loadError} /> : (
        <form onSubmit={(e) => { e.preventDefault(); save(v.editorial_status); }} noValidate>
          <div className="editor-cols">
            <div className="editor-media"><MediaPicker label="Portada" value={v.cover} onChange={form.set('cover')} changeLabel="Cambiar portada" /></div>
            <div className="editor-fields">
              <div className="field"><label htmlFor="po-title">Título</label><input className="input" maxLength={160} {...fieldProps(form, 'title', 'po-title')} /><FieldError form={form} name="title" id="po-title" /></div>
              <div className="field"><label htmlFor="po-slug">Slug (dirección)</label><input className="input" placeholder={slugify(v.title) || 'se-genera-del-titulo'} {...fieldProps(form, 'slug', 'po-slug')} /><span className="hint">/diario/{v.slug || slugify(v.title) || '…'} · debe ser único</span><FieldError form={form} name="slug" id="po-slug" /></div>
              <div className="field"><label htmlFor="po-ex">Extracto</label><textarea className="textarea" rows={2} maxLength={400} style={{ minHeight: 60 }} {...fieldProps(form, 'excerpt', 'po-ex')} /><span className="hint">{v.excerpt.length}/400 · aparece en listados y al compartir</span></div>
              <div className="form-grid">
                <div className="field"><label htmlFor="po-tags">Etiquetas</label><input className="input" placeholder="diy, gira, fanzine" {...fieldProps(form, 'tagsText', 'po-tags')} /><span className="hint">separadas por comas</span><FieldError form={form} name="tags" /></div>
                <div className="field"><label htmlFor="po-date">Fecha de publicación</label><input className="input" type="datetime-local" {...fieldProps(form, 'published_local', 'po-date')} /><span className="hint">vacía = ahora al publicar; futura = programada</span></div>
              </div>
              <label className="check"><input type="checkbox" checked={v.is_featured} onChange={form.set('is_featured')} /> Publicación destacada</label>
            </div>
          </div>
          <MarkdownEditor id="po-content" value={v.content} onChange={form.set('content')} />
          {saved && <Notice type="success">✔ {saved}</Notice>}
          {formError && <Notice type="error">{formError}</Notice>}
          <div className="editor-actions">
            <span className={`label-badge is-${v.editorial_status}`}>{v.editorial_status === 'published' ? 'Publicada' : 'Borrador'}</span>
            <button type="button" className="btn" disabled={busy} onClick={() => save('draft')}>{v.editorial_status === 'published' && !isNew ? 'Retirar (pasar a borrador)' : 'Guardar borrador'}</button>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => save('published')}>{v.editorial_status === 'published' ? 'Publicar cambios' : 'Publicar'}</button>
            {!isNew && <button type="button" className="link-danger" onClick={() => setConfirm(true)}>Eliminar entrada</button>}
          </div>
        </form>
      )}
      <ConfirmDialog open={confirm} title="Eliminar entrada" message={<>¿Eliminar <strong>{v.title}</strong>? No se puede deshacer.</>} onConfirm={remove} onCancel={() => setConfirm(false)} busy={busy} />
    </Window>
  );
}

export default function PostsAdmin() {
  usePageMeta({ title: 'Publicaciones · Panel' });
  const [params, setParams] = useSearchParams();
  const editing = params.get('editar');
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const list = useApi((signal) => api.admin.get(`/posts?page=${page}&limit=50${q ? `&q=${encodeURIComponent(q)}` : ''}`, { signal }), [q, page]);
  const all = list.data?.data || [];
  const rows = all.filter((p) => filter === 'all' || p.editorial_status === filter);
  const open = (id) => setParams({ editar: id });

  return (
    <div>
      <AdminTitle crumb="Publicaciones">Diario / blog</AdminTitle>
      <div className="stat-row">
        <StatCard icon="notebook" value={all.filter((p) => p.editorial_status === 'published').length} label="publicadas" />
        <StatCard icon="file" value={all.filter((p) => p.editorial_status === 'draft').length} label="borradores" />
        <StatCard icon="star" value={all.filter((p) => p.is_featured).length} label="destacadas" />
      </div>
      <div className={`admin-split ${editing ? 'has-editor' : ''}`}>
        <Window title="Tus entradas" icon={<PixelIcon name="folder" size={14} />} className="list-win">
          <div className="list-tools">
            <button type="button" className="btn" onClick={() => open('nuevo')}>+ Nueva entrada</button>
            <label className="sr-only" htmlFor="po-q">Buscar</label>
            <input id="po-q" className="input" type="search" placeholder="Buscar entrada…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
            <label className="sr-only" htmlFor="po-f">Filtrar</label>
            <select id="po-f" className="select" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">Todas</option><option value="published">Publicadas</option><option value="draft">Borradores</option>
            </select>
          </div>
          {list.loading && <Loading />}
          {list.error && <ErrorBox error={list.error} onRetry={list.reload} />}
          {list.data && !rows.length && <Empty icon="notebook" title="No hay entradas aquí" />}
          {rows.length > 0 && (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th scope="col">Título</th><th scope="col">Fecha</th><th scope="col">Estado</th></tr></thead>
                <tbody>
                  {rows.map((p) => (
                    <tr key={p.id} className={`row-click ${editing === p.id ? 'is-selected' : ''}`} onClick={() => open(p.id)}>
                      <td><button type="button" className="row-btn" onClick={(ev) => { ev.stopPropagation(); open(p.id); }}>{p.title}</button>{p.is_featured && ' ★'}</td>
                      <td>{p.published_at ? new Date(p.published_at).toLocaleDateString('es-MX', { day: '2-digit', month: 'short' }) : '—'}</td>
                      <td><span className={`label-badge is-${p.editorial_status}`}>{p.editorial_status === 'published' ? (new Date(p.published_at) > new Date() ? 'Programada' : 'Publicada') : 'Borrador'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pager meta={list.data?.meta} onPage={setPage} />
        </Window>
        {editing && <PostEditor id={editing} onClose={() => setParams({})} onSaved={(d, wasNew) => { list.reload(); if (wasNew) setParams({ editar: d.id }); }} onDeleted={() => { setParams({}); list.reload(); }} />}
      </div>
    </div>
  );
}
