"use client";
import { useLanguage } from "@/components/LanguageProvider";
import { useEffect, useState } from "react";
import Link from "next/link";
import { CustomerNav } from "@/components/Nav";
import { SkeletonList } from "@/components/ui";
import { getSupabase } from "@/lib/supabase";
import { useLocation } from "@/lib/useLocation";
import { ITEM_BY_ID } from "@/lib/items";
import { telLink } from "@/lib/delivery";

interface Low {
  item_id: string; custom_name_en: string | null; custom_name_hi: string | null;
  price: number; unit: string; shop_id: string; shop_name: string; phone: string; distance_km: number;
}

export default function Lowest() {
  const { language, bi } = useLanguage();
  const { coords, loading: locLoading } = useLocation();
  const [rows, setRows] = useState<Low[] | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    if (!coords) return;
    const sb = getSupabase();
    const load = async () => {
      const { data } = await sb.rpc("lowest_prices", { p_lat: coords.lat, p_lng: coords.lng, p_radius_km: 2 });
      setRows(((data ?? []) as Low[]).map((r) => ({ ...r, price: Number(r.price) })));
    };
    load();
    // live price updates
    const ch = sb.channel("lowest").on("postgres_changes", { event: "*", schema: "public", table: "shop_items" }, load).subscribe();
    return () => { sb.removeChannel(ch); };
  }, [coords]);

  const shown = (rows ?? []).filter((r) => {
    const it = ITEM_BY_ID.get(r.item_id);
    return `${it?.hi ?? ""} ${it?.en ?? ""} ${r.custom_name_en ?? ""} ${r.custom_name_hi ?? ""}`.toLowerCase().includes(q.toLowerCase());
  });

  return (
    <div className="pb-24">
      <header className="lm-display-heading bg-green-700 px-4 py-3 font-extrabold text-white">{language === "hi" ? "आज का सबसे सस्ता भाव" : "Today&apos;s Lowest Price"}</header>
      <div className="p-4">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={bi("Search item / सामान खोजें")} className="w-full rounded-xl border-2 px-4 py-3" />
      </div>
      {(locLoading || rows === null) && coords ? <SkeletonList /> : null}
      {!locLoading && !coords && <p className="px-4 text-sm text-amber-800">{language === "hi" ? "लोकेशन चालू करें।" : "Turn on location."}</p>}
      <ul className="space-y-2 px-4">
        {shown.map((r) => {
          const it = ITEM_BY_ID.get(r.item_id);
          return (
            <li key={r.item_id + r.unit} className="flex items-center gap-3 rounded-xl border bg-white p-3">
              <span className="text-3xl">{it?.icon ?? "🛍️"}</span>
              <div className="min-w-0 flex-1">
                <div className="lm-classic-serif truncate font-semibold">{it ? `${it.hi} (${it.en})` : `${r.custom_name_hi ?? ""} ${r.custom_name_en ?? ""}`}</div>
                <Link href={`/customer/shop/${r.shop_id}`} className="lm-classic-serif text-xs text-blue-700 underline">🏪 {r.shop_name} · {r.distance_km.toFixed(1)} km</Link>
              </div>
              <div className="text-right">
                <div className="text-lg font-extrabold text-green-700">₹{r.price}</div>
                <div className="text-xs text-gray-500">/ {r.unit}</div>
              </div>
              <a href={telLink(r.phone)} aria-label={bi("Call / कॉल")} className="text-xl">📞</a>
            </li>
          );
        })}
        {rows !== null && shown.length === 0 && <li className="text-sm text-gray-500">{language === "hi" ? "अभी कोई भाव नहीं।" : "No rates yet."}</li>}
      </ul>
      <CustomerNav />
    </div>
  );
}
