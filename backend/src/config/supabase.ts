import '../load-env';
import { createClient } from '@supabase/supabase-js';

function requireEnv(name: string): string {
  const v = process.env[name]?.trim();
  if (!v) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return v;
}

const supabaseUrl = requireEnv('SUPABASE_URL');
const supabaseAnonKey = requireEnv('SUPABASE_ANON_KEY');
const supabaseServiceRoleKey = requireEnv('SUPABASE_SERVICE_ROLE_KEY');

if (supabaseUrl.includes('your-project') || supabaseUrl.toLowerCase().includes('placeholder')) {
  throw new Error(
    'SUPABASE_URL is still a placeholder. Open Supabase → Project Settings → API → Project URL, and set it in backend/.env',
  );
}
if (supabaseAnonKey === 'your-anon-key' || supabaseServiceRoleKey === 'your-service-role-key') {
  throw new Error(
    'Replace SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY in backend/.env with the anon and service_role keys from Supabase → Project Settings → API',
  );
}

export const supabaseAnon = createClient(supabaseUrl, supabaseAnonKey);

export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});
