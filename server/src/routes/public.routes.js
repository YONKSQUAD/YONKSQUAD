import { Router } from 'express';
import { publicController } from '../controllers/public.controller.js';

export function publicRoutes(supa) {
  const c = publicController(supa);
  const r = Router();
  r.get('/settings', c.settings);
  r.get('/home', c.home);
  r.get('/events', c.events);
  r.get('/events/:slug', c.event);
  r.get('/posts', c.posts);
  r.get('/posts/:slug', c.post);
  r.get('/music', c.music);
  return r;
}
