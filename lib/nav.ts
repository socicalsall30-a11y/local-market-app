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
    if (role === "shop_owner") {
      takePendingRoute("shop_owner");
      router.replace("/register");
    } else {
      router.replace(takePendingRoute("customer") ?? "/customer");
    }
    return true;
  }
  const role = profile.role === "shop_owner" ? "shop_owner" : "customer";
  router.replace(takePendingRoute(role) ?? (role === "shop_owner" ? "/shop" : "/customer"));
  return true;
}

export const ROLE_KEY = "lm_role";
export const PENDING_ROUTE_KEY = "lm_after_auth_path";

function takePendingRoute(role: "customer" | "shop_owner"): string | null {
  try {
    const path = localStorage.getItem(PENDING_ROUTE_KEY);
    localStorage.removeItem(PENDING_ROUTE_KEY);
    const allowed = role === "customer"
      ? ["/customer", "/customer/orders", "/customer/favorites", "/customer/profile", "/customer/lowest"]
      : ["/shop", "/shop/items", "/shop/orders", "/shop/profile"];
    return path && allowed.includes(path) ? path : null;
  } catch {
    return null;
  }
}
