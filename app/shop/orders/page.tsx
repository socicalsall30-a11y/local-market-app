"use client";
import { useLanguage } from "@/components/LanguageProvider";
import { useEffect, useState } from "react";
import { ShopNav } from "@/components/Nav";
import { Badge, SkeletonList } from "@/components/ui";
import { useShop } from "@/lib/useShop";
import { getSupabase } from "@/lib/supabase";
import { telLink, whatsappLink } from "@/lib/delivery";
import type { OrderRow } from "@/lib/types";

type Row = OrderRow & { profiles: { name: string; phone: string | null } | null };

export default function ShopOrders() {
  const { language, bi } = useLanguage();
  const { shop, loading } = useShop();
  const [rows, setRows] = useState<Row[] | null>(null);

  async function load() {
    if (!shop) return;
    const sb = getSupabase();
    const { data: o } = await sb.from("orders").select("*").eq("shop_id", shop.id).order("created_at", { ascending: false });
    const list = (o ?? []) as OrderRow[];
    const ids = Array.from(new Set(list.map((x) => x.customer_id)));
    const { data: profs } = ids.length ? await sb.from("profiles").select("id,name,phone").in("id", ids) : { data: [] };
    const map = new Map(((profs ?? []) as { id: string; name: string; phone: string | null }[]).map((p) => [p.id, p]));
    setRows(list.map((x) => ({ ...x, profiles: map.get(x.customer_id) ?? null })));
  }
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [shop]);

  async function setStatus(id: string, status: "accepted" | "cancelled" | "completed") {
    await getSupabase().rpc("shop_set_order_status", { p_order_id: id, p_status: status });
    load();
  }

  if (loading) return <SkeletonList />;

  return (
    <div className="pb-24">
      <header className="bg-blue-700 px-4 py-3 font-bold text-white">{language === "hi" ? "ऑर्डर" : "Orders"}</header>
      {rows === null ? <SkeletonList /> : (
        <div className="space-y-3 p-4">
          {rows.length === 0 && <p className="text-sm text-gray-500">{language === "hi" ? "अभी कोई ऑर्डर नहीं।" : "No orders yet."}</p>}
          {rows.map((o) => (
            <div key={o.id} className="rounded-xl border bg-white p-3 text-sm shadow-sm">
              <div className="flex items-center justify-between">
                <b>{o.profiles?.name ?? "Customer"}</b>
                {o.status === "pending" && <Badge color="amber">{language === "hi" ? "नया" : "New"}</Badge>}
                {o.status === "accepted" && <Badge color="blue">{language === "hi" ? "स्वीकृत" : "Accepted"}</Badge>}
                {o.status === "completed" && <Badge color="green">{language === "hi" ? "पूरा" : "Done"}</Badge>}
                {o.status === "cancelled" && <Badge color="red">{language === "hi" ? "रद्द" : "Cancelled"}</Badge>}
              </div>
              <ul className="mt-1 text-xs text-gray-700">{o.items.map((l) => <li key={l.item_id} className="lm-classic-serif">{bi(l.name)} × {l.qty} = ₹{l.price * l.qty}</li>)}</ul>
              <div className="mt-1">
                Total ₹{o.total} ({o.delivery_fee === 0 ? bi("delivery free / डिलीवरी फ्री") : `delivery ₹${o.delivery_fee}`}) · {o.payment_method === "COD" ? bi("Cash on Delivery / कैश") : "UPI on Delivery"}
              </div>
              <div className="text-xs text-gray-600">{o.delivery_type === "pickup" ? bi("🏃 Customer will pick up / ग्राहक खुद लेगा") : `📍 ${o.delivery_address ?? ""}`}</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {o.profiles?.phone && (
                  <>
                    <a href={telLink(o.profiles.phone)} className="rounded-lg bg-blue-700 px-3 py-1.5 text-white">📞 Call</a>
                    <a href={whatsappLink(o.profiles.phone)} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-green-600 px-3 py-1.5 text-white">💬 WhatsApp</a>
                  </>
                )}
                {o.status === "pending" && (
                  <>
                    <button onClick={() => setStatus(o.id, "accepted")} className="rounded-lg bg-blue-700 px-3 py-1.5 text-white">{language === "hi" ? "स्वीकार" : "Accept"}</button>
                    <button onClick={() => setStatus(o.id, "cancelled")} className="rounded-lg border border-red-500 px-3 py-1.5 text-red-600">{language === "hi" ? "रद्द" : "Reject"}</button>
                  </>
                )}
                {o.status === "accepted" && <button onClick={() => setStatus(o.id, "completed")} className="rounded-lg bg-green-600 px-3 py-1.5 text-white">{language === "hi" ? "पूरा हुआ" : "Delivered"}</button>}
              </div>
            </div>
          ))}
        </div>
      )}
      <ShopNav />
    </div>
  );
}
