import { useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';
import { useSite } from '../lib/site.jsx';
import { usePageMeta } from '../lib/meta.js';
import Window from '../components/Window.jsx';
import PixelIcon from '../components/PixelIcon.jsx';
import EventCard from '../components/EventCard.jsx';
import Pager from '../components/Pager.jsx';
import { Loading, ErrorBox, Empty } from '../components/Status.jsx';
import { PageTitle } from '../components/Decor.jsx';

export default function Events() {
  const { artist } = useSite();
  const [params, setParams] = useSearchParams();
  const past = params.get('archivo') === '1';
  const page = Math.max(1, Number(params.get('pagina')) || 1);
  const { data, error, loading, reload } = useApi(
    (signal) => api.get(`/api/events?scope=${past ? 'past' : 'upcoming'}&page=${page}&limit=12`, { signal }),
    [past, page]
  );
  usePageMeta({ title: 'eventos/', description: `Próximas fechas y archivo de eventos de ${artist}.` }, artist);

  const setTab = (archivo) => setParams(archivo ? { archivo: '1' } : {});
  return (
    <div className="page">
      <PageTitle sub="Fechas, tocadas y fiestas. Pega el flyer en tu pared.">eventos/</PageTitle>
      <Window title={`C:\\eventos\\${past ? 'archivo' : 'proximos'}`} icon={<PixelIcon name="folder" size={14} />} bodyClass="is-gray"
        status={[data ? `${data.meta.total} objeto(s)` : 'Leyendo carpeta…', past ? 'archivo' : 'próximos']}>
        <div className="tabs" role="tablist" aria-label="Tipo de eventos">
          <button type="button" role="tab" className="tab" aria-selected={!past} onClick={() => setTab(false)}>Próximos</button>
          <button type="button" role="tab" className="tab" aria-selected={past} onClick={() => setTab(true)}>Archivo</button>
        </div>
        <div className="tab-panel events-panel" role="tabpanel">
          {loading && <Loading label="Buscando flyers…" />}
          {error && <ErrorBox error={error} onRetry={reload} />}
          {data && !data.data.length && (
            <Empty icon="calendar" title={past ? 'Todavía no hay eventos archivados' : 'No hay eventos próximos'}>
              {past ? 'Aquí aparecerán las fechas pasadas.' : 'Vuelve pronto: se anuncian aquí primero.'}
            </Empty>
          )}
          {data && data.data.length > 0 && (
            <div className="flyer-grid">
              {data.data.map((e, i) => <EventCard key={e.id} event={e} index={i} />)}
            </div>
          )}
          <Pager meta={data?.meta} onPage={(p) => setParams({ ...(past ? { archivo: '1' } : {}), pagina: String(p) })} />
        </div>
      </Window>
    </div>
  );
}
