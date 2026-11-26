// Operación puntual y documentada: crea (o promueve) el primer administrador.
// Usa SUPABASE_SERVICE_ROLE_KEY SOLO aquí, desde tu máquina. Nunca en el frontend.
//
//   npm run create-admin --workspace server -- correo@ejemplo.com 'contraseña-segura'
//
import { createClient } from '@supabase/supabase-js';

const [email, password] = process.argv.slice(2);
const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!email) {
  console.error('Uso: npm run create-admin --workspace server -- correo@ejemplo.com [contraseña]');
  process.exit(1);
}
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Faltan SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en server/.env');
  process.exit(1);
}
const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

async function findUser(mail) {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const u = data.users.find((x) => x.email?.toLowerCase() === mail.toLowerCase());
    if (u || data.users.length < 200) return u || null;
  }
  return null;
}

let user = await findUser(email);
if (!user) {
  if (!password || password.length < 10) {
    console.error('El usuario no existe. Pasa una contraseña de al menos 10 caracteres para crearlo.');
    process.exit(1);
  }
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  user = data.user;
  console.log('Usuario creado:', user.email);
}
const { error } = await admin.from('admin_users').upsert({ user_id: user.id, email: user.email });
if (error) throw error;
console.log('Listo: ', user.email, 'ahora es administrador.');
