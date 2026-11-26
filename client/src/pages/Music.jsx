import { useEffect, useMemo, useState } from 'react';
import { useSite } from '../lib/site.jsx';
import { usePageMeta } from '../lib/meta.js';
import { usePlayer, PlayerSlot } from '../player/PlayerProvider.jsx';
import { SPOTIFY_TYPE_LABELS } from '@shared/spotify.js';
import Window from '../components/Window.jsx';
import PixelIcon from '../components/PixelIcon.jsx';
import { Loading, ErrorBox, Empty } from '../components/Status.jsx';
import { PageTitle } from '../components/Decor.jsx';

const TABS = [
  { id: 'all', label: 'Biblioteca', filter: () => true },
  { id: 'lists', label: 'Playlists', filter: (i) => ['playlist', 'album', 'show'].includes(i.spotify_type) },
  { id: 'fav', label: 'Favoritos', filter: (i) => i.is_featured },
];

export default function Music() {
  const { artist } = useSite();
  const { items, error, reload, current, select, setCurrentId } = usePlayer();
  const [tab, setTab] = useState('all');
  const [folder, setFolder] = useState(null);
  usePageMeta({ title: 'musica.mp3', description: `Escucha la música de ${artist}.` }, artist);

  // Cargar (sin reproducir) el destacado si aún no hay nada seleccionado
  useEffect(() => {
    if (!current && items?.length) setCurrentId((items.find((i) => i.is_featured) || items[0]).id);
  }, [current, items, setCurrentId]);

  const folders = useMemo(() => [...new Set((items || []).map((i) => i.collection).filter(Boolean))], [items]);
  const rows = (items || []).filter(TABS.find((t) => t.id === tab).filter).filter((i) => !folder || i.collection === folder);
  const featured = (items || []).filter((i) => i.is_featured);

  const onRowKey = (e, item) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(item); }
  };

  return (
    <div className="page page-music">
      <PageTitle sub="Mi biblioteca, sin orden aparente.">musica.mp3</PageTitle>
      <div className="music-sticker" aria-hidden="true"><PixelIcon name="note" size={56} /></div>

      <Window title="PLAYER v1.0" icon={<PixelIcon name="play" size={14} />} className="player-window" bodyClass="is-gray"
        status={[current ? `Seleccionado: ${current.title || SPOTIFY_TYPE_LABELS[current.spotify_type]}` : 'Nada seleccionado', `${items?.length ?? 0} elementos`]}>
        <div className="tabs" role="tablist" aria-label="Vista de la biblioteca">
          {TABS.map((t) => <button key={t.id} type="button" role="tab" className="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>)}
        </div>
        <div className="tab-panel player-panel" role="tabpanel">
          {!items && !error && <Loading label="Leyendo biblioteca…" />}
          {error && <ErrorBox error={error} onRetry={reload} />}
          {items && !items.length && (
            <Empty icon="cd" title="La biblioteca está vacía">El artista aún no ha añadido música. Vuelve pronto.</Empty>
          )}
          {items?.length > 0 && (
            <div className="player-layout">
              <nav className="folder-tree" aria-label="Carpetas">
                <ul>
                  <li><button type="button" className={`tree-item ${!folder ? 'is-active' : ''}`} onClick={() => setFolder(null)} aria-pressed={!folder}><PixelIcon name="folder" size={16} /> Toda la música</button>
                    {folders.length > 0 && (
                      <ul>
                        {folders.map((f) => (
                          <li key={f}><button type="button" className={`tree-item ${folder === f ? 'is-active' : ''}`} onClick={() => setFolder(f)} aria-pressed={folder === f}><PixelIcon name="folder" size={16} /> {f}</button></li>
                        ))}
                      </ul>
                    )}
                  </li>
                </ul>
              </nav>
              <div className="table-wrap track-table">
                <table className="table">
                  <caption className="sr-only">Elementos de la biblioteca. Selecciona uno para cargarlo en el reproductor.</caption>
                  <thead><tr><th scope="col">Título</th><th scope="col" className="hide-mobile">Artista</th><th scope="col">Tipo</th></tr></thead>
                  <tbody>
                    {rows.map((i) => (
                      <tr key={i.id} className={`row-click ${current?.id === i.id ? 'is-selected' : ''}`} tabIndex={0} onClick={() => select(i)} onKeyDown={(e) => onRowKey(e, i)}
                        aria-selected={current?.id === i.id} aria-label={`${i.title || SPOTIFY_TYPE_LABELS[i.spotify_type]}. Pulsa Enter para cargarlo.`}>
                        <td><span className="track-cell"><PixelIcon name="note" size={14} /> {i.title || '(sin título)'}</span></td>
                        <td className="hide-mobile">{i.subtitle || artist}</td>
                        <td>{SPOTIFY_TYPE_LABELS[i.spotify_type]}</td>
                      </tr>
                    ))}
                    {!rows.length && <tr><td colSpan={3}>Nada en esta vista.</td></tr>}
                  </tbody>
                </table>
              </div>
              <div className="now-playing">
                <PlayerSlot />
              </div>
            </div>
          )}
        </div>
      </Window>

      {featured.length > 0 && (
        <section className="featured-music" aria-label="Destacados">
          {featured.map((f, idx) => (
            <button key={f.id} type="button" className={`cover-card ${idx % 2 ? 'alt' : ''}`} onClick={() => select(f)}>
              {f.cover ? <img className="photocopy" src={f.cover.public_url} alt="" /> : <span className="cover-noise" aria-hidden="true" />}
              <span className="cover-title">{f.title || SPOTIFY_TYPE_LABELS[f.spotify_type]}</span>
              <span className="sr-only">Cargar en el reproductor</span>
            </button>
          ))}
          <p className="featured-hint"><PixelIcon name="note" size={28} /> Selecciona algo y dale play.</p>
        </section>
      )}
      <p className="mono-small mt">La música se reproduce con el reproductor oficial de Spotify. Según tu cuenta y país puede sonar una vista previa; usa "Abrir en Spotify" para escucharla completa. La música sigue sonando al cambiar de sección, pero recargar la página la reinicia.</p>
    </div>
  );
}
