import { describe, it, expect, beforeEach } from 'vitest';
import { setup, future } from './helpers.js';

let t;
beforeEach(() => { t = setup(); });

const eventBody = (over = {}) => ({
  title: 'Tocada de prueba',
  starts_at_local: '2030-05-10T21:00',
  timezone: 'America/Mexico_City',
  city: 'Ciudad Ficticia',
  venue: 'Foro Demo',
  ticket_url: 'https://example.com/boletos',
  ...over,
});

describe('publicación de eventos', () => {
  it('un borrador no es visible para visitantes; al publicarlo sí', async () => {
    const created = await t.asAdmin('post', '/api/admin/events').send(eventBody());
    expect(created.status).toBe(201);
    expect(created.body.data.slug).toBe('tocada-de-prueba');
    expect(created.body.data.editorial_status).toBe('draft');
    expect(created.body.data.starts_at).toBe('2030-05-11T03:00:00.000Z');

    let list = await t.api().get('/api/events');
    expect(list.body.data).toHaveLength(0);
    expect((await t.api().get('/api/events/tocada-de-prueba')).status).toBe(404);

    const pub = await t.asAdmin('patch', `/api/admin/events/${created.body.data.id}`).send({ editorial_status: 'published' });
    expect(pub.status).toBe(200);
    expect(pub.body.data.published_at).toBeTruthy();

    list = await t.api().get('/api/events');
    expect(list.body.data.map((e) => e.slug)).toEqual(['tocada-de-prueba']);
    expect((await t.api().get('/api/events/tocada-de-prueba')).status).toBe(200);
  });

  it('separa próximos y pasados', async () => {
    t.fake.insert('events', { title: 'Futuro', slug: 'futuro', starts_at: future(5), editorial_status: 'published' });
    t.fake.insert('events', { title: 'Pasado', slug: 'pasado', starts_at: future(-5), editorial_status: 'published' });
    t.fake.insert('events', { title: 'Finalizado', slug: 'fin', starts_at: future(2), status: 'finished', editorial_status: 'published' });
    const up = await t.api().get('/api/events?scope=upcoming');
    const past = await t.api().get('/api/events?scope=past');
    expect(up.body.data.map((e) => e.slug)).toEqual(['futuro']);
    expect(past.body.data.map((e) => e.slug).sort()).toEqual(['fin', 'pasado']);
    expect(up.body.meta).toMatchObject({ page: 1, total: 1 });
  });

  it('slugs únicos: explícito repetido → 409; automático → sufijo', async () => {
    await t.asAdmin('post', '/api/admin/events').send(eventBody());
    const dup = await t.asAdmin('post', '/api/admin/events').send(eventBody({ slug: 'tocada-de-prueba' }));
    expect(dup.status).toBe(409);
    const auto = await t.asAdmin('post', '/api/admin/events').send(eventBody());
    expect(auto.body.data.slug).toBe('tocada-de-prueba-2');
  });

  it('valida entradas con mensajes por campo', async () => {
    const res = await t.asAdmin('post', '/api/admin/events').send({ title: '', starts_at_local: 'mañana', timezone: 'Mars/Base', ticket_url: 'javascript:alert(1)' });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.details.fields)).toEqual(expect.arrayContaining(['title', 'starts_at_local', 'timezone', 'ticket_url']));
  });

  it('un usuario sin permiso no puede publicar', async () => {
    const created = await t.asAdmin('post', '/api/admin/events').send(eventBody());
    const res = await t.asFan('patch', `/api/admin/events/${created.body.data.id}`).send({ editorial_status: 'published' });
    expect(res.status).toBe(403);
    expect((await t.api().get('/api/events')).body.data).toHaveLength(0);
  });

  it('eliminar requiere admin y borra', async () => {
    const created = await t.asAdmin('post', '/api/admin/events').send(eventBody());
    const del = await t.asAdmin('delete', `/api/admin/events/${created.body.data.id}`);
    expect(del.status).toBe(200);
    expect((await t.asAdmin('get', `/api/admin/events/${created.body.data.id}`)).status).toBe(404);
  });
});

describe('publicación del diario', () => {
  it('borradores ocultos, publicados visibles, programados ocultos hasta su fecha', async () => {
    const draft = await t.asAdmin('post', '/api/admin/posts').send({ title: 'Borrador secreto', content: 'x' });
    expect(draft.status).toBe(201);
    await t.asAdmin('post', '/api/admin/posts').send({ title: 'Publicado', content: '# hola', editorial_status: 'published', tags: ['DIY', 'diy', ' zine '] });
    await t.asAdmin('post', '/api/admin/posts').send({ title: 'Programado', editorial_status: 'published', published_at: future(3) });

    const list = await t.api().get('/api/posts');
    expect(list.body.data.map((p) => p.slug)).toEqual(['publicado']);
    expect(list.body.data[0].tags).toEqual(['diy', 'zine']);
    expect(list.body.data[0].content).toBeUndefined(); // el listado no envía el cuerpo
    expect((await t.api().get('/api/posts/borrador-secreto')).status).toBe(404);
    expect((await t.api().get('/api/posts/programado')).status).toBe(404);
    expect((await t.api().get('/api/posts?tag=zine')).body.data).toHaveLength(1);

    const admin = await t.asAdmin('get', '/api/admin/posts');
    expect(admin.body.data).toHaveLength(3);
  });

  it('retirar una publicación la oculta', async () => {
    const p = await t.asAdmin('post', '/api/admin/posts').send({ title: 'Temporal', editorial_status: 'published' });
    await t.asAdmin('patch', `/api/admin/posts/${p.body.data.id}`).send({ editorial_status: 'draft' });
    expect((await t.api().get('/api/posts/temporal')).status).toBe(404);
  });
});

describe('música', () => {
  const ID = '4cOdK2wGLETKBW3PvgPWqT';

  it('un enlace válido se guarda normalizado y genera el embed', async () => {
    const res = await t.asAdmin('post', '/api/admin/music').send({ spotify_url: `https://open.spotify.com/intl-es/track/${ID}?si=xyz`, title: 'Single', is_visible: true });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ spotify_url: `https://open.spotify.com/track/${ID}`, spotify_type: 'track', embed_url: `https://open.spotify.com/embed/track/${ID}?utm_source=generator` });
    const pub = await t.api().get('/api/music');
    expect(pub.body.data).toHaveLength(1);
  });

  it('un enlace inválido produce un mensaje útil', async () => {
    const res = await t.asAdmin('post', '/api/admin/music').send({ spotify_url: 'https://youtube.com/watch?v=1', is_visible: true });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/open\.spotify\.com/);
    expect(res.body.error.details.fields.spotify_url).toBeTruthy();
    const html = await t.asAdmin('post', '/api/admin/spotify/validate').send({ url: '<iframe src="x">' });
    expect(html.status).toBe(400);
    expect(html.body.error.message).toMatch(/HTML/);
  });

  it('no se puede mostrar un elemento sin enlace', async () => {
    const res = await t.asAdmin('post', '/api/admin/music').send({ title: 'Pendiente', is_visible: true });
    expect(res.status).toBe(400);
  });

  it('ocultos no salen al público; editar parcialmente no borra campos', async () => {
    const res = await t.asAdmin('post', '/api/admin/music').send({ spotify_url: `https://open.spotify.com/album/${ID}`, title: 'Álbum', note: 'nota' });
    expect((await t.api().get('/api/music')).body.data).toHaveLength(0);
    const upd = await t.asAdmin('patch', `/api/admin/music/${res.body.data.id}`).send({ is_visible: true });
    expect(upd.body.data).toMatchObject({ title: 'Álbum', note: 'nota', is_visible: true });
    expect((await t.api().get('/api/music')).body.data).toHaveLength(1);
  });

  it('reordena', async () => {
    const a = await t.asAdmin('post', '/api/admin/music').send({ title: 'A' });
    const b = await t.asAdmin('post', '/api/admin/music').send({ title: 'B' });
    const res = await t.asAdmin('post', '/api/admin/music/reorder').send({ ids: [b.body.data.id, a.body.data.id] });
    expect(res.body.data.map((x) => x.title)).toEqual(['B', 'A']);
  });
});

describe('configuración y multimedia', () => {
  const PNG = Buffer.concat([Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex'), Buffer.alloc(64)]);

  it('los cambios de configuración se reflejan en la API pública; la privada no se expone', async () => {
    const res = await t.asAdmin('put', '/api/admin/settings').send({ artist_name: 'DJ Ejemplo', accent_primary: '#00ff00', private: { admin_notes: 'secreto' } });
    expect(res.status).toBe(200);
    const pub = await t.api().get('/api/settings');
    expect(pub.body.data.artist_name).toBe('DJ Ejemplo');
    expect(JSON.stringify(pub.body)).not.toContain('secreto');
    const bad = await t.asAdmin('put', '/api/admin/settings').send({ accent_primary: 'rojo' });
    expect(bad.status).toBe(400);
  });

  it('sube una imagen válida a Storage y la registra', async () => {
    const res = await t.asAdmin('post', '/api/admin/media').field('alt_text', 'Cartel').attach('file', PNG, { filename: 'cartel.png', contentType: 'image/png' });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ mime_type: 'image/png', alt_text: 'Cartel', kind: 'image' });
    expect(t.fake.state.objects.size).toBe(1);
  });

  it('rechaza archivos que no son imágenes aunque digan serlo', async () => {
    const res = await t.asAdmin('post', '/api/admin/media').attach('file', Buffer.from('<?php echo 1; ?>'.padEnd(40)), { filename: 'x.png', contentType: 'image/png' });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/Formato no admitido/);
  });

  it('rechaza imágenes demasiado grandes', async () => {
    const big = Buffer.concat([PNG, Buffer.alloc(6 * 1024 * 1024)]);
    const res = await t.asAdmin('post', '/api/admin/media').attach('file', big, { filename: 'big.png', contentType: 'image/png' });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/Máximo 5 MB/);
  });

  it('avisa si se intenta eliminar un archivo en uso', async () => {
    const up = await t.asAdmin('post', '/api/admin/media').attach('file', PNG, { filename: 'c.png', contentType: 'image/png' });
    const mediaId = up.body.data.id;
    await t.asAdmin('post', '/api/admin/events').send(eventBody({ poster_id: mediaId }));
    const del = await t.asAdmin('delete', `/api/admin/media/${mediaId}`);
    expect(del.status).toBe(409);
    expect(del.body.error.details.usage[0]).toMatchObject({ kind: 'event', label: 'Tocada de prueba' });
  });
});

describe('API general', () => {
  it('/api/health', async () => {
    const res = await t.api().get('/api/health');
    expect(res.body.status).toBe('ok');
  });
  it('404 consistente', async () => {
    const res = await t.api().get('/api/nada');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('not_found');
  });
  it('JSON inválido → 400', async () => {
    const res = await t.asAdmin('post', '/api/admin/events').set('Content-Type', 'application/json').send('{malo');
    expect(res.status).toBe(400);
  });
  it('vista previa social con metadatos OG', async () => {
    t.fake.insert('events', { title: 'Show <b>OG</b>', slug: 'show-og', starts_at: future(5), editorial_status: 'published' });
    const res = await t.api().get('/share/eventos/show-og');
    expect(res.text).toContain('og:title');
    expect(res.text).toContain('Show &lt;b&gt;OG&lt;/b&gt;');
    expect(res.text).toContain('http://localhost:5173/eventos/show-og');
  });
});
