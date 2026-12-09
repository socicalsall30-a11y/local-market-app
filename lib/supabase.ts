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

// Aborts the real network request after 15s (a Promise.race timeout would leave it running).
function fetchWithTimeout(input: RequestInfo | URL, init: RequestInit = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  if (init.signal) init.signal.addEventListener("abort", () => controller.abort());
  return fetch(input, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
}

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!client) {
    client = createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      global: { fetch: fetchWithTimeout },
    });
  }
  return client;
}
