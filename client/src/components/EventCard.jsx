import { Link } from 'react-router-dom';
import { formatEventDate } from '@shared/datetime.js';

export const STATUS_LABEL = { upcoming: 'Próximo', sold_out: 'Agotado', cancelled: 'Cancelado', finished: 'Finalizado' };

export function EventDateBlock({ event }) {
  const f = formatEventDate(event.starts_at, event.timezone);
  const d = new Date(event.starts_at);
  const day = new Intl.DateTimeFormat('es-MX', { timeZone: f.tz, day: '2-digit' }).format(d);
  const month = new Intl.DateTimeFormat('es-MX', { timeZone: f.tz, month: 'short' }).format(d).replace('.', '');
  return (
    <div className="date-block" aria-hidden="true">
      <span className="date-day">{day}</span>
      <span className="date-month">{month}</span>
    </div>
  );
}

/** Evento presentado como flyer fotocopiado. */
export default function EventCard({ event, index = 0 }) {
  const f = formatEventDate(event.starts_at, event.timezone);
  const tilt = [-1.5, 1.2, -0.6, 1.8][index % 4];
  return (
    <article className={`flyer status-${event.status}`} style={{ '--tilt': `${tilt}deg` }}>
      <span className="tape" style={{ top: -12, left: '40%', transform: 'rotate(3deg)' }} />
      <Link to={`/eventos/${event.slug}`} className="flyer-link">
        <div className="flyer-art">
          {event.poster ? (
            <img className="photocopy" src={event.poster.public_url} alt={event.poster.alt_text || `Cartel de ${event.title}`} loading="lazy" />
          ) : (
            <div className="flyer-type" aria-hidden="true"><span>{event.title}</span></div>
          )}
          <EventDateBlock event={event} />
          {event.status === 'sold_out' && <span className="stamp flyer-stamp">Agotado</span>}
          {event.status === 'cancelled' && <span className="stamp flyer-stamp">Cancelado</span>}
          {event.is_featured && <span className="sticker is-magenta flyer-star">★ destacado</span>}
        </div>
        <div className="flyer-info">
          <h3 className={event.poster ? 'flyer-title' : 'flyer-title sr-only'}>{event.title}</h3>
          <p className="flyer-meta"><time dateTime={event.starts_at}>{f.label}</time></p>
          <p className="flyer-meta">{[event.venue, event.city].filter(Boolean).join(' · ')}</p>
        </div>
      </Link>
    </article>
  );
}
