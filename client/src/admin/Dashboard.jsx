import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';
import { usePageMeta } from '../lib/meta.js';
import { formatEventDate } from '@shared/datetime.js';
import { SPOTIFY_TYPE_LABELS } from '@shared/spotify.js';
import Window from '../components/Window.jsx';
import PixelIcon from '../components/PixelIcon.jsx';
import { Loading, ErrorBox, Empty, Notice } from '../components/Status.jsx';
import { AdminTitle, StatCard } from './AdminLayout.jsx';

export default function Dashboard() {
  usePageMeta({ title: 'Panel de control' });
  const { data, error, loading, reload } = useApi((signal) => api.admin.get('/dashboard', { signal }).then((r) => r.data), []);
  return (
    <div>
      <AdminTitle>Resumen</AdminTitle>
      {loading && <Loading />}
      {error && <ErrorBox error={error} onRetry={reload} />}
      {data && (
        <>
          <div className="stat-row">
            <StatCard icon="calendar" value={data.events.published} label="eventos publicados" to="/admin/eventos" />
            <StatCard icon="file" value={data.events.drafts + data.posts.drafts} label="borradores" />
            <StatCard icon="notebook" value={data.posts.published} label="entradas publicadas" to="/admin/publicaciones" />
            <StatCard icon="cd" value={`${data.music.visible}/${data.music.total}`} label="música visible" to="/admin/musica" />
          </div>
          <div className="admin-two">
            <Window title="Crear contenido" icon={<PixelIcon name="star" size={14} />}>
              <div className="btn-row">
                <Link className="btn btn-primary" to="/admin/eventos?editar=nuevo">+ Nuevo evento</Link>
                <Link className="btn btn-primary" to="/admin/publicaciones?editar=nuevo">+ Nueva entrada</Link>
                <Link className="btn" to="/admin/musica?editar=nuevo">+ Añadir enlace de Spotify</Link>
                <Link className="btn" to="/admin/multimedia">Subir imágenes</Link>
              </div>
              {data.music.pending > 0 && <Notice type="info">Hay {data.music.pending} elemento(s) musical(es) sin enlace de Spotify. <Link to="/admin/musica">Pégalos aquí</Link> para que aparezcan en la web.</Notice>}
            </Window>
            <Window title="Próximo evento" icon={<PixelIcon name="calendar" size={14} />}>
              {data.nextEvent ? (
                <div>
                  <p className="big-line"><strong>{data.nextEvent.title}</strong></p>
                  <p>{formatEventDate(data.nextEvent.starts_at, data.nextEvent.timezone).label}</p>
                  <p>{[data.nextEvent.venue, data.nextEvent.city].filter(Boolean).join(' · ')}</p>
                  <Link className="btn" to={`/admin/eventos?editar=${data.nextEvent.id}`}>Editar</Link>
                </div>
              ) : <Empty icon="calendar" title="No hay eventos próximos publicados" />}
            </Window>
            <Window title="Música destacada" icon={<PixelIcon name="cd" size={14} />}>
              {data.music.featured.length ? (
                <ul className="file-list">
                  {data.music.featured.map((m) => (
                    <li key={m.id}><PixelIcon name="note" size={16} /><div><strong>{m.title || '(sin título)'}</strong> <small>{m.spotify_type ? SPOTIFY_TYPE_LABELS[m.spotify_type] : 'sin enlace'} · {m.is_visible ? 'visible' : 'oculto'}</small></div></li>
                  ))}
                </ul>
              ) : <Empty icon="cd" title="Nada destacado" />}
            </Window>
          </div>
        </>
      )}
    </div>
  );
}
