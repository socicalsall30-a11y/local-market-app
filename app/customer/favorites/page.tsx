"use client";
import { useLanguage } from "@/components/LanguageProvider";
import { useEffect, useState } from "react";
import Link from "next/link";
import { CustomerNav } from "@/components/Nav";
import ShopCard from "@/components/ShopCard";
import { SkeletonList } from "@/components/ui";
import { getSupabase } from "@/lib/supabase";
import { useLocation } from "@/lib/useLocation";
import type { NearbyShop } from "@/lib/types";

export default function Favorites() {
  const { language, bi } = useLanguage();
  const { coords } = useLocation();
  const [shops, setShops] = useState<NearbyShop[] | null>(null);
  const [likes, setLikes] = useState<Set<string>>(new Set());

  useEffect(() => {
    (async () => {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      const { data: f } = await sb.from("favorites").select("shop_id").eq("user_id", session.user.id);
      const ids = new Set((f ?? []).map((x: { shop_id: string }) => x.shop_id));
      setLikes(ids);
      if (!coords) return;
      // wide radius so liked shops always show, with distance
      const { data } = await sb.rpc("nearby_shops", { p_lat: coords.lat, p_lng: coords.lng, p_radius_km: 50 });
      setShops(((data ?? []) as NearbyShop[]).filter((s) => ids.has(s.id)));
    })();
  }, [coords]);

  async function toggle(id: string) {
    const sb = getSupabase();
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return;
    await sb.from("favorites").delete().eq("user_id", session.user.id).eq("shop_id", id);
    setLikes((s) => { const n = new Set(s); n.delete(id); return n; });
    setShops((s) => (s ?? []).filter((x) => x.id !== id));
  }

  return (
    <div className="pb-24">
      <header className="flex items-center gap-3 bg-blue-700 px-4 py-3 font-bold text-white">
        <Link href="/customer">←</Link> {language === "hi" ? "पसंदीदा लिस्ट" : "Liked Shops"}
      </header>
      {shops === null ? <SkeletonList /> : (
        <div className="space-y-3 p-4">
          {shops.length === 0 && <p className="text-sm text-gray-500">{language === "hi" ? "अभी कोई पसंदीदा नहीं।" : "No liked shops yet."}</p>}
          {shops.map((s) => <ShopCard key={s.id} shop={s} liked={likes.has(s.id)} onToggleLike={toggle} />)}
        </div>
      )}
      <CustomerNav />
    </div>
  );
}
