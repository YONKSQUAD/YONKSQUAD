import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { usePageMeta } from '../lib/meta.js';
import { useSite } from '../lib/site.jsx';
import Window from '../components/Window.jsx';
import PixelIcon from '../components/PixelIcon.jsx';
import { Loading, ErrorBox, Notice } from '../components/Status.jsx';
import { AdminTitle } from './AdminLayout.jsx';
import MediaPicker from './MediaPicker.jsx';
import { useForm, fieldProps, FieldError } from './form.jsx';

const SECTION_LABELS = { events: 'eventos/', blog: 'diario.txt', music: 'musica.mp3', about: 'sobre_mi/', contact: 'contacto.exe' };
const MEDIA_FIELDS = ['hero_image', 'photo', 'logo', 'press_kit', 'background_image'];

export default function SettingsAdmin({ section = 'general' }) {
  const appearance = section === 'appearance';
  usePageMeta({ title: appearance ? 'Apariencia · Panel' : 'Configuración · Panel' });
  const { setSettings } = useSite();
  const form = useForm(null);
  const [loadError, setLoadError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [formError, setFormError] = useState(null);

  const load = () => {
    setLoadError(null);
    api.admin.get('/settings').then((r) => form.setValues({ ...r.data, admin_notes: r.data.private?.admin_notes || '' })).catch(setLoadError);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, []);

  if (loadError) return <ErrorBox error={loadError} onRetry={load} />;
  if (!form.values) return <Loading />;
  const v = form.values;

  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setSaved(false); setFormError(null);
    let body;
    if (appearance) {
      body = {
        accent_primary: v.accent_primary, accent_secondary: v.accent_secondary, accent_tertiary: v.accent_tertiary,
        background_style: v.background_style,
        ...Object.fromEntries(['hero_image', 'photo', 'logo', 'background_image'].map((k) => [k === 'hero_image' ? 'hero_image_id' : `${k}_id`, v[k]?.id || null])),
      };
    } else {
      body = {
        artist_name: v.artist_name, tagline: v.tagline, welcome_title: v.welcome_title, welcome_text: v.welcome_text, bio: v.bio,
        contact_email: v.contact_email || null, collab_url: v.collab_url || null,
        socials: v.socials.filter((s) => s.label || s.url), press_kit_id: v.press_kit?.id || null,
        default_timezone: v.default_timezone, sections: v.sections,
        private: { admin_notes: v.admin_notes },
      };
    }
    try {
      const { data } = await api.admin.put('/settings', body);
      form.setValues({ ...data, admin_notes: data.private?.admin_notes || '' });
      const { private: _p, ...pub } = data;
      setSettings(pub);
      setSaved(true);
    } catch (err) {
      form.setErrors(err.fields || {});
      setFormError(err.message);
    } finally { setBusy(false); }
  };

  const setSocial = (i, key, value) => form.setValues((s) => ({ ...s, socials: s.socials.map((x, j) => (j === i ? { ...x, [key]: value } : x)) }));

  return (
    <div>
      <AdminTitle crumb={appearance ? 'Apariencia' : 'Configuración'}>{appearance ? 'Apariencia' : 'Configuración'}</AdminTitle>
      <form onSubmit={save} noValidate>
        {appearance ? (
          <div className="admin-two">
            <Window title="Colores de acento" icon={<PixelIcon name="star" size={14} />}>
              {[['accent_primary', 'Principal (azul eléctrico)'], ['accent_secondary', 'Secundario (magenta)'], ['accent_tertiary', 'Terciario (amarillo ácido)']].map(([k, l]) => (
                <div className="field color-field" key={k}>
                  <label htmlFor={k}>{l}</label>
                  <div className="btn-row"><input type="color" id={k} value={v[k]} onChange={form.set(k)} /><input className="input mono" style={{ maxWidth: 120 }} aria-label={`${l} en hexadecimal`} value={v[k]} onChange={form.set(k)} /></div>
                  <FieldError form={form} name={k} />
                </div>
              ))}
              <div className="swatches" aria-hidden="true">
                <span style={{ background: v.accent_primary }} /><span style={{ background: v.accent_secondary }} /><span style={{ background: v.accent_tertiary }} />
              </div>
            </Window>
            <Window title="Fondo del escritorio" icon={<PixelIcon name="computer" size={14} />}>
              <div className="field">
                <label htmlFor="bg">Estilo</label>
                <select id="bg" className="select" value={v.background_style} onChange={form.set('background_style')}>
                  <option value="noise">Negro con ruido de fotocopia</option><option value="grid">Rejilla</option><option value="stars">Estrellas pixeladas</option><option value="image">Imagen propia</option>
                </select>
              </div>
              {v.background_style === 'image' && <MediaPicker label="Imagen de fondo" value={v.background_image} onChange={form.set('background_image')} />}
            </Window>
            <Window title="Fotografías y logo" icon={<PixelIcon name="image" size={14} />} className="span-2">
              <div className="picker-row">
                <MediaPicker label="Logo (sustituye al sticker de texto)" value={v.logo} onChange={form.set('logo')} />
                <MediaPicker label="Foto / collage de inicio" value={v.hero_image} onChange={form.set('hero_image')} />
                <MediaPicker label="Foto del artista" value={v.photo} onChange={form.set('photo')} />
              </div>
            </Window>
          </div>
        ) : (
          <div className="admin-two">
            <Window title="Identidad y textos de inicio" icon={<PixelIcon name="person" size={14} />}>
              <div className="field"><label htmlFor="artist_name">Nombre del artista</label><input className="input" maxLength={80} {...fieldProps(form, 'artist_name')} /><FieldError form={form} name="artist_name" /></div>
              <div className="field"><label htmlFor="tagline">Frase corta</label><input className="input" maxLength={160} {...fieldProps(form, 'tagline')} /></div>
              <div className="field"><label htmlFor="welcome_title">Título de bienvenida</label><input className="input" maxLength={120} {...fieldProps(form, 'welcome_title')} /></div>
              <div className="field"><label htmlFor="welcome_text">Mensaje de bienvenida</label><textarea className="textarea" maxLength={2000} {...fieldProps(form, 'welcome_text')} /></div>
            </Window>
            <Window title="Biografía" icon={<PixelIcon name="file" size={14} />}>
              <div className="field"><label htmlFor="bio">Biografía (Markdown)</label><textarea className="textarea" rows={10} maxLength={10000} {...fieldProps(form, 'bio')} /></div>
              <MediaPicker label="Press kit (PDF, opcional)" kind="document" value={v.press_kit} onChange={form.set('press_kit')} />
            </Window>
            <Window title="Contacto y redes" icon={<PixelIcon name="mail" size={14} />}>
              <div className="field"><label htmlFor="contact_email">Correo de contacto</label><input className="input" type="email" {...fieldProps(form, 'contact_email')} /><FieldError form={form} name="contact_email" /></div>
              <div className="field"><label htmlFor="collab_url">Enlace para colaboraciones</label><input className="input" type="url" placeholder="https://…" {...fieldProps(form, 'collab_url')} /><FieldError form={form} name="collab_url" /></div>
              <fieldset className="group">
                <legend>Redes sociales</legend>
                {v.socials.map((s, i) => (
                  <div className="social-row" key={i}>
                    <input className="input" aria-label={`Nombre de la red ${i + 1}`} placeholder="Instagram" value={s.label} onChange={(e) => setSocial(i, 'label', e.target.value)} />
                    <input className="input" aria-label={`Enlace de la red ${i + 1}`} placeholder="https://…" value={s.url} onChange={(e) => setSocial(i, 'url', e.target.value)} aria-invalid={form.errors[`socials.${i}.url`] ? 'true' : undefined} />
                    <button type="button" className="btn btn-sm btn-icon" aria-label={`Quitar red ${i + 1}`} onClick={() => form.setValues((st) => ({ ...st, socials: st.socials.filter((_, j) => j !== i) }))}>✕</button>
                    {(form.errors[`socials.${i}.url`] || form.errors[`socials.${i}.label`]) && <span className="error-text">{form.errors[`socials.${i}.url`] || form.errors[`socials.${i}.label`]}</span>}
                  </div>
                ))}
                <button type="button" className="btn btn-sm" disabled={v.socials.length >= 12} onClick={() => form.setValues((st) => ({ ...st, socials: [...st.socials, { label: '', url: '' }] }))}>+ Añadir red</button>
              </fieldset>
            </Window>
            <Window title="Secciones y opciones" icon={<PixelIcon name="gear" size={14} />}>
              <fieldset className="group">
                <legend>Secciones visibles</legend>
                {Object.entries(SECTION_LABELS).map(([k, l]) => (
                  <label key={k} className="check"><input type="checkbox" checked={v.sections[k] !== false} onChange={(e) => form.setValues((st) => ({ ...st, sections: { ...st.sections, [k]: e.target.checked } }))} /> {l}</label>
                ))}
              </fieldset>
              <div className="field"><label htmlFor="default_timezone">Zona horaria por defecto para nuevos eventos</label><input className="input" {...fieldProps(form, 'default_timezone')} /><span className="hint">Formato IANA, p. ej. America/Mexico_City</span><FieldError form={form} name="default_timezone" /></div>
              <div className="field"><label htmlFor="admin_notes">Notas privadas (solo administradores)</label><textarea className="textarea" rows={3} {...fieldProps(form, 'admin_notes')} /></div>
            </Window>
          </div>
        )}
        <div className="sticky-save">
          {saved && <Notice type="success">✔ Cambios guardados. Ya se reflejan en la web.</Notice>}
          {formError && <Notice type="error">{formError}</Notice>}
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar cambios'}</button>
        </div>
      </form>
    </div>
  );
}

export { MEDIA_FIELDS };
