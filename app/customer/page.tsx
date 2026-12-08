"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CustomerNav } from "@/components/Nav";
import ShopCard from "@/components/ShopCard";
import MoreMenu from "@/components/MoreMenu";
import { Badge, SkeletonList } from "@/components/ui";
import { getSupabase } from "@/lib/supabase";
import { useLocation } from "@/lib/useLocation";
import { SHOP_CATEGORIES, SERVICE_CATEGORIES, ALL_CATEGORIES, isServiceCategory, categoryLabel } from "@/lib/categories";
import { ITEM_BY_ID } from "@/lib/items";
import { looksLikeService, matchItems } from "@/lib/search";
import { deliveryBadge } from "@/lib/delivery";
import { formatDistanceAway } from "@/lib/distance";
import { useLanguage } from "@/components/LanguageProvider";
import type { NearbyShop, ShopItemRow } from "@/lib/types";

type Filter = "all" | "free" | "mistri" | "chicken" | "general_store" | "veg";
type Radius = 2 | 5 | 10 | "all";

const ICONS: { id: Filter; icon: string; en: string; hi: string }[] = [
  { id: "free", icon: "🚚", en: "1-2 KM Free Delivery", hi: "फ्री डिलीवरी" },
  { id: "mistri", icon: "🧰", en: "Worker / Mistri", hi: "मिस्त्री" },
  { id: "chicken", icon: "🍗", en: "Chicken Shop", hi: "चिकन शॉप" },
  { id: "general_store", icon: "🛒", en: "General Store", hi: "किराना" },
  { id: "veg", icon: "🥦", en: "Veg & Fruit", hi: "सब्ज़ी-फल" },
];

interface Latest {
  item_id: string;
  custom_name_en: string | null;
  custom_name_hi: string | null;
  price: number;
  unit: string;
  shop_id: string;
  shop_name: string;
}

interface PriceHit extends ShopItemRow { shop: NearbyShop }

function itemName(id: string, en: string | null | undefined, hi: string | null | undefined, language: "en" | "hi") {
  const i = ITEM_BY_ID.get(id);
  if (i) return language === "hi" ? i.hi : i.en;
  return (language === "hi" ? hi || en : en || hi) || id;
}

export default function CustomerHome() {
  const router = useRouter();
  const { language, t } = useLanguage();
  const { coords, source, loading: locLoading, error: locError, errorCode: locErrorCode, retry } = useLocation();
  const [radius, setRadius] = useState<Radius>(2);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [shops, setShops] = useState<NearbyShop[]>([]);
  const [latest, setLatest] = useState<Latest[]>([]);
  const [hits, setHits] = useState<PriceHit[]>([]);
  const [loading, setLoading] = useState(true);
  const [likes, setLikes] = useState<Set<string>>(new Set());
  const [catFilter, setCatFilter] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [isOwner, setIsOwner] = useState(false);
  const [banner, setBanner] = useState<{ title_en: string; title_hi: string } | null>(null);
  const [slide, setSlide] = useState(0);
  const slider = useRef<HTMLDivElement>(null);

  // ---- who am I + likes + banner ----
  useEffect(() => {
    (async () => {
      let requestedCategory: string | null = null;
      try {
        requestedCategory = new URLSearchParams(window.location.search).get("category") || localStorage.getItem("lm_customer_category");
        if (requestedCategory && ALL_CATEGORIES.some((category) => category.id === requestedCategory)) setCatFilter(requestedCategory);
      } catch { /* category filtering is optional */ }
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) {
        const next = requestedCategory ? `?role=customer&category=${encodeURIComponent(requestedCategory)}` : "?role=customer";
        router.replace(`/login${next}`);
        return;
      }
      const [{ data: p }, { data: f }, { data: b }] = await Promise.all([
        sb.from("profiles").select("name,role").eq("id", session.user.id).maybeSingle(),
        sb.from("favorites").select("shop_id").eq("user_id", session.user.id),
        sb.from("banners").select("title_en,title_hi").eq("active", true).limit(1),
      ]);
      if (p) { setName(p.name); setIsOwner(p.role === "shop_owner"); }
      setLikes(new Set((f ?? []).map((x: { shop_id: string }) => x.shop_id)));
      if (b && b[0]) setBanner(b[0]);
    })();
  }, [router]);

  // ---- nearby shops + latest products ----
  const load = useCallback(async () => {
    if (!coords) {
      setShops([]);
      setLatest([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const sb = getSupabase();
    const args = { p_lat: coords.lat, p_lng: coords.lng, p_radius_km: radius === "all" ? 20040 : radius };
    try {
      const [s, l] = await Promise.all([sb.rpc("nearby_shops", args), sb.rpc("latest_products", args)]);
      const verifiedNearest = ((s.data ?? []) as NearbyShop[])
        .filter((shop) => shop.verified === true)
        .sort((a, b) => Number(a.distance_km) - Number(b.distance_km));
      setShops(verifiedNearest);
      const visibleIds = new Set(verifiedNearest.map((shop) => shop.id));
      setLatest(((l.data ?? []) as Latest[]).filter((item) => visibleIds.has(item.shop_id)));
    } finally {
      setLoading(false);
    }
  }, [coords, radius]);

  useEffect(() => { load(); }, [load]);

  // ---- Smart search ----
  const q = query.trim();
  const serviceCatIds = useMemo(() => {
    if (q.length < 2) return [] as string[];
    const low = q.toLowerCase();
    return SERVICE_CATEGORIES.filter((c) => `${c.en} ${c.hi}`.toLowerCase().includes(low)).map((c) => c.id);
  }, [q]);
  const serviceSearch = q.length >= 2 && (serviceCatIds.length > 0 || looksLikeService(q));
  const itemIds = useMemo(() => (q.length >= 2 && !serviceSearch ? matchItems(q).map((i) => i.id) : []), [q, serviceSearch]);

  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(async () => {
      if (itemIds.length === 0 || shops.length === 0) { setHits([]); return; }
      const sb = getSupabase();
      const { data } = await sb
        .from("shop_items").select("*")
        .in("shop_id", shops.map((s) => s.id)).in("item_id", itemIds).eq("in_stock", true);
      if (cancelled) return;
      const byId = new Map(shops.map((s) => [s.id, s]));
      const rows = ((data ?? []) as ShopItemRow[])
        .map((r) => ({ ...r, price: Number(r.price), shop: byId.get(r.shop_id)! }))
        .filter((r) => r.shop && r.shop.is_open)
        .sort((a, b) => a.price - b.price); // Lowest -> Highest
      setHits(rows);
    }, 300);
    return () => { cancelled = true; clearTimeout(t); };
  }, [itemIds, shops]);

  const serviceResults = useMemo(() => {
    if (!serviceSearch) return [];
    return shops
      .filter((s) => s.categories.some((c) => (serviceCatIds.length ? serviceCatIds.includes(c) : isServiceCategory(c))))
      .sort((a, b) =>
        Number(a.distance_km) - Number(b.distance_km) ||
        Number(b.avg_rating) - Number(a.avg_rating) ||
        Number(b.rating_count) - Number(a.rating_count) ||
        (Number(a.service_price ?? 1e9) - Number(b.service_price ?? 1e9)));
  }, [serviceSearch, serviceCatIds, shops]);

  // ---- icon filters ----
  const filtered = useMemo(() => {
    const hasService = (s: NearbyShop) => s.categories.some(isServiceCategory);
    if (catFilter) return shops.filter((s) => s.categories.includes(catFilter)).sort((a, b) => Number(a.distance_km) - Number(b.distance_km));
    switch (filter) {
      case "free": return shops.filter((s) => s.free_delivery_min != null && !hasService(s));
      case "mistri": return shops.filter(hasService).sort((a, b) => Number(a.distance_km) - Number(b.distance_km));
      case "chicken": return shops.filter((s) => s.categories.includes("chicken"));
      case "general_store": return shops.filter((s) => s.categories.includes("general_store"));
      case "veg": return shops.filter((s) => s.categories.includes("sabzi"));
      default: return shops;
    }
  }, [shops, filter, catFilter]);

  const radiusLabel = radius === "all" ? t("All Areas", "सभी इलाके") : t(`Within ${radius} km`, `${radius} किमी के अंदर`);
  const radiusSummary = radius === "all"
    ? { en: "All Areas", hi: "सभी इलाके" }
    : { en: `${radius} km`, hi: `${radius} किमी` };

  async function toggleLike(shopId: string) {
    const sb = getSupabase();
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return;
    const next = new Set(likes);
    if (next.has(shopId)) {
      next.delete(shopId);
      await sb.from("favorites").delete().eq("user_id", session.user.id).eq("shop_id", shopId);
    } else {
      next.add(shopId);
      await sb.from("favorites").insert({ user_id: session.user.id, shop_id: shopId });
    }
    setLikes(next);
  }

  function onSlide() {
    const el = slider.current;
    if (!el || el.children.length === 0) return;
    const w = (el.children[0] as HTMLElement).offsetWidth + 12;
    setSlide(Math.min(latest.length - 1, Math.max(0, Math.round(el.scrollLeft / w))));
  }

  const searching = q.length >= 2;

  return (
    <div className="pb-24">
      {/* Top bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between bg-blue-700 px-3 py-3 text-white">
        <MoreMenu userName={name} triggerClassName="inline-flex items-center gap-2 rounded-lg px-2 py-1 text-sm font-bold text-white hover:bg-blue-600" >
          {(close) => (
            <section className="mt-4 border-t border-slate-200 pt-4">
              <h3 className="text-sm font-bold text-gray-500">{t("CATEGORIES", "श्रेणियां")}</h3>
              <ul className="mt-2 space-y-1 text-sm">
                {[...SHOP_CATEGORIES, ...SERVICE_CATEGORIES].map((c) => (
                  <li key={c.id}>
                    <button className="w-full rounded-lg px-2 py-2 text-left hover:bg-blue-50"
                      onClick={() => { setQuery(""); setFilter("all"); setCatFilter(c.id); close(); }}>
                      {categoryLabel(c.id, language)}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </MoreMenu>
        <span className="font-bold">Local Market <span className="text-sm font-normal">लोकल मार्केट</span></span>
        <span className="flex gap-3 text-xl">
          <Link href="/customer/orders" aria-label="Notifications / सूचना">🔔</Link>
          <Link href="/customer/favorites" aria-label="Liked / पसंदीदा">❤️</Link>
        </span>
      </header>

      {isOwner && (
        <Link href="/shop" className="block bg-amber-100 px-4 py-2 text-center text-sm font-semibold text-amber-900">
          ⬅ Back to My Shop Dashboard / मेरी दुकान पर वापस जाएं
        </Link>
      )}

      {coords && (
        <div className="mx-4 mt-3 rounded-2xl border border-blue-100 bg-blue-50 p-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-extrabold text-blue-950">📍 {radiusLabel}</p>
              <p className="mt-0.5 text-[11px] text-slate-600">
                {source === "gps" ? t("Current GPS location", "वर्तमान जीपीएस स्थान") : t("Using saved profile location", "सहेजे गए प्रोफ़ाइल स्थान का उपयोग हो रहा है")} · {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
              </p>
            </div>
            <button type="button" onClick={() => void retry()} disabled={locLoading} className="rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-bold text-blue-800 disabled:opacity-60">
              {locLoading ? t("Finding location…", "स्थान खोजा जा रहा है…") : t("Refresh location", "स्थान अपडेट करें")}
            </button>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {([2, 5, 10, "all"] as Radius[]).map((value) => {
              const active = radius === value;
              const label = value === "all" ? t("All Areas", "सभी इलाके") : t(`Within ${value} km`, `${value} किमी के अंदर`);
              return <button key={String(value)} type="button" onClick={() => setRadius(value)} aria-pressed={active} className={`rounded-full px-2 py-2 text-xs font-extrabold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${active ? "bg-blue-700 text-white shadow" : "bg-white text-blue-800 hover:bg-blue-100"}`}>{label}</button>;
            })}
          </div>
        </div>
      )}

      {!locLoading && !coords && (
        <div className="m-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950" role="status">
          {locErrorCode === 1 ? (
            <>
              <p className="font-extrabold">Location access is blocked in your browser.</p>
              <p className="mt-1 text-xs">Tap the Lock/Settings icon in the top address bar → Permissions → Location → Allow, then tap Retry GPS.</p>
            </>
          ) : (
            <>
              <p className="font-extrabold">{locError || t("Allow location to find nearby shops and services.", "पास की दुकानें और सेवाएं खोजने के लिए स्थान की अनुमति दें।")}</p>
              <p className="mt-1 text-xs">{t("No radius filter is applied until a valid location is available.", "सही स्थान मिलने तक दूरी का फ़िल्टर लागू नहीं होगा।")}</p>
            </>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => void retry()} className="rounded-lg bg-amber-700 px-3 py-2 font-semibold text-white">{t("Retry GPS", "जीपीएस फिर से आज़माएं")}</button>
            <Link href="/customer/profile" className="rounded-lg border border-amber-300 bg-white px-3 py-2 font-semibold text-amber-950">{t("Check saved location", "सहेजा गया स्थान देखें")}</Link>
          </div>
        </div>
      )}

      {coords && radius === 2 && !loading && shops.length < 2 && (
        <div className="mx-4 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2.5 text-xs text-orange-950 sm:text-sm">
          <p className="font-semibold">{t("Showing shops within 2 km. Expand to 5 km or All Areas to see more.", "2 किमी के अंदर की दुकानें दिख रही हैं। और देखने के लिए 5 किमी या सभी इलाके चुनें।")}</p>
          <button type="button" onClick={() => setRadius(5)} className="shrink-0 rounded-lg bg-orange-500 px-3 py-2 font-extrabold text-white hover:bg-orange-600">{t("Expand to 5 km", "5 किमी तक बढ़ाएं")}</button>
        </div>
      )}

      {/* Search */}
      <div className="px-4 pt-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search: chini, atta, electrician… (खोजें)"
          className="w-full rounded-xl border-2 border-gray-300 px-4 py-3 text-base outline-none focus:border-blue-600"
          aria-label="Search / खोजें"
        />
      </div>

      {/* 1. Horizontal icon bar */}
      <div className="no-scrollbar mt-3 flex gap-3 overflow-x-auto px-4 pb-1">
        {ICONS.map((i) => (
          <button key={i.id} onClick={() => { setFilter(filter === i.id ? "all" : i.id); setCatFilter(null); setQuery(""); }}
            className={`flex w-24 flex-none flex-col items-center rounded-2xl border-2 p-2 text-center text-[11px] leading-tight ${filter === i.id ? "border-blue-700 bg-blue-50" : "border-gray-200 bg-white"}`}>
            <span className="text-3xl">{i.icon}</span>
            <b>{t(i.en, i.hi)}</b>
          </button>
        ))}
      </div>

      {/* Ad / offer banner */}
      {banner && (
        <div className="mx-4 mt-3 rounded-xl bg-gradient-to-r from-orange-500 to-pink-500 p-4 text-white">
          <b>{banner.title_en}</b><div>{banner.title_hi}</div>
        </div>
      )}

      {/* 2. Latest Products – 5 daily highlights */}
      {!searching && latest.length > 0 && (
        <section className="mt-4">
            <h2 className="px-4 text-base font-bold">{t("Latest Products (5 Daily Highlights)", "ताज़ा सामान (5 चुनिंदा उत्पाद)")}</h2>
          <div ref={slider} onScroll={onSlide} className="no-scrollbar mt-2 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4">
            {latest.map((p) => {
              const it = ITEM_BY_ID.get(p.item_id);
              return (
                <Link key={p.item_id + p.shop_id} href={`/customer/shop/${p.shop_id}`}
                  className="w-[78%] flex-none snap-center rounded-2xl bg-green-50 p-4">
                  <div className="text-4xl">{it?.icon ?? "🛍️"}</div>
                  <div className="mt-1 font-bold">{itemName(p.item_id, p.custom_name_en, p.custom_name_hi, language)}</div>
                  <div className="text-xl font-extrabold text-green-700">₹{Number(p.price)} <span className="text-sm font-semibold">/ {p.unit}</span></div>
                  <div className="text-xs text-gray-600">🏪 {p.shop_name}</div>
                </Link>
              );
            })}
          </div>
          <div className="mt-2 flex justify-center gap-2" aria-hidden>
            {latest.map((_, i) => (
              <span key={i} className={`h-2 w-2 rounded-full ${i === slide ? "bg-blue-700" : "bg-gray-300"}`} />
            ))}
          </div>
        </section>
      )}

      {/* Results */}
      <section className="mt-4 space-y-3 px-4">
        {(loading || locLoading) && coords !== null && <SkeletonList />}

        {/* Product search: lowest -> highest price */}
        {searching && !serviceSearch && (
          <>
            <h2 className="font-bold">{t("Cheapest first ↑", "सबसे सस्ता पहले ↑")} <span className="text-sm font-normal text-gray-600">({hits.length})</span></h2>
            {itemIds.length === 0 && <p className="text-sm text-gray-500">{t("No such item in list. Try Hindi or English name.", "यह सामान सूची में नहीं है। हिंदी या अंग्रेज़ी नाम से खोजें।")}</p>}
            {itemIds.length > 0 && hits.length === 0 && !loading && (
              <p className="text-sm text-gray-500">{t(`No shop within ${radiusSummary.en} has this in stock.`, `${radiusSummary.hi} में किसी दुकान पर यह सामान उपलब्ध नहीं है।`)}</p>
            )}
            {hits.map((h, idx) => (
              <Link key={h.shop_id + h.item_id} href={`/customer/shop/${h.shop_id}`} className="block rounded-2xl border bg-white p-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <b>{itemName(h.item_id, h.custom_name_en, h.custom_name_hi, language)}</b>
                  {idx === 0 && <Badge color="green">🏆 {t("Lowest", "सबसे सस्ता")}</Badge>}
                </div>
                <div className="text-2xl font-extrabold text-green-700">₹{h.price} <span className="text-sm font-semibold text-gray-600">/ {h.unit}</span></div>
                <div className="text-sm">🏪 {h.shop.name} · 📍 {formatDistanceAway(Number(h.shop.distance_km), language)} · ⏱ ~{h.shop.delivery_minutes} min</div>
                <div className="mt-1 text-xs font-semibold text-blue-700">🚚 {deliveryBadge(h.shop, language)}</div>
              </Link>
            ))}
          </>
        )}

        {/* Worker search: highest star first */}
        {searching && serviceSearch && (
          <>
            <h2 className="font-bold">Top rated first / सबसे ज़्यादा रेटिंग पहले ★ <span className="text-sm font-normal text-gray-600">({serviceResults.length})</span></h2>
            {serviceResults.length === 0 && !loading && <p className="text-sm text-gray-500">No worker found nearby. / पास में कोई कामगार नहीं मिला।</p>}
            {serviceResults.map((s) => <ShopCard key={s.id} shop={s} liked={likes.has(s.id)} onToggleLike={toggleLike} />)}
          </>
        )}

        {/* Normal feed */}
        {!searching && (
          <>
            <h2 className="font-bold">
              {catFilter ? categoryLabel(catFilter, language) : filter === "all" ? t("Nearby Shops & Services", "पास की दुकानें और सेवाएं") : (() => { const selected = ICONS.find((i) => i.id === filter); return selected ? t(selected.en, selected.hi) : ""; })()}
            </h2>
            {!loading && coords && filtered.length === 0 && (
              <p className="text-sm text-gray-500">{t(`Nothing found within ${radiusSummary.en}.`, `${radiusSummary.hi} में कुछ नहीं मिला।`)}</p>
            )}
            {filtered.map((s) => <ShopCard key={s.id} shop={s} liked={likes.has(s.id)} onToggleLike={toggleLike} />)}
          </>
        )}
      </section>

      <CustomerNav />
    </div>
  );
}
