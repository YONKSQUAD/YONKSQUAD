import { parse, pagination, z } from '../lib/validate.js';
import { slugParam } from './schemas.js';
import * as events from '../services/events.service.js';
import * as posts from '../services/posts.service.js';
import * as music from '../services/music.service.js';
import * as settings from '../services/settings.service.js';

const meta = (page, limit, count) => ({ page, limit, total: count ?? 0, pages: Math.max(1, Math.ceil((count ?? 0) / limit)) });

export const publicController = (supa) => {
  const db = () => supa.publicClient();
  return {
    settings: async (req, res) => res.json({ data: await settings.getSettings(db()) }),

    home: async (req, res) => {
      const client = db();
      const [s, featured, latest, tracks] = await Promise.all([
        settings.getSettings(client),
        events.getFeaturedEvent(client),
        posts.listPublicPosts(client, { page: 1, limit: 3 }),
        music.listPublicMusic(client),
      ]);
      res.json({ data: { settings: s, featuredEvent: featured, latestPosts: latest.data, featuredMusic: tracks.filter((t) => t.is_featured).slice(0, 3) } });
    },

    events: async (req, res) => {
      const q = parse(pagination.extend({ scope: z.enum(['upcoming', 'past']).default('upcoming') }), req.query, 'parámetros');
      const { data, count } = await events.listPublicEvents(db(), q);
      res.json({ data, meta: meta(q.page, q.limit, count) });
    },
    event: async (req, res) => {
      const { slug } = parse(slugParam, req.params, 'parámetros');
      res.json({ data: await events.getPublicEvent(db(), slug) });
    },

    posts: async (req, res) => {
      const q = parse(pagination.extend({ tag: z.string().trim().toLowerCase().max(30).optional() }), req.query, 'parámetros');
      const { data, count } = await posts.listPublicPosts(db(), q);
      res.json({ data, meta: meta(q.page, q.limit, count) });
    },
    post: async (req, res) => {
      const { slug } = parse(slugParam, req.params, 'parámetros');
      res.json({ data: await posts.getPublicPost(db(), slug) });
    },

    music: async (req, res) => res.json({ data: await music.listPublicMusic(db()) }),
  };
};

export { meta };
