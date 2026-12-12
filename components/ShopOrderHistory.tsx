"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLanguage } from "@/components/LanguageProvider";
import { Badge, SkeletonList } from "@/components/ui";
import { getSupabase } from "@/lib/supabase";
import { telLink, whatsappLink } from "@/lib/delivery";
import type { OrderRow } from "@/lib/types";

type OrderWithSnapshots = OrderRow & {
  customer_phone_snapshot?: string | null;
  customer_distance_km?: number | string | null;
  delivery_eta_minutes?: number | null;
};
type OrderTab = "new" | "accepted" | "cancelled";
const TABS: OrderTab[] = ["new", "accepted", "cancelled"];

export default function ShopOrderHistory({ shopId }: { shopId: string }) {
  const { language, bi, t } = useLanguage();
  const searchParams = useSearchParams();
  const [rows, setRows] = useState<OrderWithSnapshots[] | null>(null);
  const [tab, setTab] = useState<OrderTab>("new");
  const [etaByOrder, setEtaByOrder] = useState<Record<string, number>>({});
  const [busyOrder, setBusyOrder] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const requested = searchParams.get("tab");
    if (requested === "new" || requested === "accepted" || requested === "cancelled") setTab(requested);
  }, [searchParams]);

  const reload = useCallback(async () => {
    const { data, error: loadError } = await getSupabase().from("orders")
      .select("*").eq("shop_id", shopId).order("created_at", { ascending: false });
    if (loadError) {
      setError(loadError.message);
      setRows([]);
      return;
    }
    setError("");
    setRows((data ?? []) as OrderWithSnapshots[]);
  }, [shopId]);

  useEffect(() => {
    void reload();
    window.addEventListener("lm:shop-orders-changed", reload);
    return () => window.removeEventListener("lm:shop-orders-changed", reload);
  }, [reload]);

  const visibleRows = useMemo(() => (rows ?? []).filter((order) => {
    if (tab === "new") return order.status === "pending";
    if (tab === "accepted") return order.status === "accepted" || order.status === "completed";
    return order.status === "cancelled";
  }), [rows, tab]);

  async function changeStatus(order: OrderWithSnapshots, nextStatus: "accepted" | "cancelled" | "completed") {
    setBusyOrder(order.id);
    setError("");
    try {
      const sb = getSupabase();
      const result = nextStatus === "accepted"
        ? await sb.rpc("shop_accept_order_with_eta", { p_order_id: order.id, p_eta_minutes: etaByOrder[order.id] ?? 30 })
        : await sb.rpc("shop_set_order_status", { p_order_id: order.id, p_status: nextStatus });
      if (result.error) setError(result.error.message);
      else {
        window.dispatchEvent(new CustomEvent("lm:shop-orders-changed"));
        await reload();
      }
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : String(actionError));
    } finally {
      setBusyOrder(null);
    }
  }

  if (rows === null) return <SkeletonList />;

  const tabLabel = (value: OrderTab) => value === "new"
    ? t("New Orders", "नए ऑर्डर")
    : value === "accepted"
      ? t("Accepted / Delivered", "स्वीकृत / डिलीवर")
      : t("Cancelled Orders", "रद्द ऑर्डर");

  return (
    <section aria-label={t("Order history", "ऑर्डर इतिहास")} className="space-y-4">
      <div role="tablist" aria-label={t("Order status tabs", "ऑर्डर स्थिति टैब")} className="grid grid-cols-3 gap-2 rounded-2xl bg-blue-50 p-2">
        {TABS.map((value) => {
          const count = (rows ?? []).filter((order) => value === "new"
            ? order.status === "pending"
            : value === "accepted"
              ? order.status === "accepted" || order.status === "completed"
              : order.status === "cancelled").length;
          return (
            <button key={value} type="button" role="tab" aria-selected={tab === value} onClick={() => setTab(value)}
              className={`min-h-12 rounded-xl px-2 py-2 text-xs font-bold leading-tight sm:text-sm ${tab === value ? "bg-blue-700 text-white shadow" : "bg-white text-blue-900"}`}>
              {tabLabel(value)} <span className="ml-1 opacity-80">{count}</span>
            </button>
          );
        })}
      </div>

      {error && <p role="alert" className="break-words rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{t("Could not update/load orders", "ऑर्डर लोड/अपडेट नहीं हुए")}: {error}</p>}
      {visibleRows.length === 0 && <p className="rounded-xl bg-white p-4 text-sm text-gray-600">{tab === "new" ? t("No new orders.", "अभी कोई नया ऑर्डर नहीं।") : t("No orders in this tab yet.", "इस टैब में अभी कोई ऑर्डर नहीं है।")}</p>}

      <div className="space-y-3">
        {visibleRows.map((order) => {
          const phone = order.customer_phone_snapshot?.trim() || "";
          const distance = order.customer_distance_km == null ? null : Number(order.customer_distance_km);
          return (
            <article key={order.id} className="rounded-2xl border border-blue-100 bg-white p-4 text-sm shadow-sm">
              <header className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-gray-900">{t("Customer order", "ग्राहक ऑर्डर")} · {order.id.slice(0, 8)}</h3>
                  <p className="text-xs text-gray-500">{new Date(order.created_at).toLocaleString(language === "hi" ? "hi-IN" : "en-IN")}</p>
                </div>
                {order.status === "pending" && <Badge color="amber">{t("New", "नया")}</Badge>}
                {order.status === "accepted" && <Badge color="blue">{t("Accepted", "स्वीकृत")}</Badge>}
                {order.status === "completed" && <Badge color="green">{t("Delivered", "डिलीवर")}</Badge>}
                {order.status === "cancelled" && <Badge color="red">{t("Cancelled", "रद्द")}</Badge>}
              </header>

              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                <span>{t("Customer distance", "ग्राहक की दूरी")}: {distance !== null && Number.isFinite(distance) ? `${distance.toFixed(2)} km · ${t("straight-line", "सीधी दूरी")}` : t("Unavailable", "उपलब्ध नहीं")}</span>
                <span>{order.delivery_type === "pickup" ? bi("Customer pickup / ग्राहक खुद लेंगे") : `${t("Delivery", "डिलीवरी")}: ${order.delivery_address ?? t("Address unavailable", "पता उपलब्ध नहीं")}`}</span>
                {order.delivery_eta_minutes && <span>{t("ETA", "अनुमानित समय")}: {order.delivery_eta_minutes} {t("min", "मिनट")}</span>}
              </div>

              <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3">
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">{t("Locked checkout details", "लॉक चेकआउट विवरण")}</p>
                <ul className="space-y-1 text-sm text-gray-800">
                  {(Array.isArray(order.items) ? order.items : []).map((item) => (
                    <li key={item.item_id} className="flex justify-between gap-3">
                      <span className="min-w-0">{bi(item.name)} × {item.qty} {item.unit ? <span className="text-gray-500">{item.unit}</span> : null}</span>
                      <span className="shrink-0">₹{(Number(item.price) * Number(item.qty)).toFixed(2)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-2 space-y-1 border-t pt-2 text-xs text-gray-700">
                  <div className="flex justify-between"><span>{t("Items subtotal", "सामान उप-योग")}</span><span>₹{Number(order.subtotal).toFixed(2)}</span></div>
                  <div className="flex justify-between"><span>{t("Locked delivery charge", "लॉक डिलीवरी शुल्क")}</span><span>{Number(order.delivery_fee) === 0 ? t("Free", "मुफ़्त") : `₹${Number(order.delivery_fee).toFixed(2)}`}</span></div>
                  <div className="flex justify-between border-t pt-1 text-sm font-extrabold text-gray-900"><span>{t("Locked total", "लॉक कुल राशि")}</span><span>₹{Number(order.total).toFixed(2)}</span></div>
                  <div>{t("Payment", "भुगतान")}: {order.payment_method === "COD" ? t("Cash on Delivery", "कैश ऑन डिलीवरी") : t("UPI on Delivery", "डिलीवरी पर UPI")}</div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {phone ? <>
                  <a href={telLink(phone)} className="min-h-10 rounded-lg bg-blue-700 px-3 py-2 font-semibold text-white">📞 {t("Call", "कॉल")}</a>
                  <a href={whatsappLink(phone, `Hello, regarding order ${order.id.slice(0, 8)} from Local Market.`)} target="_blank" rel="noopener noreferrer" className="min-h-10 rounded-lg bg-green-600 px-3 py-2 font-semibold text-white">💬 WhatsApp</a>
                </> : <span className="text-xs text-gray-500">{t("Customer phone unavailable on this order.", "इस ऑर्डर पर ग्राहक का फ़ोन उपलब्ध नहीं है।")}</span>}
              </div>

              {order.status === "pending" && (
                <div className="mt-3 flex flex-wrap items-end gap-2 border-t pt-3">
                  <label className="flex flex-col gap-1 text-xs font-semibold text-gray-700">
                    {t("Delivery ETA", "डिलीवरी का समय")}
                    <select value={etaByOrder[order.id] ?? 30} onChange={(event) => setEtaByOrder((current) => ({ ...current, [order.id]: Number(event.target.value) }))} className="min-h-10 rounded-lg border border-gray-300 bg-white px-2 text-sm">
                      {[15, 30, 45, 60, 90, 120, 180, 240].map((minutes) => <option key={minutes} value={minutes}>{minutes} {t("min", "मिनट")}</option>)}
                    </select>
                  </label>
                  <button type="button" disabled={busyOrder === order.id} onClick={() => void changeStatus(order, "accepted")} className="min-h-10 rounded-lg bg-blue-700 px-3 py-2 font-bold text-white disabled:opacity-50">{busyOrder === order.id ? t("Saving…", "सेव हो रहा है…") : t("Accept", "स्वीकार करें")}</button>
                  <button type="button" disabled={busyOrder === order.id} onClick={() => void changeStatus(order, "cancelled")} className="min-h-10 rounded-lg border border-red-300 bg-white px-3 py-2 font-bold text-red-700 disabled:opacity-50">{t("Reject", "मना करें")}</button>
                </div>
              )}
              {order.status === "accepted" && (
                <div className="mt-3 border-t pt-3">
                  <button type="button" disabled={busyOrder === order.id} onClick={() => void changeStatus(order, "completed")} className="min-h-10 rounded-lg bg-green-700 px-3 py-2 font-bold text-white disabled:opacity-50">{busyOrder === order.id ? t("Saving…", "सेव हो रहा है…") : t("Mark Delivered", "डिलीवर हुआ मार्क करें")}</button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
