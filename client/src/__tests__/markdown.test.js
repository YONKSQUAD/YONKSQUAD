import { describe, it, expect } from 'vitest';
import { renderMarkdown } from '../lib/markdown.js';
import { parseSpotifyUrl } from '@shared/spotify.js';
import { precheck } from '../admin/MediaPicker.jsx';

describe('renderMarkdown (contenido seguro)', () => {
  it('elimina scripts, manejadores y javascript:', () => {
    const html = renderMarkdown('hola <script>alert(1)</script><img src=x onerror="alert(1)"> [x](javascript:alert(1)) <iframe src="https://evil"></iframe>');
    expect(html).not.toMatch(/<script|onerror|javascript:|<iframe/i);
  });
  it('mantiene imágenes y enlaces; los externos abren en pestaña nueva', () => {
    const html = renderMarkdown('![cartel](https://cdn.example.com/a.png)\n\n[web](https://example.com)');
    expect(html).toContain('<img src="https://cdn.example.com/a.png" alt="cartel" loading="lazy">');
    expect(html).toMatch(/<a href="https:\/\/example.com" target="_blank" rel="noopener noreferrer nofollow">web<\/a>/);
  });
});

describe('validación en el cliente', () => {
  it('la vista previa usa la misma validación de Spotify que el servidor', () => {
    expect(parseSpotifyUrl('https://open.spotify.com/album/4cOdK2wGLETKBW3PvgPWqT').ok).toBe(true);
    expect(parseSpotifyUrl('https://soundcloud.com/x').ok).toBe(false);
  });
  it('rechaza formatos y tamaños no admitidos antes de subir', () => {
    expect(precheck({ type: 'image/svg+xml', size: 10 }, 'image')).toMatch(/Formato no admitido/);
    expect(precheck({ type: 'image/png', size: 6 * 1048576 }, 'image')).toMatch(/Máximo 5 MB/);
    expect(precheck({ type: 'image/png', size: 1000 }, 'image')).toBeNull();
    expect(precheck({ type: 'application/pdf', size: 1000 }, 'document')).toBeNull();
  });
});
