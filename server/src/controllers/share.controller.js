import * as events from '../services/events.service.js';
import * as posts from '../services/posts.service.js';
import * as settings from '../services/settings.service.js';
import { formatEventDate } from '../../../shared/datetime.js';
import { HttpError } from '../lib/http.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function page({ title, description, image, url, siteName }) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:type" content="article"><meta property="og:site_name" content="${esc(siteName)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">${image ? `<meta property="og:image" content="${esc(image)}">` : ''}
<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">
<link rel="canonical" href="${esc(url)}"><meta http-equiv="refresh" content="0;url=${esc(url)}">
</head><body><p><a href="${esc(url)}">${esc(title)}</a></p><script>location.replace(${JSON.stringify(url)})</script></body></html>`;
}

/**
 * Vistas previas sociales: los bots no ejecutan JS de la SPA estática, así que
 * compartimos /share/eventos/:slug (servido por la API) con metadatos OG
 * que redirigen a la página real del sitio.
 */
export const shareController = (supa, cfg) => ({
  event: async (req, res) => {
    const db = supa.publicClient();
    const site = cfg.publicSiteUrl;
    try {
      const [s, e] = await Promise.all([settings.getSettings(db), events.getPublicEvent(db, String(req.params.slug))]);
      const when = formatEventDate(e.starts_at, e.timezone);
      res.type('html').send(page({
        title: `${e.title} · ${s.artist_name}`,
        description: `${when.label} · ${[e.venue, e.city].filter(Boolean).join(', ')}`,
        image: e.poster?.public_url,
        url: `${site}/eventos/${e.slug}`,
        siteName: s.artist_name,
      }));
    } catch (err) {
      if (err instanceof HttpError && err.status === 404) return res.redirect(302, `${site}/eventos`);
      throw err;
    }
  },
  post: async (req, res) => {
    const db = supa.publicClient();
    const site = cfg.publicSiteUrl;
    try {
      const [s, p] = await Promise.all([settings.getSettings(db), posts.getPublicPost(db, String(req.params.slug))]);
      res.type('html').send(page({
        title: `${p.title} · ${s.artist_name}`,
        description: p.excerpt,
        image: p.cover?.public_url,
        url: `${site}/diario/${p.slug}`,
        siteName: s.artist_name,
      }));
    } catch (err) {
      if (err instanceof HttpError && err.status === 404) return res.redirect(302, `${site}/diario`);
      throw err;
    }
  },
});
