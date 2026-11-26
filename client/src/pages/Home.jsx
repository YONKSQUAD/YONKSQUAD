import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';
import { useSite } from '../lib/site.jsx';
import { usePageMeta } from '../lib/meta.js';
import { usePlayer } from '../player/PlayerProvider.jsx';
import Window from '../components/Window.jsx';
import PixelIcon from '../components/PixelIcon.jsx';
import EventCard from '../components/EventCard.jsx';
import { Loading, ErrorBox, Empty } from '../components/Status.jsx';
import { ScribbleStar } from '../components/Decor.jsx';

export default function Home() {
  const { settings, artist, sections } = useSite();
  const { data, error, loading, reload } = useApi((signal) => api.get('/api/home', { signal }).then((r) => r.data), []);
  const { select } = usePlayer();
  usePageMeta({ title: 'inicio.exe', description: settings?.tagline || settings?.welcome_text?.slice(0, 150) }, artist);

  const hero = settings?.hero_image || settings?.photo;
  const quick = [
    sections.events && { to: '/eventos', icon: 'calendar', label: 'eventos/' },
    sections.blog && { to: '/diario', icon: 'notebook', label: 'diario.txt' },
    sections.music && { to: '/musica', icon: 'cd', label: 'musica.mp3' },
    sections.contact && { to: '/contacto', icon: 'mail', label: 'contacto.exe' },
  ].filter(Boolean);

  return (
    <div className="page page-home">
      <header className="home-hero">
        <div className="home-name-wrap">
          <p className="home-kicker">C:\&gt; abriendo la computadora de</p>
          <h1 className="home-name" style={{ '--len': Math.max(5, ...artist.split(/\s+/).map((w) => w.length)) }}>{artist}</h1>
          <ScribbleStar className="scribble-star home-star" />
          {settings?.tagline && <p className="home-tagline"><span className="sticker">{settings.tagline}</span></p>}
        </div>
        <figure className="home-photo">
          <span className="tape" style={{ top: -12, left: 20, transform: 'rotate(-8deg)' }} />
          <span className="tape" style={{ bottom: -10, right: 16, transform: 'rotate(10deg)' }} />
          {hero ? <img className="photocopy" src={hero.public_url} alt={hero.alt_text || `Foto de ${artist}`} /> : <div className="photo-placeholder big" aria-hidden="true"><span>FOTO /<br />COLLAGE</span></div>}
        </figure>
      </header>

      <div className="home-grid">
        <Window title="bienvenida.txt" icon={<PixelIcon name="file" size={14} />} collapsible className="home-welcome" status={['Bloc de notas', 'UTF-8']}>
          {settings?.welcome_title && <h2 className="welcome-title">{settings.welcome_title}</h2>}
          <p className="welcome-text">{settings?.welcome_text || 'Configura el mensaje de bienvenida desde el panel de control.'}</p>
          <nav className="quick-icons" aria-label="Accesos rápidos">
            {quick.map((q) => (
              <Link key={q.to} to={q.to} className="quick-icon"><PixelIcon name={q.icon} size={36} /><span>{q.label}</span></Link>
            ))}
          </nav>
          {settings?.socials?.length > 0 && (
            <p className="home-socials">
              redes: {settings.socials.map((s, i) => (
                <span key={s.url}>{i > 0 && ' · '}<a href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a></span>
              ))}
            </p>
          )}
        </Window>

        {loading && <Loading />}
        {error && <ErrorBox error={error} onRetry={reload} />}
        {data && (
          <>
            {sections.events && (
              <Window title="proximo_evento.flyer" icon={<PixelIcon name="calendar" size={14} />} collapsible className="home-event">
                {data.featuredEvent ? (
                  <>
                    <EventCard event={data.featuredEvent} />
                    <p className="mt-sm"><Link to="/eventos">ver todos los eventos →</Link></p>
                  </>
                ) : (
                  <Empty icon="calendar" title="No hay eventos próximos">Vuelve pronto o revisa el <Link to="/eventos?archivo=1">archivo</Link>.</Empty>
                )}
              </Window>
            )}

            {sections.blog && (
              <Window title="ultimas_entradas.log" icon={<PixelIcon name="notebook" size={14} />} collapsible className="home-posts">
                {data.latestPosts.length ? (
                  <ul className="file-list">
                    {data.latestPosts.map((p) => (
                      <li key={p.id}>
                        <PixelIcon name="file" size={18} />
                        <div>
                          <Link to={`/diario/${p.slug}`} className="file-link">{p.title}</Link>
                          <small>{new Date(p.published_at).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })}{p.excerpt ? ` — ${p.excerpt}` : ''}</small>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : <Empty icon="notebook" title="El diario está vacío" />}
                <p className="mt-sm"><Link to="/diario">abrir diario.txt →</Link></p>
              </Window>
            )}

            {sections.music && (
              <Window title="musica.mp3" icon={<PixelIcon name="cd" size={14} />} collapsible className="home-music" bodyClass="is-black">
                <p className="home-music-cta">▶ pon algo de música mientras exploras</p>
                {data.featuredMusic.length ? (
                  <ul className="home-tracks">
                    {data.featuredMusic.map((m) => (
                      <li key={m.id}>
                        <button type="button" className="btn btn-acid btn-sm" onClick={() => select(m)} aria-label={`Cargar ${m.title || 'elemento'} en el reproductor`}>▶ cargar</button>
                        <span>{m.title || m.spotify_type}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <Link to="/musica" className="btn btn-primary">Abrir reproductor</Link>
              </Window>
            )}
          </>
        )}
      </div>
    </div>
  );
}
