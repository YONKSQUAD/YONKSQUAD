import { Link } from 'react-router-dom';
import { useSite } from '../lib/site.jsx';
import { usePageMeta } from '../lib/meta.js';
import { renderMarkdown } from '../lib/markdown.js';
import Window from '../components/Window.jsx';
import PixelIcon from '../components/PixelIcon.jsx';
import { PageTitle } from '../components/Decor.jsx';

export default function About() {
  const { settings, artist, sections } = useSite();
  usePageMeta({ title: 'sobre_mi/', description: settings?.bio?.slice(0, 150) }, artist);
  const photo = settings?.photo || settings?.hero_image;
  return (
    <div className="page">
      <PageTitle sub="Quién está detrás de esta computadora.">sobre_mi/</PageTitle>
      <div className="about-grid">
        <figure className="polaroid about-photo">
          <span className="tape" style={{ top: -10, left: '30%', transform: 'rotate(4deg)' }} />
          {photo ? <img className="photocopy" src={photo.public_url} alt={photo.alt_text || `Foto de ${artist}`} /> : <div className="photo-placeholder" aria-hidden="true"><span>FOTO</span></div>}
          <figcaption className="polaroid-cap">{artist}</figcaption>
        </figure>
        <Window title="biografia.txt" icon={<PixelIcon name="file" size={14} />} className="about-bio">
          {settings?.bio ? <div className="prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(settings.bio) }} /> : <p>Biografía pendiente.</p>}
        </Window>
        <Window title="enlaces.url" icon={<PixelIcon name="link" size={14} />} className="about-links">
          <ul className="link-list">
            {(settings?.socials || []).map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.label} ↗</a></li>)}
            {settings?.collab_url && <li><a href={settings.collab_url} target="_blank" rel="noopener noreferrer">Colaboraciones ↗</a></li>}
            {sections.contact && <li><Link to="/contacto">contacto.exe</Link></li>}
          </ul>
          {settings?.press_kit && (
            <a className="btn btn-acid mt-sm" href={settings.press_kit.public_url} target="_blank" rel="noopener noreferrer" download>
              <PixelIcon name="file" size={16} /> Descargar press kit
            </a>
          )}
        </Window>
      </div>
    </div>
  );
}
