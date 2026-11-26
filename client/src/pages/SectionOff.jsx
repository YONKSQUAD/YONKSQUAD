import { Link } from 'react-router-dom';
import Window from '../components/Window.jsx';
import { Empty } from '../components/Status.jsx';
import { useSite } from '../lib/site.jsx';

/** Muestra un aviso si la sección está desactivada en Configuración. */
export default function SectionGate({ name, children }) {
  const { sections } = useSite();
  if (sections[name] !== false) return children;
  return (
    <div className="page">
      <Window title="acceso_denegado.txt">
        <Empty icon="warning" title="Esta carpeta está cerrada por ahora">
          <Link to="/">Volver a inicio</Link>
        </Empty>
      </Window>
    </div>
  );
}
