import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from './api.js';

const SiteCtx = createContext(null);
export const useSite = () => useContext(SiteCtx);

const ACCENT_VARS = { accent_primary: '--blue', accent_secondary: '--magenta', accent_tertiary: '--acid' };

export function applyTheme(settings) {
  if (!settings) return;
  const root = document.documentElement;
  for (const [key, cssVar] of Object.entries(ACCENT_VARS)) if (settings[key]) root.style.setProperty(cssVar, settings[key]);
  root.dataset.bg = settings.background_style || 'noise';
  if (settings.background_style === 'image' && settings.background_image?.public_url) {
    root.style.setProperty('--bg-image', `url("${encodeURI(settings.background_image.public_url)}")`);
  } else root.style.removeProperty('--bg-image');
}

export function SiteProvider({ children }) {
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get('/api/settings');
      setSettings(data);
      applyTheme(data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const sections = settings?.sections || { events: true, blog: true, music: true, about: true, contact: true };
  const artist = settings?.artist_name || 'ARTISTA';
  const exeName = `${artist.replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_|_$/g, '').toUpperCase() || 'ARTISTA'}.EXE`;

  return (
    <SiteCtx.Provider value={{ settings, error, loading, reload: load, sections, artist, exeName, setSettings: (s) => { setSettings(s); applyTheme(s); } }}>
      {children}
    </SiteCtx.Provider>
  );
}
