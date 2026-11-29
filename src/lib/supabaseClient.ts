// src/lib/supabaseClient.ts
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Faltan VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY en las variables de entorno.'
  );
}

const globalForSupabase = globalThis as typeof globalThis & {
  __rentioSupabaseClient?: SupabaseClient;
};

export const supabase: SupabaseClient =
  globalForSupabase.__rentioSupabaseClient ??
  createClient(supabaseUrl, supabaseAnonKey);

if (!globalForSupabase.__rentioSupabaseClient) {
  globalForSupabase.__rentioSupabaseClient = supabase;
}