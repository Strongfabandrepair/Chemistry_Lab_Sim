import { createClient, SupabaseClient } from '@supabase/supabase-js';

export * from '../types/chemistry';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

const hasValidUrl = Boolean(
  supabaseUrl &&
  supabaseUrl.trim().length > 0 &&
  supabaseUrl !== 'your_supabase_project_url' &&
  /^https?:\/\//i.test(supabaseUrl.trim())
);

const hasValidKey = Boolean(
  supabaseAnonKey &&
  supabaseAnonKey.trim().length > 0 &&
  supabaseAnonKey !== 'your_supabase_anon_key'
);

export const isSupabaseConfigured: boolean = hasValidUrl && hasValidKey;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!.trim(), supabaseAnonKey!.trim())
  : null;
