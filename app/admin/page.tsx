"use client";
import { useLanguage } from "@/components/LanguageProvider";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import { categoryLabel } from "@/lib/categories";
import { SkeletonList } from "@/components/ui";

interface ShopRow { id: string; name: string; owner_name: string; phone: string; categories: string[]; verified: boolean; pincode: string }
interface NewsRow { id: string; text_en: string; text_hi: string; active: boolean }
interface BannerRow { id: string; title_en: string; title_hi: string; active: boolean }
interface RefRow { code: string; uses: number }

const box = "w-full rounded-lg border px-3 py-2 text-sm";

export default function Admin() {
  const { language, bi } = useLanguage();
  const router = useRouter();
  const [ok, setOk] = useState<boolean | null>(null);
  const [tab, setTab] = useState<"verify" | "news" | "banners" | "refer">("verify");
  const [shops, setShops] = useState<ShopRow[]>([]);
  const [news, setNews] = useState<NewsRow[]>([]);
  const [banners, setBanners] = useState<BannerRow[]>([]);
  const [refs, setRefs] = useState<RefRow[]>([]);
  const [en, setEn] = useState("");
  const [hi, setHi] = useState("");

  const load = useCallback(async () => {
    const sb = getSupabase();
    const [s, n, b, r] = await Promise.all([
      sb.from("shops").select("id,name,owner_name,phone,categories,verified,pincode").order("verified").order("created_at", { ascending: false }),
      sb.from("news").select("*").order("created_at", { ascending: false }),
      sb.from("banners").select("*"),
      sb.from("referrals").select("code,uses").order("uses", { ascending: false }),
    ]);
    setShops((s.data ?? []) as ShopRow[]); setNews((n.data ?? []) as NewsRow[]);
    setBanners((b.data ?? []) as BannerRow[]); setRefs((r.data ?? []) as RefRow[]);
  }, []);

  useEffect(() => {
    (async () => {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) { router.replace("/"); return; }
      const { data: p } = await sb.from("profiles").select("role").eq("id", session.user.id).maybeSingle();
      if (p?.role !== "admin") { setOk(false); return; }
      setOk(true);
      load();
    })();
  }, [router, load]);

  async function addNews() {
    if (!en.trim() || !hi.trim()) return;
    await getSupabase().from("news").insert({ text_en: en.trim(), text_hi: hi.trim() });
    setEn(""); setHi(""); load();
  }
  async function addBanner() {
    if (!en.trim() || !hi.trim()) return;
    await getSupabase().from("banners").insert({ title_en: en.trim(), title_hi: hi.trim() });
    setEn(""); setHi(""); load();
  }

  if (ok === null) return <SkeletonList />;
  if (!ok) return <p className="p-6">{language === "hi" ? "सिर्फ़ एडमिन के लिए" : "Admin only"}</p>;

  const tabs = [["verify", bi("Verify / सत्यापन")], ["news", bi("News / समाचार")], ["banners", bi("Ads / विज्ञापन")], ["refer", bi("Refer / रेफ़र")]] as const;

  return (
    <div className="pb-10">
      <header className="bg-gray-900 px-4 py-3 font-bold text-white">{language === "hi" ? "एडमिन पैनल" : "Admin Panel"}</header>
      <div className="flex overflow-x-auto border-b text-sm">
        {tabs.map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`flex-none px-4 py-3 ${tab === k ? "border-b-2 border-blue-700 font-bold text-blue-700" : "text-gray-600"}`}>{l}</button>
        ))}
      </div>

      <div className="space-y-3 p-4">
        {tab === "verify" && shops.map((s) => (
          <div key={s.id} className="rounded-xl border p-3 text-sm">
            <b className="lm-classic-serif">{s.name}</b> · {s.owner_name} · {s.phone} · {s.pincode}
            <div className="lm-classic-serif text-xs text-gray-600">{s.categories.map((c) => categoryLabel(c)).join(", ")}</div>
            <button onClick={async () => { await getSupabase().from("shops").update({ verified: !s.verified }).eq("id", s.id); load(); }}
              className={`mt-2 rounded-lg px-3 py-1.5 font-semibold ${s.verified ? "border border-red-500 text-red-600" : "bg-green-600 text-white"}`}>
              {s.verified ? bi("Remove verification / हटाएं") : bi("Verify ✔ / सत्यापित करें")}
            </button>
          </div>
        ))}

        {tab === "news" && (
          <>
            <input className={box} placeholder="News in English" value={en} onChange={(e) => setEn(e.target.value)} />
            <input className={box} placeholder="हिंदी में समाचार" value={hi} onChange={(e) => setHi(e.target.value)} />
            <button onClick={addNews} className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white">{language === "hi" ? "प्रकाशित करें" : "Publish"}</button>
            {news.map((n) => (
              <div key={n.id} className="flex items-center justify-between rounded-xl border p-3 text-sm">
                <span>{n.text_en}<br />{n.text_hi}</span>
                <button onClick={async () => { await getSupabase().from("news").update({ active: !n.active }).eq("id", n.id); load(); }} className="text-xs underline">{n.active ? "Hide" : "Show"}</button>
              </div>
            ))}
          </>
        )}

        {tab === "banners" && (
          <>
            <input className={box} placeholder="Offer title in English" value={en} onChange={(e) => setEn(e.target.value)} />
            <input className={box} placeholder="ऑफर हिंदी में" value={hi} onChange={(e) => setHi(e.target.value)} />
            <button onClick={addBanner} className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white">{language === "hi" ? "बैनर जोड़ें" : "Add Banner"}</button>
            {banners.map((b) => (
              <div key={b.id} className="flex items-center justify-between rounded-xl border p-3 text-sm">
                <span>{b.title_en}<br />{b.title_hi}</span>
                <button onClick={async () => { await getSupabase().from("banners").update({ active: !b.active }).eq("id", b.id); load(); }} className="text-xs underline">{b.active ? "Hide" : "Show"}</button>
              </div>
            ))}
          </>
        )}

        {tab === "refer" && (
          <>
            <p className="text-sm text-gray-600">{language === "hi" ? "रेफ़र कोड और कितनी बार इस्तेमाल हुए।" : "Refer &amp; Earn codes and how many times used."}</p>
            {refs.length === 0 && <p className="text-sm text-gray-500">{language === "hi" ? "अभी कोई कोड नहीं।" : "No codes yet."}</p>}
            {refs.map((r) => <div key={r.code} className="flex justify-between rounded-xl border p-3 text-sm"><b>{r.code}</b><span>{r.uses} uses</span></div>)}
          </>
        )}
      </div>
    </div>
  );
}
