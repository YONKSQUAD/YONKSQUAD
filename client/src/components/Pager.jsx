export default function Pager({ meta, onPage }) {
  if (!meta || meta.pages <= 1) return null;
  return (
    <nav className="pager" aria-label="Paginación">
      <button type="button" className="btn btn-sm" disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}>← anterior</button>
      <span>página {meta.page} de {meta.pages}</span>
      <button type="button" className="btn btn-sm" disabled={meta.page >= meta.pages} onClick={() => onPage(meta.page + 1)}>siguiente →</button>
    </nav>
  );
}
