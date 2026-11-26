import { describe, it, expect } from 'vitest';
import { parseSpotifyUrl, buildEmbedUrl } from '../../shared/spotify.js';

const ID = '4cOdK2wGLETKBW3PvgPWqT';

describe('parseSpotifyUrl', () => {
  it.each([
    [`https://open.spotify.com/track/${ID}`, 'track'],
    [`https://open.spotify.com/track/${ID}?si=abc123`, 'track'],
    [`https://open.spotify.com/intl-es/album/${ID}`, 'album'],
    [`https://open.spotify.com/playlist/${ID}`, 'playlist'],
    [`https://open.spotify.com/embed/artist/${ID}`, 'artist'],
    [`https://open.spotify.com/user/someone/playlist/${ID}`, 'playlist'],
    [`spotify:episode:${ID}`, 'episode'],
  ])('acepta %s', (url, type) => {
    const r = parseSpotifyUrl(url);
    expect(r.ok).toBe(true);
    expect(r.type).toBe(type);
    expect(r.url).toBe(`https://open.spotify.com/${type}/${ID}`);
    expect(r.embedUrl).toBe(`https://open.spotify.com/embed/${type}/${ID}?utm_source=generator`);
  });

  it.each([
    ['', /Pega un enlace/],
    ['hola', /no parece un enlace/],
    [`http://open.spotify.com/track/${ID}`, /https/],
    [`https://evil.com/track/${ID}`, /open\.spotify\.com/],
    [`https://open.spotify.com.evil.com/track/${ID}`, /open\.spotify\.com/],
    [`https://spotify.link/abc`, /enlaces cortos/],
    [`https://open.spotify.com/concert/${ID}`, /Tipo no admitido/],
    ['https://open.spotify.com/track/short', /identificador/],
    [`<iframe src="https://open.spotify.com/embed/track/${ID}"></iframe>`, /no el código HTML/],
    [`javascript:alert(1)`, /no parece un enlace|Solo se admiten|https/],
    [`https://user:pass@open.spotify.com/track/${ID}`, /no válido/],
  ])('rechaza %s', (url, msg) => {
    const r = parseSpotifyUrl(url);
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(msg);
  });

  it('buildEmbedUrl no acepta ids manipulados', () => {
    expect(() => buildEmbedUrl('track', `${ID}"><script>`)).toThrow();
    expect(() => buildEmbedUrl('evil', ID)).toThrow();
  });
});
