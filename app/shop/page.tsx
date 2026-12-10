"use client";
import { useLanguage } from "@/components/LanguageProvider";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ShopNav } from "@/components/Nav";
import { SkeletonList, Stars } from "@/components/ui";
import { useShop } from "@/lib/useShop";
import { getSupabase } from "@/lib/supabase";

interface News { id: string; text_en: string; text_hi: string }

export default function ShopHome() {
  const { language, bi } = useLanguage();
  const { shop, setShop, loading } = useShop();
  const [news, setNews] = useState<News[]>([]);
  const [newOrders, setNewOrders] = useState(0);
  const [todayOrders, setTodayOrders] = useState(0);
  const [sales, setSales] = useState(0);
  const [rating, setRating] = useState({ avg: 0, n: 0 });

  useEffect(() => {
    if (!shop) return;
    const sb = getSupabase();
    const load = async () => {
      const [{ data: n }, { data: o }, { data: r }] = await Promise.all([
        sb.from("news").select("id,text_en,text_hi").eq("active", true).order("created_at", { ascending: false }).limit(5),
        sb.from("orders").select("status,total,created_at").eq("shop_id", shop.id),
        sb.from("ratings").select("stars").eq("shop_id", shop.id),
      ]);
      setNews((n ?? []) as News[]);
      const orders = (o ?? []) as { status: string; total: number; created_at: string }[];
      const today = new Date().toDateString();
      setNewOrders(orders.filter((x) => x.status === "pending").length);
      setTodayOrders(orders.filter((x) => new Date(x.created_at).toDateString() === today).length);
      setSales(orders.filter((x) => x.status === "accepted" || x.status === "completed").reduce((a, b) => a + Number(b.total), 0));
      const rs = (r ?? []) as { stars: number }[];
      setRating({ avg: rs.length ? rs.reduce((a, b) => a + b.stars, 0) / rs.length : 0, n: rs.length });
    };
    load();
    // live order bell
    const ch = sb.channel("shop-orders").on("postgres_changes", { event: "*", schema: "public", table: "orders", filter: `shop_id=eq.${shop.id}` }, load).subscribe();
    return () => { sb.removeChannel(ch); };
  }, [shop]);

  async function toggleOpen() {
    if (!shop) return;
    const next = !shop.is_open;
    setShop({ ...shop, is_open: next });
    await getSupabase().from("shops").update({ is_open: next }).eq("id", shop.id);
  }

  if (loading || !shop) return <SkeletonList />;

  const tickerText = news.length
    ? news.map((n) => `📰 ${language === "hi" ? n.text_hi || n.text_en : n.text_en || n.text_hi}`).join("   •   ")
    : bi("📰 Welcome to Local Market / लोकल मार्केट में आपका स्वागत है   •   Keep your rates updated to get more customers / ज़्यादा ग्राहकों के लिए रेट अपडेट रखें");

  return (
    <div className="pb-24">
      <header className="flex items-center justify-between bg-blue-700 px-4 py-3 text-white">
        <div className="min-w-0">
          <b className="lm-classic-serif block truncate">{shop.name}</b>
          <span className="lm-promo-inline text-xs">{shop.verified ? bi("✔ Verified / सत्यापित") : bi("⏳ Verification pending / सत्यापन बाकी")}</span>
        </div>
        <Link href="/shop/orders" aria-label={bi("Order bell / ऑर्डर घंटी")} className="relative text-2xl">
          🔔{newOrders > 0 && <span className="absolute -right-2 -top-1 rounded-full bg-red-500 px-1.5 text-xs font-bold">{newOrders}</span>}
        </Link>
      </header>

      {/* Scrolling bilingual NEWS ticker */}
      <div className="overflow-hidden bg-yellow-100 py-2 text-sm font-semibold text-yellow-900" aria-label={bi("News / समाचार")}>
        <span className="ticker">{tickerText}</span>
      </div>

      <div className="space-y-4 p-4">
        <div className="flex items-center justify-between rounded-2xl bg-white p-4 shadow">
          <div>
            <b>{language === "hi" ? "दुकान" : "Shop"} {shop.is_open ? bi("OPEN / खुली है") : bi("CLOSED / बंद है")}</b>
            <div className="text-xs text-gray-500">{language === "hi" ? "खुले होने पर ही ग्राहक आपको देखेंगे।" : "Customers see you only when open."}</div>
          </div>
          <button onClick={toggleOpen} role="switch" aria-checked={shop.is_open}
            className={`relative h-8 w-14 flex-none rounded-full transition ${shop.is_open ? "bg-green-500" : "bg-gray-300"}`}>
            <span className={`absolute top-1 h-6 w-6 rounded-full bg-white transition-all ${shop.is_open ? "left-[30px]" : "left-1"}`} />
          </button>
        </div>

        {/* Role switch */}
        <Link href="/customer" className="flex items-center justify-center gap-3 rounded-2xl bg-blue-700 p-4 text-white shadow-lg">
          <span className="text-2xl">🔁</span>
          <span className="text-center font-bold">{language === "hi" ? "ग्राहक व्यू पर जाएं (मार्केट रेट देखें)" : "Switch to Customer View (see market rates)"}</span>
        </Link>

        <h2 className="lm-display-heading font-extrabold">{language === "hi" ? "डैशबोर्ड आंकड़े" : "Dashboard stats"}</h2>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white p-3 shadow"><div className="text-xs text-gray-600">{language === "hi" ? "आज के ऑर्डर" : "Today&apos;s Orders"}</div><div className="text-2xl font-extrabold">{todayOrders}</div></div>
          <div className="rounded-2xl bg-white p-3 shadow"><div className="text-xs text-gray-600">{language === "hi" ? "कुल बिक्री" : "Total Sales"}</div><div className="text-2xl font-extrabold">₹{sales}</div></div>
        </div>
        <div className="rounded-2xl bg-white p-3 shadow text-sm">
          {language === "hi" ? "आपकी रेटिंग:" : "Your rating:"} <Stars value={rating.avg} count={rating.n} />
        </div>

        <h2 className="lm-display-heading font-extrabold">{language === "hi" ? "क्विक एक्शन" : "Quick actions"}</h2>
        <div className="grid grid-cols-2 gap-3 text-sm font-semibold">
          <Link href="/shop/profile" className="rounded-2xl bg-white p-3 shadow">{language === "hi" ? "दुकान का प्रबंधन" : "Manage Shop"}</Link>
          <Link href="/shop/items" className="rounded-2xl bg-white p-3 shadow">{language === "hi" ? "सामान की सूची" : "Item Directory"}</Link>
        </div>
      </div>
      <ShopNav />
    </div>
  );
}
