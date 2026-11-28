"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "./supabase";
import type { Shop } from "./types";

// Loads the logged-in shop owner's shop. Redirects to landing / registration when needed.
export function useShop() {
  const router = useRouter();
  const [shop, setShop] = useState<Shop | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const sb = getSupabase();
    const {
      data: { session },
    } = await sb.auth.getSession();
    if (!session) {
      router.replace("/");
      return;
    }
    const { data } = await sb.from("shops").select("*").eq("owner_id", session.user.id).maybeSingle();
    if (!data) {
      router.replace("/register");
      return;
    }
    setShop(data as Shop);
    setLoading(false);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  return { shop, setShop, loading, reload: load };
}
