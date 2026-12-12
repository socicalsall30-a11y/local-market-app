"use client";
import { useLanguage } from "./LanguageProvider";
import Link from "next/link";
import { NearbyShop } from "@/lib/types";
import { categoryLabel, isServiceCategory } from "@/lib/categories";
import { deliveryBadge, phoneDigits, telLink, whatsappLink } from "@/lib/delivery";
import { Badge, Stars } from "./ui";

interface Props {
  shop: NearbyShop;
  liked: boolean;
  onToggleLike: (id: string) => void;
}

export default function ShopCard({ shop, liked, onToggleLike }: Props) {
  const { language, bi } = useLanguage();
  const isService = shop.categories.some(isServiceCategory) && !shop.categories.some((c) => !isServiceCategory(c));
  const unitHi: Record<string, string> = { visit: "विज़िट", hour: "घंटा", day: "दिन", month: "महीना" };
  const whatsappNumber = [shop.whatsapp_number, shop.phone]
    .map((number) => number?.trim())
    .find((number): number is string => Boolean(number && /^\d{10}$/.test(phoneDigits(number))));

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
            <h3 className="lm-classic-serif truncate text-base font-bold">{shop.name}</h3>
            <button onClick={() => onToggleLike(shop.id)} aria-label={bi("Like / पसंद")} className="text-xl">
              {liked ? "❤️" : "🤍"}
            </button>
          </div>
          <p className="truncate text-xs text-gray-600">{shop.owner_name} · {shop.distance_km.toFixed(1)} km</p>
          <div className="mt-1 flex flex-wrap gap-1">
            {shop.categories.slice(0, 3).map((c) => (
              <Badge key={c} color={isServiceCategory(c) ? "amber" : "blue"} fontStyle="classic">{categoryLabel(c, language)}</Badge>
            ))}
            {shop.verified && <Badge color="green">{language === "hi" ? "सत्यापित" : "✔ Verified"}</Badge>}
            {!shop.is_open && <Badge color="red">{language === "hi" ? "बंद" : "Closed"}</Badge>}
          </div>
        </div>
      </div>

      {isService ? (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
          <Stars value={Number(shop.avg_rating)} count={Number(shop.rating_count)} />
          <span className="font-semibold text-green-700">
            {shop.service_price != null
              ? `₹${Number(shop.service_price)} / ${language === "hi" ? unitHi[shop.service_price_unit ?? "visit"] ?? "" : shop.service_price_unit ?? "visit"}`
              : bi("Price on call / फोन पर भाव")}
          </span>
          {shop.experience_years != null && (
            <span className="text-xs text-gray-600">{language === "hi" ? `अनुभव ${shop.experience_years} साल` : `Exp: ${shop.experience_years} yr`}</span>
          )}
          {shop.specialization && <span className="w-full text-xs text-gray-600">🔧 {shop.specialization}</span>}
        </div>
      ) : (
        <div className="mt-2 space-y-1 text-xs text-gray-700">
          <div className="flex items-center justify-between">
            <span>⏱ ~{shop.delivery_minutes} {language === "hi" ? "मिनट" : "Min"}</span>
            <Stars value={Number(shop.avg_rating)} count={Number(shop.rating_count)} />
          </div>
          <div><Badge color="green">🚚 {bi(deliveryBadge(shop))}</Badge></div>
          {shop.allows_pickup && <div className="text-gray-500">{language === "hi" ? "खुद लेने जाएं" : "🏃 Self pickup OK"}</div>}
        </div>
      )}

      <div className="mt-3 flex gap-2">
        <a href={telLink(shop.phone)} className="flex-1 rounded-xl bg-blue-700 py-2 text-center text-sm font-semibold text-white">{language === "hi" ? "कॉल" : "📞 Call"}</a>
        {whatsappNumber && (
          <a
            href={whatsappLink(whatsappNumber, language === "hi" ? `नमस्ते ${shop.name}, मुझे आपका दुकान Local Market पर मिला।` : `Hi ${shop.name}, I found your shop on Local Market.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 rounded-xl bg-green-600 py-2 text-center text-sm font-semibold text-white"
          >
            💬 WhatsApp
          </a>
        )}
        {!isService && (
          <Link href={`/customer/shop/${shop.id}`} className="flex-1 rounded-xl border-2 border-blue-700 py-2 text-center text-sm font-semibold text-blue-700">{language === "hi" ? "ऑर्डर" : "🛒 Order"}</Link>
        )}
      </div>
    </article>
  );
}
