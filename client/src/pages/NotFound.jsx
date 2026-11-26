import { Link } from 'react-router-dom';
import Window from '../components/Window.jsx';
import PixelIcon from '../components/PixelIcon.jsx';
import { usePageMeta } from '../lib/meta.js';

export default function NotFound({ what = 'archivo', back = { to: '/', label: 'volver a inicio.exe' } }) {
  usePageMeta({ title: '404' });
  return (
    <div className="page page-404">
      <Window title="Error" className="err-window" icon={<PixelIcon name="warning" size={14} />}>
        <div className="err-body">
          <PixelIcon name="warning" size={48} />
          <div>
            <p className="mega err-code">404</p>
            <p>No se encuentra el {what}. Puede que se haya movido a la papelera o que nunca existiera.</p>
            <p className="mono-small">C:\&gt; dir {typeof window !== 'undefined' ? window.location.pathname : ''}<br />Archivo no encontrado</p>
            <Link to={back.to} className="btn btn-primary">{back.label}</Link>
          </div>
        </div>
      </Window>
    </div>
  );
}
