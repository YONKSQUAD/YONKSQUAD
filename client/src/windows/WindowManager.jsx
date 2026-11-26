import { createContext, useCallback, useContext, useMemo, useState } from 'react';

// Estado de las ventanas principales del "escritorio".
// browser: la ventana ARTISTA.EXE con las secciones.
// player:  el reproductor flotante (se mantiene montado al navegar).
const INITIAL = {
  browser: { minimized: false, maximized: false, closed: false },
  player: { minimized: false, closed: false, pos: null },
  order: ['player', 'browser'], // el último está al frente
};
const KEY = 'artista.windows.v1';

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved?.browser && saved?.player) return { ...INITIAL, browser: { ...INITIAL.browser, maximized: !!saved.browser.maximized }, player: { ...INITIAL.player, pos: saved.player.pos || null } };
  } catch { /* almacenamiento no disponible */ }
  return INITIAL;
}
function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify({ browser: state.browser, player: { pos: state.player.pos } })); } catch { /* ignorar */ }
}

const Ctx = createContext(null);
export const useWindows = () => useContext(Ctx);

export function WindowManagerProvider({ children }) {
  const [state, setState] = useState(load);

  const update = useCallback((fn) => setState((s) => { const next = fn(s); save(next); return next; }), []);

  const api = useMemo(() => ({
    state,
    focus: (id) => update((s) => ({ ...s, order: [...s.order.filter((x) => x !== id), id], [id]: { ...s[id], minimized: false, closed: false } })),
    minimize: (id) => update((s) => ({ ...s, [id]: { ...s[id], minimized: true }, order: [id, ...s.order.filter((x) => x !== id)] })),
    close: (id) => update((s) => ({ ...s, [id]: { ...s[id], closed: true, minimized: false } })),
    open: (id) => update((s) => ({ ...s, [id]: { ...s[id], closed: false, minimized: false }, order: [...s.order.filter((x) => x !== id), id] })),
    toggleMaximize: () => update((s) => ({ ...s, browser: { ...s.browser, maximized: !s.browser.maximized } })),
    setPlayerPos: (pos) => update((s) => ({ ...s, player: { ...s.player, pos } })),
    /** Botón de la barra de tareas: restaura, enfoca o minimiza. */
    taskbarClick: (id) => update((s) => {
      const w = s[id];
      const front = s.order[s.order.length - 1] === id;
      if (w.closed || w.minimized) return { ...s, [id]: { ...w, closed: false, minimized: false }, order: [...s.order.filter((x) => x !== id), id] };
      if (front) return { ...s, [id]: { ...w, minimized: true }, order: [id, ...s.order.filter((x) => x !== id)] };
      return { ...s, order: [...s.order.filter((x) => x !== id), id] };
    }),
    resetLayout: () => update((s) => ({ ...INITIAL, player: { ...INITIAL.player, closed: s.player.closed } })),
    zIndex: (id) => 100 + state.order.indexOf(id),
    isFront: (id) => state.order[state.order.length - 1] === id,
  }), [state, update]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
