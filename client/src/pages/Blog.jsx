import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';
import { useSite } from '../lib/site.jsx';
import { usePageMeta } from '../lib/meta.js';
import Window from '../components/Window.jsx';
import PixelIcon from '../components/PixelIcon.jsx';
import Pager from '../components/Pager.jsx';
import { Loading, ErrorBox, Empty } from '../components/Status.jsx';
import { PageTitle } from '../components/Decor.jsx';

const fmt = (d) => new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' });

export default function Blog() {
  const { artist } = useSite();
  const [params, setParams] = useSearchParams();
  const tag = params.get('etiqueta') || '';
  const page = Math.max(1, Number(params.get('pagina')) || 1);
  const { data, error, loading, reload } = useApi(
    (signal) => api.get(`/api/posts?page=${page}&limit=10${tag ? `&tag=${encodeURIComponent(tag)}` : ''}`, { signal }),
    [tag, page]
  );
  usePageMeta({ title: 'diario.txt', description: `Diario digital de ${artist}.` }, artist);

  const featured = data?.data.filter((p) => p.is_featured) || [];
  const rest = data?.data || [];

  return (
    <div className="page">
      <PageTitle sub="Notas, crónicas y cosas que no caben en un post.">diario.txt</PageTitle>
      <Window title="diario.txt - Bloc de notas" icon={<PixelIcon name="notebook" size={14} />} className="notepad" bodyClass="notepad-body"
        status={[tag ? `etiqueta: ${tag}` : 'todas las entradas', data ? `${data.meta.total} entradas` : '…']}>
        {tag && <p className="notice is-info">Filtrando por <strong>#{tag}</strong> · <Link to="/diario">quitar filtro</Link></p>}
        {loading && <Loading label="Abriendo diario…" />}
        {error && <ErrorBox error={error} onRetry={reload} />}
        {data && !rest.length && <Empty icon="notebook" title="Aún no hay entradas">Pronto habrá algo escrito aquí.</Empty>}

        {featured.length > 0 && page === 1 && !tag && (
          <div className="featured-posts">
            {featured.map((p) => (
              <Link key={p.id} to={`/diario/${p.slug}`} className="polaroid">
                <span className="tape" style={{ top: -10, left: '30%' }} />
                {p.cover ? <img className="photocopy" src={p.cover.public_url} alt={p.cover.alt_text || ''} loading="lazy" /> : <div className="polaroid-blank" aria-hidden="true">★</div>}
                <span className="polaroid-cap">★ {p.title}</span>
              </Link>
            ))}
          </div>
        )}

        {rest.length > 0 && (
          <ol className="diary-list">
            {rest.map((p) => (
              <li key={p.id} className="diary-entry">
                <time dateTime={p.published_at}>[{fmt(p.published_at)}]</time>
                <div>
                  <h2 className="diary-title"><Link to={`/diario/${p.slug}`}>{p.title}</Link>{p.is_featured && <span className="sr-only"> (destacada)</span>}</h2>
                  {p.excerpt && <p className="diary-excerpt">{p.excerpt}</p>}
                  <div>{p.tags.map((t) => <Link key={t} className="tag-chip" to={`/diario?etiqueta=${encodeURIComponent(t)}`}>#{t}</Link>)}</div>
                </div>
              </li>
            ))}
          </ol>
        )}
        <Pager meta={data?.meta} onPage={(n) => setParams({ ...(tag ? { etiqueta: tag } : {}), pagina: String(n) })} />
      </Window>
    </div>
  );
}
