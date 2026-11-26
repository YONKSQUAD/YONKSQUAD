// Fechas: se guardan en UTC (timestamptz) junto a la zona horaria IANA del evento.
// Se muestran siempre en la zona del evento, sin depender de la del visitante.

export const DEFAULT_TIMEZONE = 'America/Mexico_City';

export function isValidTimeZone(tz) {
  if (typeof tz !== 'string' || !tz) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

function partsInZone(date, timeZone) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const out = {};
  for (const p of fmt.formatToParts(date)) if (p.type !== 'literal') out[p.type] = Number(p.value);
  return out;
}

/** Diferencia (ms) entre la hora local de `timeZone` y UTC en ese instante. */
function offsetMs(date, timeZone) {
  const p = partsInZone(date, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/**
 * Convierte una hora "de pared" ("2026-12-31T22:00") en la zona dada a un ISO UTC.
 * @returns {string|null}
 */
export function localToUtcISO(local, timeZone) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(local || '');
  if (!m || !isValidTimeZone(timeZone)) return null;
  const [, y, mo, d, h, mi, s] = m.map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi, s || 0);
  // Dos pasadas para cubrir cambios de horario.
  let ts = guess - offsetMs(new Date(guess), timeZone);
  ts = guess - offsetMs(new Date(ts), timeZone);
  const back = partsInZone(new Date(ts), timeZone);
  if (back.year !== y || back.month !== mo || back.day !== d) return null;
  return new Date(ts).toISOString();
}

/** ISO UTC -> "YYYY-MM-DDTHH:mm" en la zona dada (para <input type="datetime-local">). */
export function utcToLocalInput(iso, timeZone) {
  if (!iso) return '';
  const p = partsInZone(new Date(iso), timeZone || DEFAULT_TIMEZONE);
  const z = (n) => String(n).padStart(2, '0');
  return `${p.year}-${z(p.month)}-${z(p.day)}T${z(p.hour)}:${z(p.minute)}`;
}

export function formatEventDate(iso, timeZone, locale = 'es-MX') {
  if (!iso) return '';
  const tz = isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIMEZONE;
  const date = new Date(iso);
  const day = new Intl.DateTimeFormat(locale, { timeZone: tz, weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }).format(date);
  const time = new Intl.DateTimeFormat(locale, { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date);
  return { day, time, tz, label: `${day} · ${time} h (${tz.replace(/_/g, ' ')})` };
}

export function slugify(input) {
  return String(input || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
