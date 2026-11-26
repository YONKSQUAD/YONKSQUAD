import { useSite } from '../lib/site.jsx';
import { usePageMeta } from '../lib/meta.js';
import { useToast } from '../lib/toast.jsx';
import Window from '../components/Window.jsx';
import PixelIcon from '../components/PixelIcon.jsx';
import { PageTitle } from '../components/Decor.jsx';
import { Empty } from '../components/Status.jsx';

export default function Contact() {
  const { settings, artist } = useSite();
  const toast = useToast();
  usePageMeta({ title: 'contacto.exe', description: `Contacto y colaboraciones con ${artist}.` }, artist);
  const email = settings?.contact_email;
  const copy = async () => {
    try { await navigator.clipboard.writeText(email); toast('Correo copiado.', 'success'); } catch { toast('No se pudo copiar.', 'error'); }
  };
  return (
    <div className="page">
      <PageTitle sub="Bookings, prensa, colaboraciones o un hola.">contacto.exe</PageTitle>
      <div className="contact-grid">
        <Window title="Nuevo mensaje" icon={<PixelIcon name="mail" size={14} />} className="contact-mail">
          {email ? (
            <>
              <div className="mail-field"><span>Para:</span> <strong>{email}</strong></div>
              <div className="btn-row mt-sm">
                <a className="btn btn-primary" href={`mailto:${email}`}>Escribir correo</a>
                <button type="button" className="btn" onClick={copy}>Copiar dirección</button>
              </div>
            </>
          ) : <Empty icon="mail" title="Correo no configurado" />}
          {settings?.collab_url && (
            <p className="mt">¿Propuesta de colaboración? <a href={settings.collab_url} target="_blank" rel="noopener noreferrer">Llena el formulario de colaboraciones ↗</a></p>
          )}
        </Window>
        <Window title="redes.lnk" icon={<PixelIcon name="link" size={14} />} className="contact-social">
          <div className="social-stickers">
            {(settings?.socials || []).map((s, i) => (
              <a key={s.url} className={`sticker ${['', 'is-magenta', 'is-blue', 'is-pink'][i % 4]}`} style={{ transform: `rotate(${[-4, 3, -2, 5][i % 4]}deg)` }} href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a>
            ))}
            {!settings?.socials?.length && <p>Sin redes configuradas.</p>}
          </div>
        </Window>
      </div>
    </div>
  );
}
