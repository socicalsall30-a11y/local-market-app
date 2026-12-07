"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CustomerNav } from "@/components/Nav";
import { Badge, SkeletonList } from "@/components/ui";
import { getSupabase } from "@/lib/supabase";
import type { OrderRow } from "@/lib/types";

type Row = OrderRow & { shops: { name: string; phone: string } | null };

export default function CustomerOrders() {
  const router = useRouter();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function load() {
    const sb = getSupabase();
    const { data: { session } } = await sb.auth.getSession();
    if (!session) { router.replace("/"); return; }
    const { data } = await sb.from("orders").select("*, shops(name,phone)").eq("customer_id", session.user.id).order("created_at", { ascending: false });
    setRows((data ?? []) as unknown as Row[]);
  }
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  async function cancel(id: string) {
    setActionError(null);
    const { error } = await getSupabase().rpc("cancel_order", { p_order_id: id });
    if (error) { setActionError(error.message); return; }
    await load();
  }

  const current = rows?.filter((r) => r.status === "pending") ?? [];
  const accepted = rows?.filter((r) => r.status === "accepted" || r.status === "completed") ?? [];
  const cancelled = rows?.filter((r) => r.status === "cancelled") ?? [];

  const Card = ({ o }: { o: Row }) => (
    <div className="rounded-xl border bg-white p-3 text-sm shadow-sm">
      <div className="flex items-center justify-between">
        <b>{o.shops?.name ?? "Shop"}</b>
        {o.status === "accepted" && <Badge color="blue">Accepted / स्वीकृत</Badge>}
        {o.status === "completed" && <Badge color="green">Done / पूरा</Badge>}
        {o.status === "cancelled" && <Badge color="red">Cancelled / रद्द</Badge>}
        {o.status === "pending" && <Badge color="amber">Waiting / इंतज़ार</Badge>}
      </div>
      <ul className="mt-1 text-xs text-gray-600">
        {o.items.map((l) => <li key={l.item_id}>{l.name} × {l.qty}</li>)}
      </ul>
      <div className="mt-1">₹{o.total} · {o.payment_method === "COD" ? "Cash on Delivery / कैश" : "UPI on Delivery"} · {o.delivery_type === "pickup" ? "Pickup / खुद लेना" : "Delivery / डिलीवरी"}</div>
      {o.status === "pending" && (
        <button onClick={() => cancel(o.id)} className="mt-2 rounded-lg border border-red-500 px-3 py-1 text-red-600">Cancel / रद्द करें</button>
      )}
    </div>
  );

  return (
    <div className="pb-24">
      <header className="bg-blue-700 px-4 py-3 font-bold text-white">My Orders / मेरे ऑर्डर</header>
      {actionError && <p role="alert" className="mx-4 mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{actionError}</p>}
      {rows === null ? <SkeletonList /> : (
        <div className="space-y-4 p-4">
          <section><h2 className="mb-2 font-bold">Current Order / चालू ऑर्डर</h2>
            {current.length === 0 ? <p className="text-sm text-gray-500">None / कोई नहीं</p> : <div className="space-y-2">{current.map((o) => <Card key={o.id} o={o} />)}</div>}
          </section>
          <section><h2 className="mb-2 font-bold text-blue-700">Accepted / स्वीकृत</h2>
            {accepted.length === 0 ? <p className="text-sm text-gray-500">None / कोई नहीं</p> : <div className="space-y-2">{accepted.map((o) => <Card key={o.id} o={o} />)}</div>}
          </section>
          <section><h2 className="mb-2 font-bold text-red-600">Cancelled / रद्द</h2>
            {cancelled.length === 0 ? <p className="text-sm text-gray-500">None / कोई नहीं</p> : <div className="space-y-2">{cancelled.map((o) => <Card key={o.id} o={o} />)}</div>}
          </section>
        </div>
      )}
      <CustomerNav />
    </div>
  );
}
