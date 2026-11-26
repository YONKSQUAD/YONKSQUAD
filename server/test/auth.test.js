import { describe, it, expect, beforeEach } from 'vitest';
import { setup } from './helpers.js';

let t;
beforeEach(() => { t = setup(); });

const protectedRoutes = [
  ['get', '/api/admin/me'],
  ['get', '/api/admin/dashboard'],
  ['get', '/api/admin/events'],
  ['post', '/api/admin/events'],
  ['post', '/api/admin/posts'],
  ['post', '/api/admin/music'],
  ['put', '/api/admin/settings'],
  ['post', '/api/admin/media'],
  ['delete', '/api/admin/events/00000000-0000-4000-8000-000000000000'],
];

describe('autorización del panel', () => {
  it.each(protectedRoutes)('%s %s sin token → 401', async (m, url) => {
    const res = await t.api()[m](url).send({});
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('unauthorized');
  });

  it.each(protectedRoutes)('%s %s con token inválido → 401', async (m, url) => {
    const res = await t.api()[m](url).set('Authorization', 'Bearer inventado').send({});
    expect(res.status).toBe(401);
  });

  it.each(protectedRoutes)('%s %s usuario sin permiso de admin → 403', async (m, url) => {
    const res = await t.asFan(m, url).send({});
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('forbidden');
  });

  it('un admin verificado accede', async () => {
    const res = await t.asAdmin('get', '/api/admin/me');
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ email: 'admin@example.com', isAdmin: true });
  });

  it('un indicador del cliente no da permisos (cabeceras inventadas)', async () => {
    const res = await t.api().get('/api/admin/me').set('X-Admin', 'true').set('Cookie', 'isAdmin=true');
    expect(res.status).toBe(401);
  });

  it('CORS rechaza orígenes no permitidos', async () => {
    const res = await t.api().get('/api/health').set('Origin', 'https://evil.example');
    expect(res.status).toBe(403);
    const ok = await t.api().get('/api/health').set('Origin', 'http://localhost:5173');
    expect(ok.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });
});
