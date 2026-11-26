import { parse, pagination, z } from '../lib/validate.js';
import { badRequest } from '../lib/http.js';
import { parseSpotifyUrl, embedHeight } from '../../../shared/spotify.js';
import * as S from './schemas.js';
import { meta } from './public.controller.js';
import * as events from '../services/events.service.js';
import * as posts from '../services/posts.service.js';
import * as music from '../services/music.service.js';
import * as settings from '../services/settings.service.js';
import * as media from '../services/media.service.js';
import { unwrap } from '../lib/http.js';

const listQuery = pagination.extend({ q: z.string().trim().max(80).optional() });
const id = (req) => parse(S.idParam, req.params, 'parámetros').id;

export const adminController = {
  me: async (req, res) => res.json({ data: { id: req.user.id, email: req.user.email, isAdmin: true } }),

  dashboard: async (req, res) => {
    const db = req.db;
    const count = async (table, filter) => {
      let q = db.from(table).select('id', { count: 'exact', head: true });
      if (filter) q = filter(q);
      return unwrap(await q, 'count').count ?? 0;
    };
    const [evPub, evDraft, poPub, poDraft, next, tracks] = await Promise.all([
      count('events', (q) => q.eq('editorial_status', 'published')),
      count('events', (q) => q.eq('editorial_status', 'draft')),
      count('posts', (q) => q.eq('editorial_status', 'published')),
      count('posts', (q) => q.eq('editorial_status', 'draft')),
      events.getFeaturedEvent(db),
      music.listAdminMusic(db),
    ]);
    res.json({
      data: {
        events: { published: evPub, drafts: evDraft },
        posts: { published: poPub, drafts: poDraft },
        nextEvent: next,
        music: { total: tracks.length, visible: tracks.filter((t) => t.is_visible).length, pending: tracks.filter((t) => !t.spotify_url).length, featured: tracks.filter((t) => t.is_featured) },
      },
    });
  },

  // eventos
  listEvents: async (req, res) => {
    const q = parse(listQuery, req.query, 'parámetros');
    const { data, count } = await events.listAdminEvents(req.db, q);
    res.json({ data, meta: meta(q.page, q.limit, count) });
  },
  getEvent: async (req, res) => res.json({ data: await events.getAdminEvent(req.db, id(req)) }),
  createEvent: async (req, res) => res.status(201).json({ data: await events.createEvent(req.db, parse(S.eventInput, req.body, 'datos del evento')) }),
  updateEvent: async (req, res) => res.json({ data: await events.updateEvent(req.db, id(req), parse(S.eventInput, req.body, 'datos del evento')) }),
  patchEvent: async (req, res) => res.json({ data: await events.updateEvent(req.db, id(req), parse(S.eventPatch, req.body)) }),
  deleteEvent: async (req, res) => res.json({ data: await events.deleteEvent(req.db, id(req)) }),

  // posts
  listPosts: async (req, res) => {
    const q = parse(listQuery, req.query, 'parámetros');
    const { data, count } = await posts.listAdminPosts(req.db, q);
    res.json({ data, meta: meta(q.page, q.limit, count) });
  },
  getPost: async (req, res) => res.json({ data: await posts.getAdminPost(req.db, id(req)) }),
  createPost: async (req, res) => res.status(201).json({ data: await posts.createPost(req.db, parse(S.postInput, req.body, 'datos de la publicación')) }),
  updatePost: async (req, res) => res.json({ data: await posts.updatePost(req.db, id(req), parse(S.postInput, req.body, 'datos de la publicación')) }),
  patchPost: async (req, res) => res.json({ data: await posts.updatePost(req.db, id(req), parse(S.postPatch, req.body)) }),
  deletePost: async (req, res) => res.json({ data: await posts.deletePost(req.db, id(req)) }),

  // música
  listMusic: async (req, res) => res.json({ data: await music.listAdminMusic(req.db) }),
  createMusic: async (req, res) => res.status(201).json({ data: await music.createMusic(req.db, parse(S.musicInput, req.body, 'datos del elemento')) }),
  updateMusic: async (req, res) => res.json({ data: await music.updateMusic(req.db, id(req), parse(S.musicPatch, req.body, 'datos del elemento')) }),
  deleteMusic: async (req, res) => res.json({ data: await music.deleteMusic(req.db, id(req)) }),
  reorderMusic: async (req, res) => res.json({ data: await music.reorderMusic(req.db, parse(S.reorderInput, req.body).ids) }),
  checkSpotify: async (req, res) => {
    const { url } = parse(S.spotifyCheck, req.body);
    const r = parseSpotifyUrl(url);
    if (!r.ok) throw badRequest(r.error, { fields: { spotify_url: r.error } });
    res.json({ data: { ...r, height: embedHeight(r.type) } });
  },

  // configuración
  getSettings: async (req, res) => {
    const [pub, priv] = await Promise.all([settings.getSettings(req.db), settings.getPrivateSettings(req.db)]);
    res.json({ data: { ...pub, private: priv } });
  },
  updateSettings: async (req, res) => {
    const { private: priv, ...rest } = req.body || {};
    const values = parse(S.settingsInput, rest, 'ajustes');
    const pub = Object.keys(values).length ? await settings.updateSettings(req.db, values) : await settings.getSettings(req.db);
    const p = priv ? await settings.updatePrivateSettings(req.db, parse(S.privateSettingsInput, priv, 'notas privadas')) : await settings.getPrivateSettings(req.db);
    res.json({ data: { ...pub, private: p } });
  },

  // multimedia
  listMedia: async (req, res) => {
    const q = parse(pagination.extend({ limit: z.coerce.number().int().min(1).max(100).default(48), kind: z.enum(['image', 'document']).optional() }), req.query, 'parámetros');
    const { data, count } = await media.listMedia(req.db, q);
    res.json({ data, meta: meta(q.page, q.limit, count) });
  },
  uploadMedia: async (req, res) => {
    const alt = typeof req.body?.alt_text === 'string' ? req.body.alt_text : '';
    res.status(201).json({ data: await media.uploadMedia(req.db, req.user.id, req.file, alt) });
  },
  updateMedia: async (req, res) => res.json({ data: await media.updateMedia(req.db, id(req), parse(S.mediaPatch, req.body)) }),
  mediaUsage: async (req, res) => res.json({ data: await media.mediaUsage(req.db, id(req)) }),
  deleteMedia: async (req, res) => res.json({ data: await media.deleteMedia(req.db, id(req)) }),
};
