// Elementos gráficos originales: estrella garabateada, flores de puntos, cinta.
export function ScribbleStar({ className = 'scribble-star' }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M50 6 L62 40 L96 40 L68 60 L80 94 L50 72 L20 94 L32 60 L4 40 L38 40 Z" />
      <path d="M46 14 L58 44 L88 44 L64 62 L74 88" opacity=".7" />
    </svg>
  );
}

export function DotFlower({ className = '' }) {
  return (
    <svg className={`dot-flower ${className}`} viewBox="0 0 60 150" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="2 4" strokeLinecap="round">
      <circle cx="30" cy="22" r="7" />
      <circle cx="30" cy="8" r="7" /><circle cx="44" cy="20" r="7" /><circle cx="38" cy="36" r="7" /><circle cx="22" cy="36" r="7" /><circle cx="16" cy="20" r="7" />
      <path d="M30 44 C 28 80, 34 110, 30 148" />
      <path d="M30 100 C 18 92, 10 80, 8 70 C 20 76, 28 86, 30 98" />
      <path d="M31 118 C 44 108, 52 96, 54 86 C 42 92, 34 104, 31 116" />
    </svg>
  );
}

export function Bolt({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 24 32" aria-hidden="true"><path d="M14 0 L2 18 h8 L6 32 L22 12 h-9 z" fill="currentColor" stroke="#000" strokeWidth="1.5" /></svg>
  );
}

// Pega esta función en client/src/components/Decor.jsx, debajo de la función Bolt.
export function Skull({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges">
      <path fill="currentColor" stroke="#000" strokeWidth="1"
        d="M4 1h8v1h1v1h1v6h-1v2h-2v3H5v-3H3V9H2V3h1V2h1z" />
      <path fill="#000" d="M4 5h3v3H4zM9 5h3v3H9zM7 9h2v1H7zM6 12h1v2H6zM9 12h1v2H9z" />
    </svg>
  );
}


export function PageTitle({ children, sub, star = true }) {
  return (
    <header className="page-head">
      <div className="mega-wrap">
        <h1 className="mega">{children}</h1>
        {star && <ScribbleStar />}
      </div>
      {sub && <p className="mega-sub">{sub}</p>}
    </header>
  );
}
