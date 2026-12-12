import { getSupabase } from "./supabase";

export async function routeAfterLogin(router: { replace: (path: string) => void }): Promise<boolean> {
  const sb = getSupabase();
  const {
    data: { session },
  } = await sb.auth.getSession();
  if (!session) return false;

  const { data: profile } = await sb.from("profiles").select("role").eq("id", session.user.id).maybeSingle();
  if (profile?.role === "admin") {
    takePendingRoute("admin");
    router.replace("/admin");
    return true;
  }
  if (profile?.role === "shop_owner" || profile?.role === "customer") {
    const role = profile.role;
    router.replace(takePendingRoute(role) ?? (role === "shop_owner" ? "/shop" : "/customer"));
    return true;
  }

  // Auth metadata records the signup choice. Local storage is only a fallback for
  // older accounts that predate that metadata; it never overrides a saved profile.
  let preferredRole = session.user.user_metadata?.role;
  if (preferredRole !== "shop_owner" && preferredRole !== "customer") {
    try { preferredRole = localStorage.getItem(ROLE_KEY); } catch { /* ignore */ }
  }
  const role = preferredRole === "shop_owner" ? "shop_owner" : "customer";
  router.replace(takePendingRoute(role) ?? (role === "shop_owner" ? "/register" : "/customer"));
  return true;
}

export const ROLE_KEY = "lm_role";
export const PENDING_ROUTE_KEY = "lm_after_auth_path";

function takePendingRoute(role: "customer" | "shop_owner" | "admin"): string | null {
  try {
    const path = localStorage.getItem(PENDING_ROUTE_KEY);
    localStorage.removeItem(PENDING_ROUTE_KEY);
    const shopPaths = ["/shop", "/shop/items", "/shop/orders", "/shop/profile"];
    const customerPaths = ["/customer", "/customer/orders", "/customer/favorites", "/customer/profile", "/customer/lowest"];
    const allowed = role === "admin"
      ? ["/admin"]
      : [...shopPaths, ...customerPaths];
    return path && (allowed.includes(path) || (role !== "admin" && /^\/customer\/shop\/[a-f0-9-]+$/i.test(path))) ? path : null;
  } catch {
    return null;
  }
}
