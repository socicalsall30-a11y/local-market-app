"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import { ITEM_BY_ID } from "@/lib/items";
import { quoteDelivery, deliveryBadge, telLink, whatsappLink } from "@/lib/delivery";
import { Stars, SkeletonList } from "@/components/ui";
import { useLanguage } from "@/components/LanguageProvider";
import type { OrderLine, Shop, ShopItemRow } from "@/lib/types";

type PayMethod = "COD" | "UPI_ON_DELIVERY";

export default function ShopPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { language } = useLanguage();
  const [shop, setShop] = useState<Shop | null>(null);
  const [rows, setRows] = useState<ShopItemRow[]>([]);
  const [rating, setRating] = useState<{ avg: number; n: number; mine: number }>({ avg: 0, n: 0, mine: 0 });
  const [qty, setQty] = useState<Record<string, number>>({});
  const [mode, setMode] = useState<"delivery" | "pickup">("delivery");
  const [pay, setPay] = useState<PayMethod>("COD"); // safe default
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) { router.replace("/"); return; }
      const [{ data: s }, { data: it }, { data: r }, { data: p }] = await Promise.all([
        sb.from("shops").select("*").eq("id", id).maybeSingle(),
        sb.from("shop_items").select("*").eq("shop_id", id).eq("in_stock", true),
        sb.from("ratings").select("user_id,stars").eq("shop_id", id),
        sb.from("profiles").select("address").eq("id", session.user.id).maybeSingle(),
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
      setLoading(false);
    })();
  }, [id, router]);

  const lines: OrderLine[] = useMemo(
    () =>
      rows.filter((r) => (qty[r.item_id] ?? 0) > 0).map((r) => ({
        item_id: r.item_id,
        name: ITEM_BY_ID.get(r.item_id) ? (language === "hi" ? ITEM_BY_ID.get(r.item_id)!.hi : ITEM_BY_ID.get(r.item_id)!.en) : (language === "hi" ? r.custom_name_hi || r.custom_name_en || "" : r.custom_name_en || r.custom_name_hi || ""),
        price: r.price, unit: r.unit, qty: qty[r.item_id],
      })),
    [rows, qty, language]
  );
  const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0);
  const quote = shop ? quoteDelivery(shop, subtotal) : { fee: 0, isFree: false, amountToFree: 0 };
  const fee = mode === "pickup" ? 0 : quote.fee;
  const total = subtotal + fee;

  async function rate(stars: number) {
    const sb = getSupabase();
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return;
    const { error } = await sb.from("ratings").upsert({ shop_id: id, user_id: session.user.id, stars });
    if (!error) setRating((r) => ({ ...r, mine: stars }));
  }

  async function placeOrder() {
    if (!shop || lines.length === 0) return;
    if (mode === "delivery" && address.trim().length < 5) { setMsg("Enter delivery address / डिलीवरी का पता लिखें"); return; }
    setBusy(true); setMsg(null);
    const sb = getSupabase();
    const { data: { session } } = await sb.auth.getSession();
    if (!session) { router.replace("/"); return; }
    const { error } = await sb.rpc("create_order_secure", {
      p_shop_id: shop.id,
      p_items: lines.map((line) => ({ item_id: line.item_id, qty: line.qty, name: line.name })),
      p_delivery_type: mode,
      p_address: mode === "delivery" ? address.trim() : null,
      p_payment: pay,
    });
    setBusy(false);
    if (error) {
      const message = (error.message || "").toLowerCase();
      setMsg(
        message.includes("out of stock") ? "Some item is out of stock. Refresh. / कोई सामान उपलब्ध नहीं, पेज रिफ्रेश करें" :
        message.includes("closed") ? "Shop is closed now. / दुकान अभी बंद है" :
        "Order failed. Try again. / ऑर्डर नहीं हुआ, फिर कोशिश करें"
      );
      return;
    }
    router.push("/customer/orders");
  }

  if (loading) return <SkeletonList />;
  if (!shop) return <p className="p-6">Shop not found / दुकान नहीं मिली</p>;

  return (
    <div className="pb-48">
      <header className="sticky top-0 z-20 flex items-center gap-3 bg-blue-700 px-3 py-3 text-white">
        <Link href="/customer" aria-label="Back / वापस" className="text-xl">←</Link>
        <b className="truncate">{shop.name}</b>
      </header>

      <div className="space-y-1 p-4 text-sm">
        <div className="flex items-center justify-between">
          <Stars value={rating.avg} count={rating.n} />
          <span>⏱ ~{shop.delivery_minutes} Min / मिनट</span>
        </div>
    <p className="font-semibold text-green-700">🚚 {deliveryBadge(shop, language)}</p>
        <p className="text-gray-600">📍 {shop.address}</p>
        <div className="flex gap-2 pt-2">
          <a href={telLink(shop.phone)} className="flex-1 rounded-xl bg-blue-700 py-2 text-center font-semibold text-white">📞 Call / कॉल</a>
          <a href={whatsappLink(shop.phone, `Namaste ${shop.name}, I want to order.`)} target="_blank" rel="noopener noreferrer" className="flex-1 rounded-xl bg-green-600 py-2 text-center font-semibold text-white">💬 WhatsApp</a>
        </div>
        <div className="pt-2">
          Rate this shop / रेटिंग दें:{" "}
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} onClick={() => rate(n)} aria-label={`${n} star`} className={`text-2xl ${n <= rating.mine ? "text-amber-500" : "text-gray-300"}`}>★</button>
          ))}
        </div>
      </div>

      <h2 className="px-4 font-bold">Items / सामान</h2>
      <ul className="divide-y">
        {rows.length === 0 && <li className="p-4 text-sm text-gray-500">No items in stock. / कोई सामान उपलब्ध नहीं।</li>}
        {rows.map((r) => {
          const it = ITEM_BY_ID.get(r.item_id);
          const q = qty[r.item_id] ?? 0;
          return (
            <li key={r.item_id} className="flex items-center gap-3 px-4 py-3">
              <span className="text-3xl">{it?.icon ?? "🛍️"}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{it ? (language === "hi" ? it.hi : it.en) : (language === "hi" ? r.custom_name_hi || r.custom_name_en : r.custom_name_en || r.custom_name_hi)}</div>
                <div className="text-green-700">₹{r.price} / {r.unit}</div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setQty({ ...qty, [r.item_id]: Math.max(0, q - 1) })} className="h-8 w-8 rounded-full bg-gray-200 text-lg">−</button>
                <span className="w-5 text-center">{q}</span>
                <button onClick={() => setQty({ ...qty, [r.item_id]: q + 1 })} className="h-8 w-8 rounded-full bg-blue-700 text-lg text-white">+</button>
              </div>
            </li>
          );
        })}
      </ul>

      {lines.length > 0 && (
        <div className="fixed bottom-0 left-1/2 z-30 w-full max-w-md -translate-x-1/2 space-y-2 border-t bg-white p-3 text-sm shadow-lg">
          <div className="flex gap-2">
            <button onClick={() => setMode("delivery")} className={`flex-1 rounded-lg border-2 py-1.5 ${mode === "delivery" ? "border-blue-700 bg-blue-50 font-bold" : "border-gray-200"}`}>🚚 Delivery / डिलीवरी</button>
            {shop.allows_pickup && (
              <button onClick={() => setMode("pickup")} className={`flex-1 rounded-lg border-2 py-1.5 ${mode === "pickup" ? "border-blue-700 bg-blue-50 font-bold" : "border-gray-200"}`}>🏃 Self Pickup / खुद लें</button>
            )}
          </div>
          {mode === "delivery" && (
            <>
              <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Delivery address / डिलीवरी का पता" className="w-full rounded-lg border px-3 py-2" />
              {!quote.isFree && quote.amountToFree > 0 && (
                <p className="text-xs text-amber-700">Add ₹{quote.amountToFree} more for FREE delivery / फ्री डिलीवरी के लिए ₹{quote.amountToFree} और जोड़ें</p>
              )}
            </>
          )}
          <div className="flex gap-2 text-xs">
            <label className="flex flex-1 items-center gap-1"><input type="radio" checked={pay === "COD"} onChange={() => setPay("COD")} /> Cash on Delivery / कैश</label>
            <label className="flex flex-1 items-center gap-1"><input type="radio" checked={pay === "UPI_ON_DELIVERY"} onChange={() => setPay("UPI_ON_DELIVERY")} /> UPI on Delivery / UPI</label>
          </div>
          <div className="flex items-center justify-between">
            <span>Items ₹{subtotal} + {fee === 0 ? "Delivery FREE / डिलीवरी फ्री" : `Delivery ₹${fee}`}</span>
            <b className="text-lg">₹{total}</b>
          </div>
          {msg && <p role="alert" className="text-xs text-red-600">{msg}</p>}
          <button onClick={placeOrder} disabled={busy} className="w-full rounded-xl bg-green-600 py-3 font-bold text-white disabled:bg-green-300">
            {busy ? "Placing… / भेज रहे हैं…" : "Place Order / ऑर्डर करें"}
          </button>
          <p className="text-center text-[11px] text-gray-500">Pay only when you receive. / सामान मिलने पर ही भुगतान करें।</p>
        </div>
      )}
    </div>
  );
}
