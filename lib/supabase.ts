import { createClient, SupabaseClient } from "@supabase/supabase-js";

// Keep the public project configuration usable even when Vercel environment
// variables were not copied into a deployment. Environment variables still
// take precedence, so a different Supabase project can be selected safely.
const DEFAULT_SUPABASE_URL = "https://xgqyxwavanjjmxebyogc.supabase.co";
const DEFAULT_SUPABASE_ANON_KEY =
  "sb_publishable_TJaoPVuuxg9SRfkxgvrDOg_jUp_Ivw5";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;

// The checked-in public fallback is valid, so the app can authenticate even
// when deployment environment variables are missing.
export const isSupabaseConfigured = Boolean(url && key);

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!client) {
    client = createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    });
  }
  return client;
}
