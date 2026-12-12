"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CustomerNav, ShopNav } from "@/components/Nav";
import { LanguageSwitcher, useLanguage } from "@/components/LanguageProvider";
import CustomerForm from "@/components/CustomerForm";
import ShopOwnerProfileEditor from "@/components/ShopOwnerProfileEditor";
import ShopOrderHistory from "@/components/ShopOrderHistory";
import ShopOrderLinks from "@/components/ShopOrderLinks";
import { SkeletonList } from "@/components/ui";
import { getSupabase } from "@/lib/supabase";
import type { Profile, Shop } from "@/lib/types";

export default function ProfilePage() {
  const { language, bi, t } = useLanguage();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [shop, setShop] = useState<Shop | null>(null);
  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const sb = getSupabase();
      const { data: { session }, error: sessionError } = await sb.auth.getSession();
      if (!active) return;
      if (sessionError) { setError(sessionError.message); setLoading(false); return; }
      if (!session) { router.replace("/login"); return; }
      setUserId(session.user.id);
      setEmail(session.user.email ?? "");

      const { data: profileData, error: profileError } = await sb.from("profiles").select("*").eq("id", session.user.id).maybeSingle();
      if (!active) return;
      if (profileError) { setError(profileError.message); setLoading(false); return; }
      if (profileData?.role === "admin") { router.replace("/admin"); return; }

      // Query the owner's row even when the profile row is missing or has an older role.
      const { data: shopData, error: shopError } = await sb.from("shops").select("*").eq("owner_id", session.user.id).maybeSingle();
      if (!active) return;
      if (shopError) { setError(shopError.message); setLoading(false); return; }
      if (shopData) {
        setShop(shopData as Shop);
        setProfile((profileData as Profile | null) ?? null);
        setLoading(false);
        return;
      }

      if (profileData?.role === "shop_owner" || session.user.user_metadata?.role === "shop_owner") {
        router.replace("/register");
        return;
      }
      setProfile((profileData as Profile | null) ?? null);
      setLoading(false);
    })().catch((loadError: unknown) => {
      if (!active) return;
      setError(loadError instanceof Error ? loadError.message : String(loadError));
      setLoading(false);
    });
    return () => { active = false; };
  }, [router]);

  async function logout() {
    const { error: signOutError } = await getSupabase().auth.signOut();
    if (signOutError) { setError(signOutError.message); return; }
    router.replace("/");
  }

  if (loading) return <SkeletonList />;
  if (error) {
    return <main className="mx-auto max-w-xl p-4"><p role="alert" className="break-words rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{t("Could not load profile", "प्रोफ़ाइल लोड नहीं हुई")}: {error}</p><button type="button" onClick={() => router.refresh()} className="mt-3 rounded-lg border px-4 py-2">{t("Retry", "फिर कोशिश करें")}</button></main>;
  }

  if (shop) {
    return (
      <div className="min-h-screen pb-28">
        <header className="bg-blue-800 px-4 py-4 text-white shadow-sm">
          <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-3">
            <div><p className="text-xs font-semibold uppercase tracking-wide text-blue-100">{t("Shop Owner", "दुकान मालिक")}</p><h1 className="mt-1 text-xl font-extrabold">{t("Profile & Delivery Settings", "प्रोफ़ाइल और डिलीवरी सेटिंग")}</h1></div>
            <div className="flex items-center gap-2"><ShopOrderLinks shopId={shop.id} /><LanguageSwitcher className="border-white/40" /></div>
          </div>
          <div className="mx-auto mt-3 flex max-w-2xl flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
            <a href="/shop" className="underline underline-offset-2">{t("Dashboard", "डैशबोर्ड")}</a>
            <a href="/customer" className="underline underline-offset-2">{t("Browse marketplace", "मार्केटप्लेस देखें")}</a>
            <a href="/shop/items" className="underline underline-offset-2">{t("My Product Listing", "मेरी सामान सूची")}</a>
          </div>
        </header>
        <main className="mx-auto max-w-2xl space-y-4 p-4">
          <ShopOwnerProfileEditor shop={shop} sessionEmail={email} onShopSaved={(updatedShop) => setShop(updatedShop)} />
          <ShopOrderHistory shopId={shop.id} />
          <button type="button" onClick={() => void logout()} className="min-h-12 w-full rounded-xl border-2 border-red-500 bg-white py-3 font-semibold text-red-700">{t("Log out", "लॉग आउट")}</button>
        </main>
        <ShopNav />
      </div>
    );
  }

  return (
    <div className="pb-24">
      <header className="flex items-center justify-between bg-blue-700 px-4 py-3 font-bold text-white"><h1>{t("Customer Profile", "ग्राहक प्रोफ़ाइल")}</h1><LanguageSwitcher className="border-white/40" /></header>
      <main className="space-y-4 p-4">
        <CustomerForm role="customer" initial={profile ?? undefined} email={email} userId={userId} submitLabel={bi("Save profile / प्रोफ़ाइल सेव करें")} onDone={() => setSaved(true)} />
        {saved && <p role="status" className="text-sm text-green-700">{language === "hi" ? "सेव हो गया" : "Saved ✔"}</p>}
        <button type="button" onClick={() => void logout()} className="w-full rounded-xl border-2 border-red-500 py-3 font-semibold text-red-600">{t("Log out", "लॉग आउट")}</button>
      </main>
      <CustomerNav />
    </div>
  );
}
