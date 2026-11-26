import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { publicRoutes } from './routes/public.routes.js';
import { adminRoutes } from './routes/admin.routes.js';
import { shareController } from './controllers/share.controller.js';
import { notFoundHandler, errorHandler } from './middleware/errors.js';

/**
 * @param {{ config: ReturnType<import('./config.js').loadConfig>, supa: ReturnType<import('./lib/supabase.js').createSupabaseFactory> }} deps
 */
export function createApp({ config, supa }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // Render está detrás de un proxy

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin(origin, cb) {
        if (!origin || config.corsOrigins.includes(origin)) return cb(null, true);
        return cb(new Error('cors_denied'));
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      allowedHeaders: ['Authorization', 'Content-Type'],
      maxAge: 600,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

  const limiter = (limit) => rateLimit({ windowMs: 15 * 60 * 1000, limit, standardHeaders: 'draft-8', legacyHeaders: false, skip: () => config.nodeEnv === 'test',
    message: { error: { code: 'rate_limited', message: 'Demasiadas peticiones. Espera unos minutos.' } } });

  app.use('/api/admin', limiter(600), adminRoutes(supa));
  app.use('/api', limiter(1200), publicRoutes(supa));

  const share = shareController(supa, config);
  app.get('/share/eventos/:slug', share.event);
  app.get('/share/diario/:slug', share.post);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
