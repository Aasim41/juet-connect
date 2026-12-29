import { createClient } from '@supabase/supabase-js';

const isTestEnv = import.meta.env.MODE === 'test';
const supabaseUrl = isTestEnv ? undefined : (import.meta.env.VITE_SUPABASE_URL as string | undefined);
const supabaseAnonKey = isTestEnv ? undefined : (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined);

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
    : null;
