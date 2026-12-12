"use client";
import { useLanguage } from "@/components/LanguageProvider";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CustomerNav } from "@/components/Nav";
import MoreMenu from "@/components/MoreMenu";
import ShopCard from "@/components/ShopCard";
import { Badge, SkeletonList } from "@/components/ui";
import { getSupabase } from "@/lib/supabase";
import { useLocation } from "@/lib/useLocation";
import { SHOP_CATEGORIES, SERVICE_CATEGORIES, isServiceCategory, categoryLabel } from "@/lib/categories";
import { ITEM_BY_ID } from "@/lib/items";
import { looksLikeService, matchItems, matchServiceCategories } from "@/lib/search";
import { deliveryBadge } from "@/lib/delivery";
import type { NearbyShop, ShopItemRow } from "@/lib/types";

type Filter = "all" | "free" | "mistri" | "chicken" | "general_store" | "veg";
type Radius = 2 | 5 | 10 | 1000;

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

function itemName(id: string, en?: string | null, hi?: string | null) {
  const i = ITEM_BY_ID.get(id);
  return i ? `${i.en} (${i.hi})` : en && hi ? `${en} (${hi})` : en || hi || id;
}

export default function CustomerHome() {
  const { language, bi } = useLanguage();
  const router = useRouter();
  const { coords, source, loading: locLoading, retry } = useLocation();
  const [radius, setRadius] = useState<Radius>(2);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [shops, setShops] = useState<NearbyShop[]>([]);
  const [latest, setLatest] = useState<Latest[]>([]);
  const [hits, setHits] = useState<PriceHit[]>([]);
  const [loading, setLoading] = useState(true);
  const [likes, setLikes] = useState<Set<string>>(new Set());
  const [menu, setMenu] = useState(false);
  const [catFilter, setCatFilter] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [isOwner, setIsOwner] = useState(false);
  const [banner, setBanner] = useState<{ title_en: string; title_hi: string } | null>(null);
  const [slide, setSlide] = useState(0);
  const slider = useRef<HTMLDivElement>(null);

  // ---- who am I + likes + banner ----
  useEffect(() => {
    (async () => {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) { router.replace("/"); return; }
      const [{ data: p }, { data: f }, { data: b }, { data: ownShop }] = await Promise.all([
        sb.from("profiles").select("name,role").eq("id", session.user.id).maybeSingle(),
        sb.from("favorites").select("shop_id").eq("user_id", session.user.id),
        sb.from("banners").select("title_en,title_hi").eq("active", true).limit(1),
        sb.from("shops").select("id").eq("owner_id", session.user.id).limit(1).maybeSingle(),
      ]);
      if (p) setName(p.name);
      setIsOwner(p?.role === "shop_owner" || Boolean(ownShop));
      setLikes(new Set((f ?? []).map((x: { shop_id: string }) => x.shop_id)));
      if (b && b[0]) setBanner(b[0]);
    })();
  }, [router]);

  useEffect(() => {
    try {
      const pending = localStorage.getItem("lm_pending_search");
      if (pending) {
        setQuery(pending);
        localStorage.removeItem("lm_pending_search");
      }
    } catch { /* search can be entered normally if storage is unavailable */ }
  }, []);

  // ---- nearby shops + latest products ----
  const load = useCallback(async () => {
    if (!coords) return;
    setLoading(true);
    const sb = getSupabase();
    const args = { p_lat: coords.lat, p_lng: coords.lng, p_radius_km: radius };
    const [s, l] = await Promise.all([sb.rpc("nearby_shops", args), sb.rpc("latest_products", args)]);
    let nearby = (s.data ?? []) as NearbyShop[];
    if (nearby.length) {
      const { data: extra, error: extraError } = await sb.from("shops")
        .select("id,whatsapp_number,shop_bio,delivery_mode,free_delivery_min_order,free_delivery_radius_km,outside_radius_fee,per_distance_fee,per_distance_meters,per_distance_enabled")
        .in("id", nearby.map((shop) => shop.id));
      if (!extraError && extra) {
        const byId = new Map(extra.map((shop) => [shop.id, shop]));
        nearby = nearby.map((shop) => ({ ...shop, ...byId.get(shop.id) }));
      }
    }
    setShops(nearby);
    setLatest((l.data ?? []) as Latest[]);
    setLoading(false);
  }, [coords, radius]);

  useEffect(() => { load(); }, [load]);

  // ---- Smart search ----
  const q = query.trim();
  const serviceCatIds = useMemo(() => {
    if (q.length < 2) return [] as string[];
    return matchServiceCategories(q);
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
        Number(b.avg_rating) - Number(a.avg_rating) || // 5-star -> 1-star
        Number(b.rating_count) - Number(a.rating_count) ||
        (Number(a.service_price ?? 1e9) - Number(b.service_price ?? 1e9)));
  }, [serviceSearch, serviceCatIds, shops]);

  // ---- icon filters ----
  const filtered = useMemo(() => {
    const hasService = (s: NearbyShop) => s.categories.some(isServiceCategory);
    if (catFilter) return shops.filter((s) => s.categories.includes(catFilter)).sort((a, b) => Number(b.avg_rating) - Number(a.avg_rating));
    switch (filter) {
      case "free": return shops.filter((s) => s.free_delivery_min != null && !hasService(s));
      case "mistri": return shops.filter(hasService).sort((a, b) => Number(b.avg_rating) - Number(a.avg_rating));
      case "chicken": return shops.filter((s) => s.categories.includes("chicken"));
      case "general_store": return shops.filter((s) => s.categories.includes("general_store"));
      case "veg": return shops.filter((s) => s.categories.includes("sabzi"));
      default: return shops;
    }
  }, [shops, filter, catFilter]);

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
        <button onClick={() => setMenu(true)} aria-label={bi("Menu / मेनू")} className="hidden text-2xl md:block">☰</button>
        <span className="lm-display-heading text-lg font-extrabold">{language === "hi" ? "लोकल मार्केट" : "Local Market"}</span>
        <span className="flex gap-3 text-xl">
          <Link href="/customer/orders" aria-label={bi("Notifications / सूचना")}>🔔</Link>
          <Link href="/customer/favorites" aria-label={bi("Liked / पसंदीदा")}>❤️</Link>
        </span>
        <div className="hidden md:block"><MoreMenu triggerClassName="inline-flex items-center gap-2 rounded-xl border border-white/40 bg-white px-3 py-2 text-sm font-bold text-violet-900" /></div>
      </header>

      {isOwner && (
        <Link href="/shop" className="block bg-amber-100 px-4 py-2 text-center text-sm font-semibold text-amber-900">{language === "hi" ? "मेरी दुकान पर वापस जाएं" : "⬅ Back to My Shop Dashboard"}</Link>
      )}

      {/* 2 km radius banner */}
      <div className="mx-4 mt-3 flex items-center justify-between rounded-xl bg-blue-50 p-3 text-sm">
        <div>
          📍 <b>{language === "hi" ? `${radius} किमी दायरा` : `${radius} KM Radius`}</b>
          <div className="text-xs text-gray-600">
            {locLoading ? bi("Finding location… / लोकेशन खोज रहे हैं…") : coords ? (source === "gps" ? "GPS ✔" : bi("Saved address / सेव्ड पता")) : bi("Location off / लोकेशन बंद")}
          </div>
        </div>
        <div className="flex gap-1">
          {([2, 5, 10, 1000] as Radius[]).map((r) => (
            <button key={r} onClick={() => setRadius(r)}
              className={`rounded-full px-3 py-1 text-xs font-bold ${radius === r ? "bg-blue-700 text-white" : "bg-white text-blue-700"}`}>
              {r === 1000 ? bi("All / सभी") : `${r} KM`}
            </button>
          ))}
        </div>
      </div>

      {!locLoading && !coords && (
        <div className="m-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          {language === "hi" ? "पास की दुकानें देखने के लिए लोकेशन की अनुमति दें।" : "Allow location to see shops near you."}
          <button onClick={retry} className="mt-2 block rounded-lg bg-amber-600 px-3 py-2 font-semibold text-white">{language === "hi" ? "फिर कोशिश करें" : "Try again"}</button>
        </div>
      )}

      {!loading && coords && shops.length < 2 && radius < 1000 && (
        <div className="mx-4 mt-3 rounded-xl border border-violet-200 bg-violet-50 p-3 text-sm text-violet-950">
          <p>{language === "hi" ? "इस दायरे में कम नतीजे मिले। खोज का दायरा बढ़ाएँ?" : "Fewer than two results nearby. Expand your search area?"}</p>
          <button type="button" onClick={() => setRadius(radius === 2 ? 5 : radius === 5 ? 10 : 1000)} className="mt-2 rounded-full bg-blue-700 px-3 py-1.5 text-xs font-bold text-white">
            {radius === 2 ? "5 KM" : radius === 5 ? "10 KM" : bi("All areas / सभी क्षेत्र")}
          </button>
        </div>
      )}

      {/* Search */}
      <div id="search" className="scroll-mt-28 px-4 pt-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={bi("Search: chini, atta, electrician… (खोजें)")}
          className="w-full rounded-xl border-2 border-gray-300 px-4 py-3 text-base outline-none focus:border-blue-600"
          aria-label={bi("Search / खोजें")}
        />
      </div>

      {/* 1. Horizontal icon bar */}
      <div id="categories" className="no-scrollbar mt-3 flex scroll-mt-28 gap-3 overflow-x-auto px-4 pb-1">
        {ICONS.map((i) => (
          <button key={i.id} onClick={() => { setFilter(filter === i.id ? "all" : i.id); setCatFilter(null); setQuery(""); }}
            className={`flex w-24 flex-none flex-col items-center rounded-2xl border-2 p-2 text-center text-[11px] leading-tight ${filter === i.id ? "border-blue-700 bg-blue-50" : "border-gray-200 bg-white"}`}>
            <span className="text-3xl">{i.icon}</span>
            <b className="lm-classic-serif">{language === "hi" ? i.hi : i.en}</b>
          </button>
        ))}
      </div>

      {/* Ad / offer banner */}
      {banner && (
        <div className="mx-4 mt-3 rounded-xl bg-gradient-to-r from-orange-500 to-pink-500 p-4 text-white">
          <b className="lm-promo-title">{banner.title_en}</b><div className="lm-promo-title">{banner.title_hi}</div>
        </div>
      )}

      {/* 2. Latest Products – 5 daily highlights */}
      {!searching && latest.length > 0 && (
        <section className="mt-4">
          <h2 className="lm-display-heading px-4 text-base font-bold">{language === "hi" ? "ताज़ा सामान (रोज़ के 5 खास)" : "Latest Products (5 Daily Highlights)"}</h2>
          <div ref={slider} onScroll={onSlide} className="no-scrollbar mt-2 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4">
            {latest.map((p) => {
              const it = ITEM_BY_ID.get(p.item_id);
              return (
                <Link key={p.item_id + p.shop_id} href={`/customer/shop/${p.shop_id}`}
                  className="w-[78%] flex-none snap-center rounded-2xl bg-green-50 p-4">
                  <div className="text-4xl">{it?.icon ?? "🛍️"}</div>
                  <div className="lm-classic-serif mt-1 font-bold">{bi(itemName(p.item_id, p.custom_name_en, p.custom_name_hi))}</div>
                  <div className="text-xl font-extrabold text-green-700">₹{Number(p.price)} <span className="text-sm font-semibold">/ {p.unit}</span></div>
                  <div className="lm-classic-serif text-xs text-gray-600">🏪 {p.shop_name}</div>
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
            <h2 className="lm-display-heading font-bold">{language === "hi" ? "सबसे सस्ता पहले ↑" : "Cheapest first ↑"} <span className="text-sm font-normal text-gray-600">({hits.length})</span></h2>
            {itemIds.length === 0 && <p className="text-sm text-gray-500">{language === "hi" ? "यह सामान सूची में नहीं है।" : "No such item in list. Try Hindi or English name."}</p>}
            {itemIds.length > 0 && hits.length === 0 && !loading && (
              <p className="text-sm text-gray-500">{language === "hi" ? `${radius} किमी में किसी दुकान पर उपलब्ध नहीं।` : `No shop within ${radius} KM has this in stock.`}</p>
            )}
            {hits.map((h, idx) => (
              <Link key={h.shop_id + h.item_id} href={`/customer/shop/${h.shop_id}`} className="block rounded-2xl border bg-white p-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <b className="lm-classic-serif">{bi(itemName(h.item_id, h.custom_name_en, h.custom_name_hi))}</b>
                  {idx === 0 && <Badge color="green">{language === "hi" ? "सबसे सस्ता" : "🏆 Lowest"}</Badge>}
                </div>
                <div className="text-2xl font-extrabold text-green-700">₹{h.price} <span className="text-sm font-semibold text-gray-600">/ {h.unit}</span></div>
                <div className="text-sm">🏪 <span className="lm-classic-serif">{h.shop.name}</span> · {h.shop.distance_km.toFixed(1)} km · ⏱ ~{h.shop.delivery_minutes} min</div>
                <div className="mt-1"><Badge color="green">🚚 {bi(deliveryBadge(h.shop))}</Badge></div>
              </Link>
            ))}
          </>
        )}

        {/* Worker search: highest star first */}
        {searching && serviceSearch && (
          <>
            <h2 className="lm-display-heading font-bold">{language === "hi" ? "सबसे ज़्यादा रेटिंग पहले ★" : "Top rated first ★"} <span className="text-sm font-normal text-gray-600">({serviceResults.length})</span></h2>
            {serviceResults.length === 0 && !loading && <p className="text-sm text-gray-500">{language === "hi" ? "पास में कोई कामगार नहीं मिला।" : "No worker found nearby."}</p>}
            {serviceResults.map((s) => <ShopCard key={s.id} shop={s} liked={likes.has(s.id)} onToggleLike={toggleLike} />)}
          </>
        )}

        {/* Normal feed */}
        {!searching && (
          <>
            <h2 className={`${catFilter || filter !== "all" ? "lm-classic-serif" : "lm-display-heading"} font-bold`}>
              {catFilter ? categoryLabel(catFilter, language) : filter === "all" ? bi("Nearby Shops & Services / पास की दुकानें और सेवाएं") : ((language === "hi") ? ICONS.find((i) => i.id === filter)?.hi : ICONS.find((i) => i.id === filter)?.en)}
            </h2>
            {!loading && coords && filtered.length === 0 && (
              <p className="text-sm text-gray-500">{language === "hi" ? `${radius} किमी में कुछ नहीं मिला।` : `Nothing found within ${radius} KM.`}</p>
            )}
            {filtered.map((s) => <ShopCard key={s.id} shop={s} liked={likes.has(s.id)} onToggleLike={toggleLike} />)}
          </>
        )}
      </section>

      {/* Hamburger drawer */}
      {menu && (
        <div className="fixed inset-0 z-40 flex" onClick={() => setMenu(false)}>
          <aside className="h-full w-72 overflow-y-auto bg-white p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <p className="text-lg font-bold">👤 {name || bi("Guest / अतिथि")}</p>
            <h3 className="lm-classic-serif mt-4 text-sm font-bold text-gray-500">{language === "hi" ? "श्रेणियां" : "CATEGORIES"}</h3>
            <ul className="mt-2 space-y-1 text-sm">
              {[...SHOP_CATEGORIES, ...SERVICE_CATEGORIES].map((c) => (
                <li key={c.id}>
                  <button className="w-full rounded-lg px-2 py-2 text-left hover:bg-blue-50"
                    onClick={() => { setQuery(""); setFilter("all"); setCatFilter(c.id); setMenu(false); }}>
                    <span className="lm-classic-serif">{categoryLabel(c.id, language)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>
          <div className="flex-1 bg-black/40" />
        </div>
      )}

      <CustomerNav />
    </div>
  );
}
