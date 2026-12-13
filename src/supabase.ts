import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const supabaseConfigured = Boolean(
  url && publishableKey && !url.includes('YOUR-PROJECT') && !publishableKey.includes('YOUR_PUBLISHABLE'),
);

export const supabase: SupabaseClient | null = supabaseConfigured
  ? createClient(url as string, publishableKey as string)
  : null;
