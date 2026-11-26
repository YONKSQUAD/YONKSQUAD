import { useEffect } from 'react';

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content || '');
}

/** Título y metadatos básicos por página (para navegadores y bots que ejecutan JS). */
export function usePageMeta({ title, description, image }, siteName) {
  useEffect(() => {
    const full = title ? `${title} · ${siteName || 'YNKY.EXE'}` : siteName || 'YNKY.EXE';
    document.title = full;
    setMeta('property', 'og:title', full);
    if (description !== undefined) {
      setMeta('name', 'description', description);
      setMeta('property', 'og:description', description);
    }
    if (image) setMeta('property', 'og:image', image);
  }, [title, description, image, siteName]);
}
