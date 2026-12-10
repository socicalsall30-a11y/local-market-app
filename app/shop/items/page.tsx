"use client";
import { useLanguage } from "@/components/LanguageProvider";
import { useEffect, useMemo, useState } from "react";
import { ShopNav } from "@/components/Nav";
import { SkeletonList } from "@/components/ui";
import { useShop } from "@/lib/useShop";
import { getSupabase } from "@/lib/supabase";
import { CATEGORY_ITEMS, UNITS, Unit } from "@/lib/items";
import type { ShopItemRow } from "@/lib/types";

interface Row {
  item_id: string;
  hi: string;
  en: string;
  icon: string;
  custom: boolean;
  checked: boolean;
  price: string;
  unit: Unit;
  in_stock: boolean;
}

export default function ShopItems() {
  const { language, bi } = useLanguage();
  const { shop, loading } = useShop();
  const [rows, setRows] = useState<Row[]>([]);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [newHi, setNewHi] = useState("");
  const [newEn, setNewEn] = useState("");
  const [showAdd, setShowAdd] = useState(false);

  useEffect(() => {
    if (!shop) return;
    (async () => {
      const { data } = await getSupabase().from("shop_items").select("*").eq("shop_id", shop.id);
      const saved = new Map(((data ?? []) as ShopItemRow[]).map((r) => [r.item_id, r]));
      const seen = new Set<string>();
      const master: Row[] = shop.categories
        .flatMap((c) => CATEGORY_ITEMS[c] ?? [])
        .filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true)))
        .map((i) => {
          const s = saved.get(i.id);
          return { item_id: i.id, hi: i.hi, en: i.en, icon: i.icon, custom: false, checked: !!s,
            price: s ? String(s.price) : "", unit: (s?.unit as Unit) ?? i.unit, in_stock: s?.in_stock ?? true };
        });
      const custom: Row[] = ((data ?? []) as ShopItemRow[])
        .filter((r) => r.item_id.startsWith("custom_"))
        .map((r) => ({ item_id: r.item_id, hi: r.custom_name_hi ?? "", en: r.custom_name_en ?? "", icon: "🛍️", custom: true,
          checked: true, price: String(r.price), unit: r.unit as Unit, in_stock: r.in_stock }));
      setRows([...custom, ...master]);
    })();
  }, [shop]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? rows.filter((r) => `${r.hi} ${r.en}`.toLowerCase().includes(s)) : rows;
  }, [rows, q]);

  const patch = (id: string, p: Partial<Row>) => setRows((rs) => rs.map((r) => (r.item_id === id ? { ...r, ...p } : r)));

  function addCustom() {
    if (!newHi.trim() && !newEn.trim()) return;
    const id = `custom_${crypto.randomUUID()}`;
    setRows((rs) => [{ item_id: id, hi: newHi.trim(), en: newEn.trim(), icon: "🛍️", custom: true, checked: true, price: "", unit: "Piece", in_stock: true }, ...rs]);
    setNewHi(""); setNewEn(""); setShowAdd(false);
  }

  async function save() {
    if (!shop) return;
    const ticked = rows.filter((r) => r.checked);
    if (ticked.some((r) => r.price === "" || Number(r.price) < 0)) { setMsg(bi("Enter price for all ticked items / टिक किए सभी सामान का रेट लिखें")); return; }
    setBusy(true); setMsg(null);
    const sb = getSupabase();
    const upserts = ticked.map((r) => ({
      shop_id: shop.id, item_id: r.item_id,
      custom_name_en: r.custom ? r.en || null : null, custom_name_hi: r.custom ? r.hi || null : null,
      price: Number(r.price), unit: r.unit, in_stock: r.in_stock, updated_at: new Date().toISOString(),
    }));
    const { error } = upserts.length ? await sb.from("shop_items").upsert(upserts) : { error: null };
    const untickedIds = rows.filter((r) => !r.checked).map((r) => r.item_id);
    if (!error && untickedIds.length) await sb.from("shop_items").delete().eq("shop_id", shop.id).in("item_id", untickedIds);
    setBusy(false);
    setMsg(error ? bi("Save failed. Try again. / सेव नहीं हुआ, फिर कोशिश करें") : (language === "hi" ? `${ticked.length} सामान सेव हुए` : `Saved ${ticked.length} items ✔`));
  }

  if (loading) return <SkeletonList />;

  return (
    <div className="pb-40">
      <header className="sticky top-0 z-20 bg-blue-700 px-4 py-3 text-white">
        <b>{language === "hi" ? "सामान और रेट जोड़ें" : "Add / Update Items"}</b>
        <input id="item-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={bi("Search Items (सामान खोजें)")} className="mt-2 w-full rounded-lg px-3 py-2 text-gray-900" />
        <p className="mt-1 text-[11px] text-blue-100">{language === "hi" ? "सामान चुनें, रेट बदलें और स्टॉक तुरंत अपडेट करें।" : "Select items, edit rates, and update stock in one tap."}</p>
      </header>

      {rows.length === 0 && !showAdd && (
        <p className="p-4 text-sm text-gray-600">{language === "hi" ? "नीचे अपना सामान जोड़ें।" : "Add your own items below."}</p>
      )}

      {showAdd && (
        <div className="m-4 space-y-2 rounded-xl border p-3">
          <input value={newHi} onChange={(e) => setNewHi(e.target.value)} placeholder={bi("Hindi name (हिंदी नाम)")} className="w-full rounded-lg border px-3 py-2" />
          <input value={newEn} onChange={(e) => setNewEn(e.target.value)} placeholder={language === "hi" ? "अंग्रेज़ी नाम" : "English name"} className="w-full rounded-lg border px-3 py-2" />
          <button onClick={addCustom} className="w-full rounded-lg bg-blue-700 py-2 font-semibold text-white">{language === "hi" ? "जोड़ें" : "Add"}</button>
        </div>
      )}

      <ul id="item-catalog" className="divide-y scroll-mt-32">
        {shown.map((r) => (
          <li key={r.item_id} className="flex items-center gap-2 px-3 py-3">
            <input type="checkbox" className="h-6 w-6 flex-none" checked={r.checked} onChange={(e) => patch(r.item_id, { checked: e.target.checked })} aria-label={`Select ${r.en}`} />
            <span className="flex h-12 w-12 flex-none items-center justify-center rounded-lg bg-gray-100 text-2xl">{r.icon}</span>
            <div className="min-w-0 flex-1">
              <div className="lm-classic-serif truncate text-sm font-bold">{language === "hi" ? r.hi || r.en : r.en || r.hi}</div>
              <div className="mt-1 flex items-center gap-1">
                <span>₹</span>
                <input value={r.price} inputMode="decimal" onChange={(e) => patch(r.item_id, { price: e.target.value.replace(/[^\d.]/g, ""), checked: true })} className="w-16 rounded-lg border px-2 py-1 text-sm" aria-label="Rate" />
                <select value={r.unit} onChange={(e) => patch(r.item_id, { unit: e.target.value as Unit })} className="rounded-lg border px-1 py-1 text-xs">
                  {UNITS.map((u) => <option key={u.value} value={u.value}>{language === "hi" ? u.hi : u.value}</option>)}
                </select>
              </div>
            </div>
            <div className="flex flex-none flex-col items-center gap-1">
              <button
                onClick={() => patch(r.item_id, { in_stock: !r.in_stock })}
                role="switch" aria-checked={r.in_stock}
                className={`relative h-7 w-12 rounded-full transition ${r.in_stock ? "bg-green-500" : "bg-gray-300"}`}
                aria-label={r.in_stock ? bi("In Stock / उपलब्ध") : bi("Out of Stock / उपलब्ध नहीं")}
              >
                <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white transition-all ${r.in_stock ? "left-[22px]" : "left-0.5"}`} />
              </button>
              <span className={`text-[9px] font-bold ${r.in_stock ? "text-green-700" : "text-slate-500"}`}>{r.in_stock ? bi("In Stock / उपलब्ध") : bi("Out of Stock / उपलब्ध नहीं")}</span>
            </div>
          </li>
        ))}
      </ul>

      <div className="lm-shop-savebar fixed left-1/2 z-30 w-full max-w-md -translate-x-1/2 border-t bg-white p-3">
        {msg && <p role="status" className="mb-2 text-center text-sm font-medium text-blue-800">{msg}</p>}
        <div className="flex gap-2">
          <button onClick={save} disabled={busy} className="flex-1 rounded-xl bg-blue-700 py-3 font-semibold text-white disabled:bg-blue-300">
            {busy ? bi("Saving… / सेव हो रहा है…") : bi("Save / सुरक्षित करें")}
          </button>
          <button onClick={() => setShowAdd(!showAdd)} className="flex-1 rounded-xl border-2 border-blue-700 py-3 font-semibold text-blue-700">{language === "hi" ? "नया सामान" : "+ Add Custom Item"}</button>
        </div>
      </div>
      <ShopNav />
    </div>
  );
}
