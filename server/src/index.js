import { loadConfig } from './config.js';
import { createSupabaseFactory } from './lib/supabase.js';
import { createApp } from './app.js';

const config = loadConfig();
const supa = createSupabaseFactory(config);
const app = createApp({ config, supa });

app.listen(config.port, '0.0.0.0', () => {
  console.log(`[api] escuchando en http://0.0.0.0:${config.port} · CORS: ${config.corsOrigins.join(', ')}`);
});
