"use client";

import { useLanguage } from "@/components/LanguageProvider";
import { ShopNav } from "@/components/Nav";
import ShopOrderHistory from "@/components/ShopOrderHistory";
import ShopOrderLinks from "@/components/ShopOrderLinks";
import { SkeletonList } from "@/components/ui";
import { useShop } from "@/lib/useShop";

export default function ShopOrders() {
  const { t } = useLanguage();
  const { shop, loading } = useShop();

  if (loading || !shop) return <SkeletonList />;

  return (
    <div className="min-h-screen pb-28">
      <header className="flex items-center justify-between gap-3 bg-blue-700 px-4 py-3 text-white">
        <h1 className="text-lg font-bold">{t("Orders", "ऑर्डर")}</h1>
        <ShopOrderLinks shopId={shop.id} />
      </header>
      <main className="mx-auto max-w-3xl space-y-4 p-4">
        <ShopOrderHistory shopId={shop.id} />
      </main>
      <ShopNav />
    </div>
  );
}
