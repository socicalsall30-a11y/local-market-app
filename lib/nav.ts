import { getSupabase } from "./supabase";

// After login: existing profile -> go to its dashboard, no profile -> registration.
// Returns false when nobody is logged in.
export async function routeAfterLogin(router: { replace: (path: string) => void }): Promise<boolean> {
  const sb = getSupabase();
  const {
    data: { session },
  } = await sb.auth.getSession();
  if (!session) return false;
  const { data: profile } = await sb.from("profiles").select("role").eq("id", session.user.id).maybeSingle();
  if (!profile) {
    router.replace("/register");
    return true;
  }
  router.replace(profile.role === "shop_owner" ? "/shop" : "/customer");
  return true;
}

export const ROLE_KEY = "lm_role";
