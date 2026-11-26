// Doble de prueba de Supabase en memoria. SOLO para tests y para el arnés local
// de verificación visual. Simula las políticas RLS de supabase/migrations/*_rls.sql
// para que las pruebas de autorización ejerzan las mismas reglas.
import { randomUUID } from 'node:crypto';

const TABLE_DEFAULTS = {
  events: { description: '', poster_id: null, timezone: 'America/Mexico_City', city: '', venue: '', location_url: null, ticket_url: null, status: 'upcoming', is_featured: false, editorial_status: 'draft', published_at: null },
  posts: { excerpt: '', content: '', cover_id: null, tags: [], is_featured: false, editorial_status: 'draft', published_at: null },
  music_items: { spotify_url: null, spotify_type: null, spotify_id: null, title: '', subtitle: '', collection: '', cover_id: null, note: '', sort_order: 0, is_visible: false, is_featured: false },
  media_assets: { bucket: 'media', alt_text: '', kind: 'image', uploaded_by: null },
  site_settings: {},
  private_settings: {},
  admin_users: {},
};
const UNIQUE = { events: ['slug'], posts: ['slug'], media_assets: ['path'] };

function policies(isAdmin, now) {
  return {
    events: (r) => r.editorial_status === 'published' || isAdmin,
    posts: (r) => (r.editorial_status === 'published' && r.published_at && new Date(r.published_at) <= now) || isAdmin,
    music_items: (r) => r.is_visible || isAdmin,
    media_assets: () => true,
    site_settings: () => true,
    private_settings: () => isAdmin,
    admin_users: () => false, // se consulta vía rpc('is_admin')
  };
}

const asComparable = (v) => {
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v)) return new Date(v).getTime();
  return v;
};
const cmp = (a, b) => {
  const x = asComparable(a);
  const y = asComparable(b);
  if (x === y) return 0;
  if (x === null || x === undefined) return -1;
  if (y === null || y === undefined) return 1;
  return x < y ? -1 : 1;
};
const coerce = (s) => (s === 'true' ? true : s === 'false' ? false : s === 'null' ? null : s);

function parseOr(expr) {
  return expr.split(',').map((part) => {
    const [col, op, ...rest] = part.split('.');
    const val = coerce(rest.join('.'));
    return (r) => {
      const c = cmp(r[col], val);
      return { eq: c === 0, neq: c !== 0, lt: c < 0, lte: c <= 0, gt: c > 0, gte: c >= 0 }[op];
    };
  });
}

class Query {
  constructor(ctx, table) {
    this.ctx = ctx;
    this.table = table;
    this.filters = [];
    this.action = 'select';
    this.returning = false;
    this.cols = '*';
    this.countMode = null;
    this.head = false;
    this.sorts = [];
    this.rangeArgs = null;
    this.limitN = null;
    this.singleMode = null;
  }
  select(cols = '*', opts = {}) {
    if (this.action === 'select') {
      this.cols = cols;
      this.countMode = opts.count || null;
      this.head = Boolean(opts.head);
    } else {
      this.returning = true;
      this.cols = cols;
    }
    return this;
  }
  insert(values) { this.action = 'insert'; this.payload = values; return this; }
  update(values) { this.action = 'update'; this.payload = values; return this; }
  upsert(values) { this.action = 'upsert'; this.payload = values; return this; }
  delete() { this.action = 'delete'; return this; }
  eq(c, v) { this.filters.push((r) => cmp(r[c], v) === 0); return this; }
  neq(c, v) { this.filters.push((r) => cmp(r[c], v) !== 0); return this; }
  gt(c, v) { this.filters.push((r) => cmp(r[c], v) > 0); return this; }
  gte(c, v) { this.filters.push((r) => cmp(r[c], v) >= 0); return this; }
  lt(c, v) { this.filters.push((r) => cmp(r[c], v) < 0); return this; }
  lte(c, v) { this.filters.push((r) => cmp(r[c], v) <= 0); return this; }
  in(c, list) { this.filters.push((r) => list.includes(r[c])); return this; }
  ilike(c, pattern) {
    const re = new RegExp('^' + pattern.split('%').map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$', 'i');
    this.filters.push((r) => re.test(String(r[c] ?? '')));
    return this;
  }
  contains(c, arr) { this.filters.push((r) => arr.every((v) => (r[c] || []).includes(v))); return this; }
  or(expr) { const preds = parseOr(expr); this.filters.push((r) => preds.some((p) => p(r))); return this; }
  order(c, { ascending = true } = {}) { this.sorts.push([c, ascending]); return this; }
  range(from, to) { this.rangeArgs = [from, to]; return this; }
  limit(n) { this.limitN = n; return this; }
  single() { this.singleMode = 'single'; return this; }
  maybeSingle() { this.singleMode = 'maybe'; return this; }
  then(resolve, reject) { return Promise.resolve().then(() => this.exec()).then(resolve, reject); }

  project(row) {
    if (this.cols === '*' || !this.cols) return structuredClone(row);
    const out = {};
    for (const c of this.cols.split(',').map((s) => s.trim())) out[c] = structuredClone(row[c]);
    return out;
  }
  finish(rows, count) {
    let out = rows.map((r) => this.project(r));
    if (this.singleMode) {
      if (out.length === 1) return { data: out[0], error: null };
      if (out.length === 0 && this.singleMode === 'maybe') return { data: null, error: null };
      return { data: null, error: { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned' } };
    }
    if (this.head) out = null;
    return { data: out, error: null, count: this.countMode ? count : null };
  }
  constraint(row, existing) {
    for (const col of UNIQUE[this.table] || []) {
      if (existing.some((r) => r !== row && r.id !== row.id && r[col] === row[col])) return { code: '23505', message: `duplicate ${col}` };
    }
    if (this.table === 'music_items' && row.is_visible && !row.spotify_url) return { code: '23514', message: 'music_visible_has_url' };
    if (this.table === 'posts' && row.editorial_status === 'published' && !row.published_at) return { code: '23514', message: 'posts_published_has_date' };
    return null;
  }
  exec() {
    const { state, isAdmin, now } = this.ctx;
    const table = state.tables[this.table];
    if (!table) return { data: null, error: { code: '42P01', message: `relation ${this.table} does not exist` } };
    const canSee = policies(isAdmin, now())[this.table];
    const visible = table.filter(canSee).filter((r) => this.filters.every((f) => f(r)));

    if (this.action !== 'select' && !isAdmin) {
      // RLS: insert sin permiso = error; update/delete sin permiso = 0 filas
      if (this.action === 'insert' || this.action === 'upsert') return { data: null, error: { code: '42501', message: 'new row violates row-level security policy' } };
      return this.finish([], 0);
    }
    const stamp = new Date().toISOString();
    if (this.action === 'insert' || this.action === 'upsert') {
      const list = Array.isArray(this.payload) ? this.payload : [this.payload];
      const created = [];
      for (const v of list) {
        const row = { id: randomUUID(), ...structuredClone(TABLE_DEFAULTS[this.table] || {}), created_at: stamp, updated_at: stamp, ...structuredClone(v) };
        const err = this.constraint(row, table);
        if (err) return { data: null, error: err };
        table.push(row);
        created.push(row);
      }
      return this.returning ? this.finish(created, created.length) : { data: null, error: null };
    }
    if (this.action === 'update') {
      for (const r of visible) {
        const next = { ...r, ...structuredClone(this.payload), updated_at: stamp };
        const err = this.constraint(next, table);
        if (err) return { data: null, error: err };
      }
      for (const r of visible) Object.assign(r, structuredClone(this.payload), { updated_at: stamp });
      return this.returning ? this.finish(visible, visible.length) : { data: null, error: null };
    }
    if (this.action === 'delete') {
      if (this.table === 'media_assets') {
        const refs = state.tables.events.some((e) => visible.some((m) => m.id === e.poster_id)) || state.tables.posts.some((p) => visible.some((m) => m.id === p.cover_id));
        if (refs) return { data: null, error: { code: '23503', message: 'fk violation' } };
      }
      state.tables[this.table] = table.filter((r) => !visible.includes(r));
      return this.returning ? this.finish(visible, visible.length) : { data: null, error: null };
    }
    let rows = [...visible];
    for (const [c, asc] of [...this.sorts].reverse()) rows.sort((a, b) => (asc ? cmp(a[c], b[c]) : cmp(b[c], a[c])));
    const count = rows.length;
    if (this.rangeArgs) rows = rows.slice(this.rangeArgs[0], this.rangeArgs[1] + 1);
    if (this.limitN !== null) rows = rows.slice(0, this.limitN);
    return this.finish(rows, count);
  }
}

function makeClient(state, uid, now) {
  const isAdmin = Boolean(uid && state.admins.has(uid));
  const ctx = { state, isAdmin, now };
  return {
    from: (t) => new Query(ctx, t),
    async rpc(fn, args = {}) {
      if (fn === 'is_admin') return { data: isAdmin, error: null };
      if (fn === 'media_usage') {
        if (!isAdmin) return { data: [], error: null };
        const m = state.tables.media_assets.find((x) => x.id === args.asset);
        const out = [];
        for (const e of state.tables.events) if (e.poster_id === args.asset) out.push({ kind: 'event', ref_id: e.id, label: e.title });
        for (const mi of state.tables.music_items) if (mi.cover_id === args.asset) out.push({ kind: 'music', ref_id: mi.id, label: mi.title || 'elemento musical' });
        for (const p of state.tables.posts) if (p.cover_id === args.asset || (m && p.content.includes(m.path))) out.push({ kind: 'post', ref_id: p.id, label: p.title });
        const s = state.tables.site_settings[0];
        for (const col of ['hero_image_id', 'photo_id', 'logo_id', 'press_kit_id', 'background_image_id']) if (s[col] === args.asset) out.push({ kind: 'settings', ref_id: '1', label: col });
        return { data: out, error: null };
      }
      return { data: null, error: { code: '42883', message: 'function not found' } };
    },
    storage: {
      from: (bucket) => ({
        async upload(path, buffer, opts) {
          if (!isAdmin) return { data: null, error: { statusCode: '403', message: 'new row violates row-level security policy' } };
          if (state.objects.has(`${bucket}/${path}`)) return { data: null, error: { statusCode: '409', message: 'exists' } };
          state.objects.set(`${bucket}/${path}`, { buffer: Buffer.from(buffer), contentType: opts?.contentType });
          return { data: { path }, error: null };
        },
        getPublicUrl: (path) => ({ data: { publicUrl: `${state.publicBase}/storage/v1/object/public/${bucket}/${path}` } }),
        async remove(paths) {
          if (!isAdmin) return { data: [], error: null };
          for (const p of paths) state.objects.delete(`${bucket}/${p}`);
          return { data: paths, error: null };
        },
      }),
    },
  };
}

export function createFakeSupabase({ now = () => new Date(), publicBase = 'http://fake-supabase.local' } = {}) {
  const state = {
    tables: { events: [], posts: [], music_items: [], media_assets: [], admin_users: [], site_settings: [], private_settings: [] },
    admins: new Set(),
    users: new Map(), // token -> user
    objects: new Map(),
    publicBase,
  };
  state.tables.site_settings.push({
    id: 1, artist_name: '[NOMBRE DEL INFLUENCER]', tagline: '', welcome_title: '', welcome_text: '', bio: '',
    contact_email: null, collab_url: null, socials: [], hero_image_id: null, photo_id: null, logo_id: null, press_kit_id: null,
    background_image_id: null, accent_primary: '#1f3dff', accent_secondary: '#ff2d6f', accent_tertiary: '#d4ff00',
    background_style: 'noise', default_timezone: 'America/Mexico_City',
    sections: { events: true, blog: true, music: true, about: true, contact: true }, updated_at: new Date().toISOString(),
  });
  state.tables.private_settings.push({ id: 1, admin_notes: '', updated_at: new Date().toISOString() });

  const supa = {
    publicClient: () => makeClient(state, null, now),
    userClient: (token) => makeClient(state, state.users.get(token)?.id || null, now),
    async getUser(token) { return state.users.get(token) || null; },
  };
  return {
    supa,
    state,
    addUser({ token, email, admin = false }) {
      const user = { id: randomUUID(), email };
      state.users.set(token, user);
      if (admin) state.admins.add(user.id);
      return user;
    },
    insert(table, row) {
      const stamp = new Date().toISOString();
      const full = { id: randomUUID(), ...structuredClone(TABLE_DEFAULTS[table] || {}), created_at: stamp, updated_at: stamp, ...row };
      state.tables[table].push(full);
      return full;
    },
  };
}
