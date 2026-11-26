import request from 'supertest';
import { createApp } from '../src/app.js';
import { createFakeSupabase } from './fake-supabase.js';

export function setup() {
  const fake = createFakeSupabase();
  fake.addUser({ token: 'admin-token', email: 'admin@example.com', admin: true });
  fake.addUser({ token: 'fan-token', email: 'fan@example.com', admin: false });
  const config = { port: 0, nodeEnv: 'test', corsOrigins: ['http://localhost:5173'], publicSiteUrl: 'http://localhost:5173' };
  const app = createApp({ config, supa: fake.supa });
  const api = () => request(app);
  const asAdmin = (method, url) => api()[method](url).set('Authorization', 'Bearer admin-token');
  const asFan = (method, url) => api()[method](url).set('Authorization', 'Bearer fan-token');
  return { fake, app, api, asAdmin, asFan };
}

export const future = (days) => new Date(Date.now() + days * 86400000).toISOString();
