"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { useLanguage } from "@/components/LanguageProvider";

export default function ShopOrderLinks({ shopId, initialCount }: { shopId: string; initialCount?: number }) {
  const { t } = useLanguage();
  const [pendingCount, setPendingCount] = useState(initialCount ?? 0);

  useEffect(() => {
    let active = true;
    const loadCount = async () => {
      const { count, error } = await getSupabase().from("orders")
        .select("id", { count: "exact", head: true })
        .eq("shop_id", shopId)
        .eq("status", "pending");
      if (active && !error) setPendingCount(count ?? 0);
    };
    void loadCount();
    window.addEventListener("lm:shop-orders-changed", loadCount);
    return () => {
      active = false;
      window.removeEventListener("lm:shop-orders-changed", loadCount);
    };
  }, [shopId]);

  const badge = pendingCount > 0 && (
    <span className="absolute -right-2 -top-2 min-w-6 animate-pulse rounded-full bg-blue-600 px-1.5 py-0.5 text-center text-[10px] font-extrabold text-white shadow" aria-label={t(`${pendingCount} pending orders`, `${pendingCount} नए ऑर्डर`)}>
      ✓ {pendingCount}
    </span>
  );

  return (
    <div className="flex items-center gap-3" aria-label={t("Order alerts", "ऑर्डर अलर्ट")}>
      <Link href="/shop/orders?tab=new" aria-label={t("Basket, new orders", "बास्केट, नए ऑर्डर")} className={`relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-white/15 text-2xl ${pendingCount ? "animate-pulse" : ""}`}>
        <span aria-hidden="true">🧺</span>{badge}
      </Link>
      <Link href="/shop/orders?tab=new" aria-label={t("Bell, new orders", "घंटी, नए ऑर्डर")} className={`relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-white/15 text-2xl ${pendingCount ? "animate-pulse" : ""}`}>
        <span aria-hidden="true">🔔</span>{badge}
      </Link>
    </div>
  );
}
