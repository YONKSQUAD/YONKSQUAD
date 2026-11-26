import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';
import { usePageMeta } from '../lib/meta.js';
import { useSite } from '../lib/site.jsx';
import { useToast } from '../lib/toast.jsx';
import { utcToLocalInput, formatEventDate, slugify, DEFAULT_TIMEZONE } from '@shared/datetime.js';
import Window from '../components/Window.jsx';
import PixelIcon from '../components/PixelIcon.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Pager from '../components/Pager.jsx';
import { Loading, ErrorBox, Empty, Notice } from '../components/Status.jsx';
import { STATUS_LABEL } from '../components/EventCard.jsx';
import { AdminTitle, StatCard } from './AdminLayout.jsx';
import MediaPicker from './MediaPicker.jsx';
import { useForm, fieldProps, FieldError } from './form.jsx';

const TIMEZONES = ['America/Mexico_City', 'America/Tijuana', 'America/Monterrey', 'America/Cancun', 'America/Bogota', 'America/Lima', 'America/Santiago', 'America/Argentina/Buenos_Aires', 'America/New_York', 'America/Los_Angeles', 'Europe/Madrid', 'UTC'];

function emptyEvent(tz) {
  return { title: '', slug: '', description: '', poster: null, starts_at_local: '', timezone: tz || DEFAULT_TIMEZONE, city: '', venue: '', location_url: '', ticket_url: '', status: 'upcoming', is_featured: false, editorial_status: 'draft' };
}
function fromEvent(e) {
  return { ...e, poster: e.poster, starts_at_local: utcToLocalInput(e.starts_at, e.timezone), location_url: e.location_url || '', ticket_url: e.ticket_url || '' };
}

function EventEditor({ id, onSaved, onDeleted, onClose }) {
  const { settings } = useSite();
  const toast = useToast();
  const form = useForm(emptyEvent(settings?.default_timezone));
  const [loading, setLoading] = useState(id !== 'nuevo');
  const [loadError, setLoadError] = useState(null);
  const [saved, setSaved] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [formError, setFormError] = useState(null);
  const isNew = id === 'nuevo';

  useEffect(() => {
    if (form.values?.id && form.values.id === id) return; // recién creado: conservar mensaje
    setSaved(null); setFormError(null); form.setErrors({});
    if (isNew) { form.setValues(emptyEvent(settings?.default_timezone)); setLoading(false); return; }
    setLoading(true);
    api.admin.get(`/events/${id}`).then((r) => form.setValues(fromEvent(r.data))).catch(setLoadError).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const save = async (editorial) => {
    setBusy(true); setSaved(null); setFormError(null);
    const v = form.values;
    const body = {
      title: v.title, slug: v.slug || null, description: v.description, poster_id: v.poster?.id || null,
      starts_at_local: v.starts_at_local, timezone: v.timezone, city: v.city, venue: v.venue,
      location_url: v.location_url, ticket_url: v.ticket_url, status: v.status, is_featured: v.is_featured,
      editorial_status: editorial,
    };
    try {
      const { data } = isNew ? await api.admin.post('/events', body) : await api.admin.put(`/events/${id}`, body);
      form.setValues(fromEvent(data));
      setSaved(editorial === 'published' ? 'Cambios publicados. Ya se ven en la web.' : 'Borrador guardado. No es visible al público.');
      onSaved(data, isNew);
    } catch (err) {
      form.setErrors(err.fields || {});
      setFormError(err.message);
    } finally { setBusy(false); }
  };
  const remove = async () => {
    setBusy(true);
    try { await api.admin.del(`/events/${id}`); toast('Evento eliminado.', 'success'); onDeleted(); }
    catch (err) { toast(err.message, 'error'); }
    finally { setBusy(false); setConfirm(false); }
  };

  const v = form.values;
  return (
    <Window title={isNew ? 'Nuevo evento' : 'Editar evento'} icon={<PixelIcon name="calendar" size={14} />} onClose={onClose} className="editor-win">
      {loading ? <Loading /> : loadError ? <ErrorBox error={loadError} /> : (
        <form className="event-form" onSubmit={(e) => { e.preventDefault(); save(v.editorial_status); }} noValidate>
          <div className="editor-cols">
            <div className="editor-media">
              <MediaPicker label="Cartel" value={v.poster} onChange={form.set('poster')} changeLabel="Cambiar cartel" />
            </div>
            <div className="editor-fields">
              <div className="field"><label htmlFor="ev-title">Título</label><input className="input" {...fieldProps(form, 'title', 'ev-title')} maxLength={140} required /><FieldError form={form} name="title" id="ev-title" /></div>
              <div className="field">
                <label htmlFor="ev-slug">Slug (dirección)</label>
                <input className="input" {...fieldProps(form, 'slug', 'ev-slug')} placeholder={slugify(v.title) || 'se-genera-del-titulo'} />
                <span className="hint">/eventos/{v.slug || slugify(v.title) || '…'}</span><FieldError form={form} name="slug" id="ev-slug" />
              </div>
              <div className="form-grid">
                <div className="field"><label htmlFor="ev-date">Fecha y hora</label><input className="input" type="datetime-local" {...fieldProps(form, 'starts_at_local', 'ev-date')} required /><FieldError form={form} name="starts_at_local" id="ev-date" /></div>
                <div className="field">
                  <label htmlFor="ev-tz">Zona horaria</label>
                  <select className="select" {...fieldProps(form, 'timezone', 'ev-tz')}>
                    {[...new Set([v.timezone, ...TIMEZONES])].map((tz) => <option key={tz} value={tz}>{tz.replace(/_/g, ' ')}</option>)}
                  </select>
                  <FieldError form={form} name="timezone" id="ev-tz" />
                </div>
                <div className="field"><label htmlFor="ev-city">Ciudad</label><input className="input" {...fieldProps(form, 'city', 'ev-city')} /></div>
                <div className="field"><label htmlFor="ev-venue">Recinto</label><input className="input" {...fieldProps(form, 'venue', 'ev-venue')} /></div>
              </div>
              <div className="field"><label htmlFor="ev-ticket">Enlace de boletos o registro</label><input className="input" type="url" placeholder="https://…" {...fieldProps(form, 'ticket_url', 'ev-ticket')} /><FieldError form={form} name="ticket_url" id="ev-ticket" /></div>
              <div className="field"><label htmlFor="ev-loc">Enlace de ubicación (opcional)</label><input className="input" type="url" placeholder="https://maps…" {...fieldProps(form, 'location_url', 'ev-loc')} /><FieldError form={form} name="location_url" id="ev-loc" /></div>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="ev-status">Estado</label>
                  <select className="select" {...fieldProps(form, 'status', 'ev-status')}>
                    {Object.entries(STATUS_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                  </select>
                </div>
                <label className="check"><input type="checkbox" checked={v.is_featured} onChange={form.set('is_featured')} /> Destacar en inicio</label>
              </div>
              <div className="field"><label htmlFor="ev-desc">Descripción (Markdown)</label><textarea className="textarea" rows={6} {...fieldProps(form, 'description', 'ev-desc')} /></div>
              {!isNew && v.starts_at && <p className="hint">En la web se verá: {formatEventDate(v.starts_at, v.timezone).label}</p>}
            </div>
          </div>
          {saved && <Notice type="success">✔ {saved}</Notice>}
          {formError && <Notice type="error">{formError}</Notice>}
          <div className="editor-actions">
            <span className={`label-badge is-${v.editorial_status}`}>{v.editorial_status === 'published' ? 'Publicado' : 'Borrador'}</span>
            <button type="button" className="btn" disabled={busy} onClick={() => save('draft')}>{v.editorial_status === 'published' && !isNew ? 'Retirar (pasar a borrador)' : 'Guardar borrador'}</button>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => save('published')}>{v.editorial_status === 'published' ? 'Publicar cambios' : 'Publicar'}</button>
            {!isNew && <button type="button" className="link-danger" onClick={() => setConfirm(true)}>Eliminar evento</button>}
          </div>
        </form>
      )}
      <ConfirmDialog open={confirm} title="Eliminar evento" message={<>¿Eliminar <strong>{v.title}</strong>? Esta acción no se puede deshacer.</>} onConfirm={remove} onCancel={() => setConfirm(false)} busy={busy} />
    </Window>
  );
}

export default function EventsAdmin() {
  usePageMeta({ title: 'Eventos · Panel' });
  const [params, setParams] = useSearchParams();
  const editing = params.get('editar');
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const list = useApi((signal) => api.admin.get(`/events?page=${page}&limit=50${q ? `&q=${encodeURIComponent(q)}` : ''}`, { signal }), [q, page]);
  const now = Date.now();
  const rows = (list.data?.data || []).filter((e) => filter === 'all' || (filter === 'draft' ? e.editorial_status === 'draft' : filter === 'published' ? e.editorial_status === 'published' : new Date(e.starts_at) > now));
  const all = list.data?.data || [];
  const open = (id) => setParams({ editar: id });

  return (
    <div>
      <AdminTitle crumb="Eventos">Gestionar eventos</AdminTitle>
      <div className="stat-row">
        <StatCard icon="calendar" value={all.filter((e) => new Date(e.starts_at) > now && e.editorial_status === 'published').length} label="próximos" />
        <StatCard icon="file" value={all.filter((e) => e.editorial_status === 'draft').length} label="borradores" />
        <StatCard icon="star" value={all.filter((e) => e.editorial_status === 'published').length} label="publicados" />
      </div>
      <div className={`admin-split ${editing ? 'has-editor' : ''}`}>
        <Window title="Tus eventos" icon={<PixelIcon name="folder" size={14} />} className="list-win">
          <div className="list-tools">
            <button type="button" className="btn" onClick={() => open('nuevo')}>+ Nuevo evento</button>
            <label className="sr-only" htmlFor="ev-q">Buscar evento</label>
            <input id="ev-q" className="input" type="search" placeholder="Buscar evento…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
            <label className="sr-only" htmlFor="ev-f">Filtrar</label>
            <select id="ev-f" className="select" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">Todos</option><option value="upcoming">Próximos</option><option value="published">Publicados</option><option value="draft">Borradores</option>
            </select>
          </div>
          {list.loading && <Loading />}
          {list.error && <ErrorBox error={list.error} onRetry={list.reload} />}
          {list.data && !rows.length && <Empty icon="calendar" title="No hay eventos aquí"><button type="button" className="btn btn-sm" onClick={() => open('nuevo')}>Crear el primero</button></Empty>}
          {rows.length > 0 && (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th scope="col">Evento</th><th scope="col">Fecha</th><th scope="col">Estado</th></tr></thead>
                <tbody>
                  {rows.map((e) => (
                    <tr key={e.id} className={`row-click ${editing === e.id ? 'is-selected' : ''}`} onClick={() => open(e.id)}>
                      <td><button type="button" className="row-btn" onClick={(ev) => { ev.stopPropagation(); open(e.id); }}>{e.title}</button>{e.is_featured && ' ★'}</td>
                      <td className="nowrap">{new Intl.DateTimeFormat('es-MX', { timeZone: e.timezone, day: '2-digit', month: 'short', year: '2-digit' }).format(new Date(e.starts_at))}</td>
                      <td>
                        <span className={`label-badge is-${e.editorial_status}`}>{e.editorial_status === 'published' ? 'Publicado' : 'Borrador'}</span>{' '}
                        {e.status !== 'upcoming' && <span className={`label-badge is-${e.status}`}>{STATUS_LABEL[e.status]}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pager meta={list.data?.meta} onPage={setPage} />
        </Window>
        {editing && (
          <EventEditor
            id={editing}
            onClose={() => setParams({})}
            onSaved={(data, wasNew) => { list.reload(); if (wasNew) setParams({ editar: data.id }); }}
            onDeleted={() => { setParams({}); list.reload(); }}
          />
        )}
      </div>
    </div>
  );
}
