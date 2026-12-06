import { createClient } from '@supabase/supabase-js';

export function getStoredSupabaseConfig() {
  const envUrl = import.meta.env.VITE_SUPABASE_URL || '';
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
  if (envUrl && envKey) {
    return { url: envUrl, key: envKey };
  }
  const lsUrl =
    localStorage.getItem('goturant_supabase_url') ||
    localStorage.getItem('safargo_supabase_url') ||
    '';
  const lsKey =
    localStorage.getItem('goturant_supabase_key') ||
    localStorage.getItem('safargo_supabase_key') ||
    '';
  return { url: lsUrl, key: lsKey };
}

export function createSupabaseClient() {
  const { url, key } = getStoredSupabaseConfig();
  if (!url || !key) return null;
  return createClient(url, key);
}
