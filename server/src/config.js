export function loadConfig(env = process.env) {
  const origins = (env.CORS_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean);
  return {
    port: Number(env.PORT) || 4000,
    nodeEnv: env.NODE_ENV || 'development',
    supabaseUrl: env.SUPABASE_URL || '',
    supabaseAnonKey: env.SUPABASE_ANON_KEY || '',
    corsOrigins: origins,
    publicSiteUrl: (env.PUBLIC_SITE_URL || origins[0] || '').replace(/\/$/, ''),
  };
}
