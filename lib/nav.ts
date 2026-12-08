import { getSupabase } from "./supabase";

// After login: existing profile -> its dashboard; new customers go to the market,
// while new providers continue to their registration form.
// Returns false when nobody is logged in.
export async function routeAfterLogin(router: { replace: (path: string) => void }): Promise<boolean> {
  const sb = getSupabase();
  const {
    data: { session },
  } = await sb.auth.getSession();
  if (!session) return false;
  const { data: profile } = await sb.from("profiles").select("role").eq("id", session.user.id).maybeSingle();
  if (!profile) {
    let role = session.user.user_metadata?.role;
    try { role = role || localStorage.getItem(ROLE_KEY); } catch { /* ignore */ }
    router.replace(role === "shop_owner" ? "/register" : "/customer");
    return true;
  }
  router.replace(profile.role === "shop_owner" ? "/shop" : "/customer");
  return true;
}

export const ROLE_KEY = "lm_role";
