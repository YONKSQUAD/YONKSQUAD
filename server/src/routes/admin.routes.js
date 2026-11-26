import { Router } from 'express';
import multer from 'multer';
import { requireAdmin } from '../middleware/auth.js';
import { adminController as c } from '../controllers/admin.controller.js';

export function adminRoutes(supa) {
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 5 } });
  const r = Router();
  r.use(requireAdmin(supa)); // TODAS las rutas de admin verifican identidad + permiso

  r.get('/me', c.me);
  r.get('/dashboard', c.dashboard);

  r.get('/events', c.listEvents);
  r.post('/events', c.createEvent);
  r.get('/events/:id', c.getEvent);
  r.put('/events/:id', c.updateEvent);
  r.patch('/events/:id', c.patchEvent);
  r.delete('/events/:id', c.deleteEvent);

  r.get('/posts', c.listPosts);
  r.post('/posts', c.createPost);
  r.get('/posts/:id', c.getPost);
  r.put('/posts/:id', c.updatePost);
  r.patch('/posts/:id', c.patchPost);
  r.delete('/posts/:id', c.deletePost);

  r.get('/music', c.listMusic);
  r.post('/music', c.createMusic);
  r.post('/music/reorder', c.reorderMusic);
  r.post('/spotify/validate', c.checkSpotify);
  r.patch('/music/:id', c.updateMusic);
  r.delete('/music/:id', c.deleteMusic);

  r.get('/settings', c.getSettings);
  r.put('/settings', c.updateSettings);

  r.get('/media', c.listMedia);
  r.post('/media', upload.single('file'), c.uploadMedia);
  r.patch('/media/:id', c.updateMedia);
  r.get('/media/:id/usage', c.mediaUsage);
  r.delete('/media/:id', c.deleteMedia);
  return r;
}
