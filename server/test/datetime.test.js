import { describe, it, expect } from 'vitest';
import { localToUtcISO, utcToLocalInput, formatEventDate, slugify } from '../../shared/datetime.js';

describe('zonas horarias', () => {
  it('convierte hora local de CDMX (UTC-6) a UTC', () => {
    expect(localToUtcISO('2026-12-31T22:00', 'America/Mexico_City')).toBe('2027-01-01T04:00:00.000Z');
  });
  it('respeta el horario de verano de Madrid', () => {
    expect(localToUtcISO('2026-07-01T20:00', 'Europe/Madrid')).toBe('2026-07-01T18:00:00.000Z');
    expect(localToUtcISO('2026-01-15T20:00', 'Europe/Madrid')).toBe('2026-01-15T19:00:00.000Z');
  });
  it('ida y vuelta', () => {
    const iso = localToUtcISO('2026-03-10T09:30', 'America/Bogota');
    expect(utcToLocalInput(iso, 'America/Bogota')).toBe('2026-03-10T09:30');
  });
  it('muestra la fecha en la zona del evento', () => {
    const f = formatEventDate('2027-01-01T04:00:00.000Z', 'America/Mexico_City');
    expect(f.time).toBe('22:00');
    expect(f.label).toMatch(/America\/Mexico City|America\/Mexico_City|Mexico City/);
  });
  it('rechaza zonas inválidas', () => {
    expect(localToUtcISO('2026-01-01T10:00', 'Mars/Base')).toBeNull();
  });
  it('slugify', () => {
    expect(slugify('¡Fiesta en el Sótano #3!')).toBe('fiesta-en-el-sotano-3');
  });
});
