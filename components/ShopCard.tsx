"use client";
import Link from "next/link";
import { NearbyShop } from "@/lib/types";
import { categoryLabel, isServiceCategory } from "@/lib/categories";
import { deliveryBadge, telLink, whatsappLink } from "@/lib/delivery";
import { formatDistanceAway } from "@/lib/distance";
import { Badge, Stars } from "./ui";
import { useLanguage } from "./LanguageProvider";

interface Props {
  shop: NearbyShop;
  liked: boolean;
  onToggleLike: (id: string) => void;
}

export default function ShopCard({ shop, liked, onToggleLike }: Props) {
  const { language, t } = useLanguage();
  const isService = shop.categories.some(isServiceCategory) && !shop.categories.some((c) => !isServiceCategory(c));
  const unitLabels: Record<string, { en: string; hi: string }> = {
    visit: { en: "visit", hi: "विज़िट" }, hour: { en: "hour", hi: "घंटा" },
    day: { en: "day", hi: "दिन" }, month: { en: "month", hi: "महीना" },
  };

  return (
    <article className="rounded-2xl border bg-white p-3 shadow-sm">
      <div className="flex gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {shop.owner_photo_url || shop.shop_photo_url ? (
          <img
            src={(isService ? shop.owner_photo_url : shop.shop_photo_url) || shop.owner_photo_url || shop.shop_photo_url || ""}
            alt={shop.name}
            loading="lazy"
            className="h-16 w-16 flex-none rounded-xl object-cover"
          />
        ) : (
          <div className="flex h-16 w-16 flex-none items-center justify-center rounded-xl bg-blue-50 text-3xl">{isService ? "🧰" : "🏪"}</div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate text-base font-bold">{shop.name}</h3>
            <button onClick={() => onToggleLike(shop.id)} aria-label={t("Like", "पसंद") } className="text-xl">
              {liked ? "❤️" : "🤍"}
            </button>
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-gray-600">
            <span className="truncate">{shop.owner_name}</span>
            <span aria-hidden="true">·</span>
            <span className="rounded-full bg-blue-50 px-2 py-0.5 font-bold text-blue-800">📍 {formatDistanceAway(Number(shop.distance_km), language)}</span>
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            {shop.categories.slice(0, 3).map((c) => (
              <Badge key={c} color={isServiceCategory(c) ? "amber" : "blue"}>{categoryLabel(c, language)}</Badge>
            ))}
            {shop.verified && <Badge color="green">✔ {t("Verified", "सत्यापित")}</Badge>}
            {!shop.is_open && <Badge color="red">{t("Closed", "बंद")}</Badge>}
          </div>
        </div>
      </div>

      {isService ? (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
          <Stars value={Number(shop.avg_rating)} count={Number(shop.rating_count)} />
          <span className="font-semibold text-green-700">
            {shop.service_price != null
              ? `₹${Number(shop.service_price)} / ${unitLabels[shop.service_price_unit ?? "visit"]?.[language] ?? shop.service_price_unit ?? "visit"}`
              : t("Price on call", "फोन पर भाव")}
          </span>
          {shop.experience_years != null && (
            <span className="text-xs text-gray-600">{t(`Exp: ${shop.experience_years} yr`, `अनुभव ${shop.experience_years} साल`)}</span>
          )}
          {shop.specialization && <span className="w-full text-xs text-gray-600">🔧 {shop.specialization}</span>}
        </div>
      ) : (
        <div className="mt-2 space-y-1 text-xs text-gray-700">
          <div className="flex items-center justify-between">
            <span>⏱ ~{shop.delivery_minutes} {t("Min", "मिनट")}</span>
            <Stars value={Number(shop.avg_rating)} count={Number(shop.rating_count)} />
          </div>
          <div className="font-semibold text-green-700">🚚 {deliveryBadge(shop, language)}</div>
          {shop.allows_pickup && <div className="text-gray-500">🏃 {t("Self pickup OK", "खुद लेने जाएं")}</div>}
        </div>
      )}

      <div className="mt-3 flex gap-2">
        <a href={telLink(shop.phone)} className="flex-1 rounded-xl bg-blue-700 py-2 text-center text-sm font-semibold text-white">
          📞 {t("Call", "कॉल")}
        </a>
        <a
          href={whatsappLink(shop.phone, `Namaste ${shop.name}, I found you on Local Market.`)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 rounded-xl bg-green-600 py-2 text-center text-sm font-semibold text-white"
        >
          💬 WhatsApp
        </a>
        {!isService && (
          <Link href={`/customer/shop/${shop.id}`} className="flex-1 rounded-xl border-2 border-blue-700 py-2 text-center text-sm font-semibold text-blue-700">
            🛒 {t("Order", "ऑर्डर")}
          </Link>
        )}
      </div>
    </article>
  );
}
