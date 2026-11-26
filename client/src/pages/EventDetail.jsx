import { Link, useParams } from 'react-router-dom';
import { api, shareUrl } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';
import { useSite } from '../lib/site.jsx';
import { usePageMeta } from '../lib/meta.js';
import { useToast } from '../lib/toast.jsx';
import { renderMarkdown } from '../lib/markdown.js';
import { formatEventDate } from '@shared/datetime.js';
import Window from '../components/Window.jsx';
import PixelIcon from '../components/PixelIcon.jsx';
import { Loading, ErrorBox } from '../components/Status.jsx';
import { STATUS_LABEL } from '../components/EventCard.jsx';
import NotFound from './NotFound.jsx';

export default function EventDetail() {
  const { slug } = useParams();
  const { artist } = useSite();
  const toast = useToast();
  const { data: e, error, loading, reload } = useApi((signal) => api.get(`/api/events/${encodeURIComponent(slug)}`, { signal }).then((r) => r.data), [slug]);
  usePageMeta({ title: e?.title || 'evento', description: e ? `${formatEventDate(e.starts_at, e.timezone).label} · ${e.venue}` : undefined, image: e?.poster?.public_url }, artist);

  if (loading) return <div className="page"><Loading label="Abriendo flyer…" /></div>;
  if (error?.status === 404) return <NotFound what="evento" back={{ to: '/eventos', label: 'volver a eventos/' }} />;
  if (error) return <div className="page"><ErrorBox error={error} onRetry={reload} /></div>;

  const f = formatEventDate(e.starts_at, e.timezone);
  const share = async () => {
    const url = shareUrl('eventos', e.slug);
    try {
      if (navigator.share) await navigator.share({ title: e.title, url });
      else { await navigator.clipboard.writeText(url); toast('Enlace para compartir copiado.', 'success'); }
    } catch { /* cancelado */ }
  };
  const canBuy = e.ticket_url && e.status === 'upcoming';

  return (
    <div className="page">
      <p className="crumbs"><Link to="/eventos">eventos/</Link> / {e.slug}.flyer</p>
      <Window title={`${e.slug}.flyer`} icon={<PixelIcon name="calendar" size={14} />} className="event-window" status={[f.tz, STATUS_LABEL[e.status]]}>
        <div className="event-detail">
          <figure className="event-poster">
            <span className="tape" style={{ top: -12, left: '35%' }} />
            {e.poster ? <img className="photocopy" src={e.poster.public_url} alt={e.poster.alt_text || `Cartel de ${e.title}`} /> : <div className="flyer-type big" aria-hidden="true"><span>{e.title}</span></div>}
            {e.status === 'sold_out' && <span className="stamp flyer-stamp">Agotado</span>}
            {e.status === 'cancelled' && <span className="stamp flyer-stamp">Cancelado</span>}
          </figure>
          <div className="event-info">
            <h1 className="mega event-title">{e.title}</h1>
            <span className={`label-badge is-${e.status}`}>{STATUS_LABEL[e.status]}</span>
            <dl className="info-table">
              <dt>Fecha</dt><dd><time dateTime={e.starts_at}>{f.day}</time></dd>
              <dt>Hora</dt><dd>{f.time} h</dd>
              <dt>Zona horaria</dt><dd>{f.tz.replace(/_/g, ' ')}</dd>
              {e.city && <><dt>Ciudad</dt><dd>{e.city}</dd></>}
              {e.venue && <><dt>Recinto</dt><dd>{e.venue}</dd></>}
            </dl>
            <div className="btn-row">
              {canBuy && <a className="btn btn-primary" href={e.ticket_url} target="_blank" rel="noopener noreferrer">Boletos / registro ↗</a>}
              {e.ticket_url && !canBuy && <span className="btn" aria-disabled="true">{e.status === 'sold_out' ? 'Boletos agotados' : 'Venta cerrada'}</span>}
              {e.location_url && <a className="btn" href={e.location_url} target="_blank" rel="noopener noreferrer">Ver ubicación ↗</a>}
              <button type="button" className="btn" onClick={share}>Compartir</button>
            </div>
            {e.description && <div className="prose mt" dangerouslySetInnerHTML={{ __html: renderMarkdown(e.description) }} />}
          </div>
        </div>
      </Window>
    </div>
  );
}
