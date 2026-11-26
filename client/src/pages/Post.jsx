import { Link, useParams } from 'react-router-dom';
import { api, shareUrl } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';
import { useSite } from '../lib/site.jsx';
import { usePageMeta } from '../lib/meta.js';
import { useToast } from '../lib/toast.jsx';
import { renderMarkdown } from '../lib/markdown.js';
import Window from '../components/Window.jsx';
import PixelIcon from '../components/PixelIcon.jsx';
import { Loading, ErrorBox } from '../components/Status.jsx';
import NotFound from './NotFound.jsx';

export default function Post() {
  const { slug } = useParams();
  const { artist } = useSite();
  const toast = useToast();
  const { data: p, error, loading, reload } = useApi((signal) => api.get(`/api/posts/${encodeURIComponent(slug)}`, { signal }).then((r) => r.data), [slug]);
  usePageMeta({ title: p?.title || 'diario', description: p?.excerpt, image: p?.cover?.public_url }, artist);

  if (loading) return <div className="page"><Loading label="Abriendo entrada…" /></div>;
  if (error?.status === 404) return <NotFound what="texto" back={{ to: '/diario', label: 'volver a diario.txt' }} />;
  if (error) return <div className="page"><ErrorBox error={error} onRetry={reload} /></div>;

  const share = async () => {
    const url = shareUrl('diario', p.slug);
    try {
      if (navigator.share) await navigator.share({ title: p.title, url });
      else { await navigator.clipboard.writeText(url); toast('Enlace para compartir copiado.', 'success'); }
    } catch { /* cancelado */ }
  };
  const date = new Date(p.published_at).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="page">
      <p className="crumbs"><Link to="/diario">diario.txt</Link> / {p.slug}.txt</p>
      <Window title={`${p.slug}.txt - Bloc de notas`} icon={<PixelIcon name="notebook" size={14} />} className="notepad" bodyClass="notepad-body"
        status={[date, `${p.content.length} caracteres`]}>
        <article className="post">
          <header className="post-head">
            <p className="post-date"><time dateTime={p.published_at}>{date}</time></p>
            <h1 className="mega post-title">{p.title}</h1>
            <div>{p.tags.map((t) => <Link key={t} className="tag-chip" to={`/diario?etiqueta=${encodeURIComponent(t)}`}>#{t}</Link>)}</div>
          </header>
          {p.cover && (
            <figure className="post-cover">
              <span className="tape" style={{ top: -12, left: 24, transform: 'rotate(-4deg)' }} />
              <img className="photocopy" src={p.cover.public_url} alt={p.cover.alt_text || ''} />
            </figure>
          )}
          <div className="prose lined" dangerouslySetInnerHTML={{ __html: renderMarkdown(p.content) }} />
          <footer className="btn-row mt">
            <button type="button" className="btn" onClick={share}>Compartir</button>
            <Link className="btn" to="/diario">← todas las entradas</Link>
          </footer>
        </article>
      </Window>
    </div>
  );
}
