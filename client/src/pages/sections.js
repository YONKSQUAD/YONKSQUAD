export const SECTIONS = [
  { to: '/', label: 'Inicio', file: 'inicio.exe', icon: 'home', key: null },
  { to: '/eventos', label: 'Eventos', file: 'eventos/', icon: 'calendar', key: 'events' },
  { to: '/diario', label: 'Diario', file: 'diario.txt', icon: 'notebook', key: 'blog' },
  { to: '/musica', label: 'Música', file: 'musica.mp3', icon: 'cd', key: 'music' },
  { to: '/sobre-mi', label: 'Sobre mí', file: 'sobre_mi/', icon: 'person', key: 'about' },
  { to: '/contacto', label: 'Contacto', file: 'contacto.exe', icon: 'mail', key: 'contact' },
];

export function sectionFor(pathname) {
  const match = [...SECTIONS].reverse().find((s) => (s.to === '/' ? pathname === '/' : pathname.startsWith(s.to)));
  return match || null;
}
