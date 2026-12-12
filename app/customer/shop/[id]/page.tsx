"use client";
import { useLanguage } from "@/components/LanguageProvider";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import { ITEM_BY_ID } from "@/lib/items";
import { distanceBetweenKm, quoteDelivery, deliveryBadge, telLink, whatsappLink } from "@/lib/delivery";
import { Badge, Stars, SkeletonList } from "@/components/ui";
import type { OrderLine, Shop, ShopItemRow } from "@/lib/types";

type PayMethod = "COD" | "UPI_ON_DELIVERY";

export default function ShopPage() {
  const { language, bi } = useLanguage();
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [shop, setShop] = useState<Shop | null>(null);
  const [rows, setRows] = useState<ShopItemRow[]>([]);
  const [rating, setRating] = useState<{ avg: number; n: number; mine: number }>({ avg: 0, n: 0, mine: 0 });
  const [qty, setQty] = useState<Record<string, number>>({});
  const [mode, setMode] = useState<"delivery" | "pickup">("delivery");
  const [pay, setPay] = useState<PayMethod>("COD"); // safe default
  const [address, setAddress] = useState("");
  const [customerCoords, setCustomerCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [canSwitchShopView, setCanSwitchShopView] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) { router.replace("/"); return; }
      const [{ data: s }, { data: it }, { data: r }, { data: p }, { data: ownShop }] = await Promise.all([
        sb.from("shops").select("*").eq("id", id).maybeSingle(),
        sb.from("shop_items").select("*").eq("shop_id", id).eq("in_stock", true),
        sb.from("ratings").select("user_id,stars").eq("shop_id", id),
        sb.from("profiles").select("address,lat,lng,role").eq("id", session.user.id).maybeSingle(),
        sb.from("shops").select("id").eq("owner_id", session.user.id).limit(1).maybeSingle(),
      ]);
      setShop((s as Shop) ?? null);
      setRows(((it ?? []) as ShopItemRow[]).map((x) => ({ ...x, price: Number(x.price) })));
      const list = (r ?? []) as { user_id: string; stars: number }[];
      setRating({
        avg: list.length ? list.reduce((a, b) => a + b.stars, 0) / list.length : 0,
        n: list.length,
        mine: list.find((x) => x.user_id === session.user.id)?.stars ?? 0,
      });
      setAddress(p?.address ?? "");
      setCustomerCoords(p?.lat != null && p?.lng != null ? { lat: Number(p.lat), lng: Number(p.lng) } : null);
      setCanSwitchShopView(p?.role === "shop_owner" || Boolean(ownShop));
      setLoading(false);
    })();
  }, [id, router]);

  const lines: OrderLine[] = useMemo(
    () =>
      rows.filter((r) => (qty[r.item_id] ?? 0) > 0).map((r) => ({
        item_id: r.item_id,
        name: ITEM_BY_ID.get(r.item_id) ? `${ITEM_BY_ID.get(r.item_id)!.en} (${ITEM_BY_ID.get(r.item_id)!.hi})` : `${r.custom_name_hi ?? ""} ${r.custom_name_en ?? ""}`.trim(),
        price: r.price, unit: r.unit, qty: qty[r.item_id],
      })),
    [rows, qty]
  );
  const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0);
  const distanceKm = shop ? distanceBetweenKm(customerCoords, shop) : null;
  const quote = shop ? quoteDelivery(shop, subtotal, distanceKm) : { fee: 0, isFree: false, amountToFree: 0 };
  const fee = mode === "pickup" ? 0 : quote.fee;
  const total = subtotal + fee;

  useEffect(() => {
    if (!shop) return;
    if (shop.delivery_mode === "pickup_only") setMode("pickup");
    else if (!shop.allows_pickup) setMode("delivery");
  }, [shop]);

  async function rate(stars: number) {
    const sb = getSupabase();
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return;
    const { error } = await sb.from("ratings").upsert({ shop_id: id, user_id: session.user.id, stars });
    if (!error) setRating((r) => ({ ...r, mine: stars }));
  }

  async function placeOrder() {
    if (!shop || lines.length === 0) return;
    if (mode === "delivery" && address.trim().length < 5) { setMsg(bi("Enter delivery address / डिलीवरी का पता लिखें")); return; }
    setBusy(true); setMsg(null);
    const sb = getSupabase();
    const { data: { session } } = await sb.auth.getSession();
    if (!session) { router.replace("/"); return; }
    // Server recalculates prices, stock and delivery fee; the totals shown here are only a preview.
    const { data: orderId, error } = await sb.rpc("create_order_secure", {
      p_shop_id: shop.id,
      p_items: lines.map((l) => ({ item_id: l.item_id, qty: l.qty, name: l.name })),
      p_delivery_type: mode,
      p_address: mode === "delivery" ? address.trim() : null,
      p_payment: pay,
    });
    setBusy(false);
    if (error) {
      const m = (error.message || "").toLowerCase();
      setMsg(
        m.includes("out of stock") ? bi("Some item is out of stock. Refresh. / कोई सामान उपलब्ध नहीं, पेज रिफ्रेश करें") :
        m.includes("closed") ? bi("Shop is closed now. / दुकान अभी बंद है") :
        bi("Order failed. Try again. / ऑर्डर नहीं हुआ, फिर कोशिश करें")
      );
      return;
    }
    if (typeof orderId !== "string" || !orderId) {
      setMsg(bi("Order was accepted but its confirmation ID was not returned. Check My Orders. / ऑर्डर हुआ, लेकिन पुष्टि ID नहीं मिली। मेरे ऑर्डर देखें।"));
      return;
    }
    router.push(`/customer/orders?placed=${encodeURIComponent(orderId)}`);
  }

  if (loading) return <SkeletonList />;
  if (!shop) return <p className="p-6">{language === "hi" ? "दुकान नहीं मिली" : "Shop not found"}</p>;

  return (
    <div className="pb-48">
      <header className="sticky top-0 z-20 flex items-center gap-3 bg-blue-700 px-3 py-3 text-white">
        <Link href="/customer" aria-label={bi("Back / वापस")} className="text-xl">←</Link>
        <b className="lm-classic-serif truncate">{shop.name}</b>
        {canSwitchShopView && <Link href="/shop" className="ml-auto shrink-0 rounded-lg bg-white/15 px-3 py-2 text-xs font-semibold">{language === "hi" ? "दुकान व्यू" : "Shop View"}</Link>}
      </header>

      <div className="space-y-1 p-4 text-sm">
        <div className="flex items-center justify-between">
          <Stars value={rating.avg} count={rating.n} />
          <span>⏱ ~{shop.delivery_minutes} {language === "hi" ? "मिनट" : "Min"}</span>
        </div>
        <p><Badge color="green">🚚 {bi(deliveryBadge(shop))}</Badge></p>
        <p className="text-gray-600">📍 {shop.address}</p>
        <div className="flex gap-2 pt-2">
          <a href={telLink(shop.phone)} className="flex-1 rounded-xl bg-blue-700 py-2 text-center font-semibold text-white">{language === "hi" ? "कॉल" : "📞 Call"}</a>
          <a href={whatsappLink(shop.whatsapp_number || shop.phone, language === "hi" ? `नमस्ते ${shop.name}, मैं आपका ऑर्डर पूछना चाहता/चाहती हूँ।` : `Hi ${shop.name}, I would like to ask about an order.`)} target="_blank" rel="noopener noreferrer" className="flex-1 rounded-xl bg-green-600 py-2 text-center font-semibold text-white">{language === "hi" ? "💬 WhatsApp पर चैट करें" : "💬 Chat on WhatsApp"}</a>
        </div>
        <div className="pt-2">
          {language === "hi" ? "रेटिंग दें:" : "Rate this shop:"}{" "}
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} onClick={() => rate(n)} aria-label={`${n} star`} className={`text-2xl ${n <= rating.mine ? "text-amber-500" : "text-gray-300"}`}>★</button>
          ))}
        </div>
      </div>

      <h2 className="lm-display-heading px-4 font-extrabold">{language === "hi" ? "सामान" : "Items"}</h2>
      <ul className="divide-y">
        {rows.length === 0 && <li className="p-4 text-sm text-gray-500">{language === "hi" ? "कोई सामान उपलब्ध नहीं।" : "No items in stock."}</li>}
        {rows.map((r) => {
          const it = ITEM_BY_ID.get(r.item_id);
          const q = qty[r.item_id] ?? 0;
          return (
            <li key={r.item_id} className="flex items-center gap-3 px-4 py-3">
              <span className="text-3xl">{it?.icon ?? "🛍️"}</span>
              <div className="min-w-0 flex-1">
                <div className="lm-classic-serif truncate font-semibold">{it ? (language === "hi" ? it.hi : it.en) : (language === "hi" ? r.custom_name_hi || r.custom_name_en : r.custom_name_en || r.custom_name_hi)}</div>
                <div className="text-green-700">₹{r.price} / {r.unit}</div>
              </div>
              <div className="flex items-center gap-2">
                {q === 0 ? (
                  <button type="button" onClick={() => setQty({ ...qty, [r.item_id]: 1 })} className="lm-promo-badge rounded-lg border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-black text-green-700">ADD</button>
                ) : (
                  <>
                    <button onClick={() => setQty({ ...qty, [r.item_id]: Math.max(0, q - 1) })} aria-label="Remove one" className="h-8 w-8 rounded-full bg-gray-200 text-lg">−</button>
                    <span className="w-5 text-center">{q}</span>
                    <button onClick={() => setQty({ ...qty, [r.item_id]: q + 1 })} aria-label="Add one" className="h-8 w-8 rounded-full bg-green-600 text-lg text-white">+</button>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {lines.length > 0 && (
        <div className="lm-cart-checkout fixed left-1/2 z-30 w-full max-w-md -translate-x-1/2 space-y-2 border-t bg-white p-3 text-sm shadow-lg">
          <div className="flex gap-2">
            {shop.delivery_mode !== "pickup_only" && <button onClick={() => setMode("delivery")} className={`flex-1 rounded-lg border-2 py-1.5 ${mode === "delivery" ? "border-blue-700 bg-blue-50 font-bold" : "border-gray-200"}`}>{language === "hi" ? "डिलीवरी" : "🚚 Delivery"}</button>}
            {shop.allows_pickup && (
              <button onClick={() => setMode("pickup")} className={`flex-1 rounded-lg border-2 py-1.5 ${mode === "pickup" ? "border-blue-700 bg-blue-50 font-bold" : "border-gray-200"}`}>{language === "hi" ? "खुद लें" : "🏃 Self Pickup"}</button>
            )}
          </div>
          {mode === "delivery" && (
            <>
              <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder={bi("Delivery address / डिलीवरी का पता")} className="w-full rounded-lg border px-3 py-2" />
              {!quote.isFree && quote.amountToFree > 0 && (
                <p className="text-xs text-amber-700">{language === "hi" ? `फ्री डिलीवरी के लिए ₹${quote.amountToFree} और जोड़ें` : `Add ₹${quote.amountToFree} more for FREE delivery`}</p>
              )}
              {shop.per_distance_enabled && distanceKm === null && <p className="text-xs text-amber-800">{language === "hi" ? "दूरी शुल्क के लिए प्रोफ़ाइल में लोकेशन सेव करें; अभी आधार शुल्क दिखाया है।" : "Save your location in Profile for distance pricing; the base fee is shown for now."}</p>}
            </>
          )}
          <div className="flex gap-2 text-xs">
            <label className="flex flex-1 items-center gap-1"><input type="radio" checked={pay === "COD"} onChange={() => setPay("COD")} /> {language === "hi" ? "कैश ऑन डिलीवरी" : "Cash on Delivery"}</label>
            <label className="flex flex-1 items-center gap-1"><input type="radio" checked={pay === "UPI_ON_DELIVERY"} onChange={() => setPay("UPI_ON_DELIVERY")} /> {language === "hi" ? "डिलीवरी पर UPI" : "UPI on Delivery"}</label>
          </div>
          <div className="flex items-center justify-between">
            <span>Items ₹{subtotal} + {fee === 0 ? bi("Delivery FREE / डिलीवरी फ्री") : `Delivery ₹${fee}`}</span>
            <b className="text-lg">₹{total}</b>
          </div>
          {msg && <p role="alert" className="text-xs text-red-600">{msg}</p>}
          <button onClick={placeOrder} disabled={busy} className="w-full rounded-xl bg-green-600 py-3 font-bold text-white disabled:bg-green-300">
            {busy ? bi("Placing… / भेज रहे हैं…") : bi("Place Order / ऑर्डर करें")}
          </button>
          <p className="text-center text-[11px] text-gray-500">{language === "hi" ? "सामान मिलने पर ही भुगतान करें।" : "Pay only when you receive."}</p>
        </div>
      )}
    </div>
  );
}
