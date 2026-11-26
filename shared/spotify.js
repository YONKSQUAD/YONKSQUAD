// Validación de enlaces de Spotify y construcción de embeds.
// Compartido por el servidor (validación definitiva) y el cliente (vista previa).
// Nunca aceptamos HTML: solo URLs de open.spotify.com o URIs spotify:tipo:id.

export const SPOTIFY_TYPES = ['track', 'album', 'playlist', 'artist', 'episode', 'show'];

export const SPOTIFY_TYPE_LABELS = {
  track: 'Canción',
  album: 'Álbum',
  playlist: 'Playlist',
  artist: 'Artista',
  episode: 'Episodio',
  show: 'Podcast',
};

const ID_RE = /^[A-Za-z0-9]{22}$/;
const ALLOWED_HOSTS = new Set(['open.spotify.com']);

/**
 * @param {string} input
 * @returns {{ ok: true, type: string, id: string, url: string, embedUrl: string } | { ok: false, error: string }}
 */
export function parseSpotifyUrl(input) {
  if (typeof input !== 'string' || !input.trim()) {
    return { ok: false, error: 'Pega un enlace de Spotify.' };
  }
  const raw = input.trim();
  if (raw.length > 500) return { ok: false, error: 'El enlace es demasiado largo.' };
  if (/[<>"']/.test(raw)) {
    return { ok: false, error: 'Pega solo el enlace (https://open.spotify.com/...), no el código HTML del embed.' };
  }

  let type;
  let id;

  if (raw.startsWith('spotify:')) {
    const parts = raw.split(':');
    if (parts.length !== 3) return { ok: false, error: 'URI de Spotify no reconocida.' };
    [, type, id] = parts;
  } else {
    let url;
    try {
      url = new URL(raw);
    } catch {
      return { ok: false, error: 'Eso no parece un enlace. Debe empezar por https://open.spotify.com/' };
    }
    if (url.protocol !== 'https:') return { ok: false, error: 'El enlace debe usar https.' };
    if (url.username || url.password || url.port) return { ok: false, error: 'Enlace no válido.' };
    if (!ALLOWED_HOSTS.has(url.hostname.toLowerCase())) {
      if (/spotify\.link$|spoti\.fi$/.test(url.hostname)) {
        return { ok: false, error: 'Los enlaces cortos (spotify.link) no se admiten. Abre el enlace y copia la dirección completa de open.spotify.com.' };
      }
      return { ok: false, error: 'Solo se admiten enlaces de open.spotify.com.' };
    }
    let segments = url.pathname.split('/').filter(Boolean);
    // Prefijos regionales: /intl-es/track/...
    if (segments[0] && /^intl-[a-z]{2}(-[a-z]{2})?$/i.test(segments[0])) segments = segments.slice(1);
    // Formato embed ya construido: /embed/track/...
    if (segments[0] === 'embed') segments = segments.slice(1);
    // Playlists antiguas: /user/xxx/playlist/ID
    if (segments[0] === 'user' && segments[2] === 'playlist') segments = segments.slice(2);
    if (segments.length !== 2) {
      return { ok: false, error: 'No reconozco este enlace. Copia el enlace con "Compartir → Copiar enlace" en Spotify.' };
    }
    [type, id] = segments;
  }

  if (!SPOTIFY_TYPES.includes(type)) {
    return { ok: false, error: `Tipo no admitido (${String(type).slice(0, 20)}). Usa canciones, álbumes, playlists, artistas, episodios o podcasts.` };
  }
  if (!ID_RE.test(id || '')) return { ok: false, error: 'El identificador del enlace no es válido.' };

  return {
    ok: true,
    type,
    id,
    url: `https://open.spotify.com/${type}/${id}`,
    embedUrl: buildEmbedUrl(type, id),
  };
}

export function buildEmbedUrl(type, id) {
  if (!SPOTIFY_TYPES.includes(type) || !ID_RE.test(id)) throw new Error('Spotify type/id inválido');
  return `https://open.spotify.com/embed/${type}/${id}?utm_source=generator`;
}

/** Altura recomendada del embed oficial. */
export function embedHeight(type, compact = false) {
  if (compact) return type === 'track' || type === 'episode' ? 80 : 152;
  return type === 'track' || type === 'episode' ? 152 : 352;
}
