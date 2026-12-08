"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ShopForm from "@/components/ShopForm";
import { LanguageSwitcher, useLanguage } from "@/components/LanguageProvider";
import MoreMenu from "@/components/MoreMenu";
import { useHyperlocalGPS } from "@/hooks/useHyperlocalGPS";
import { getSupabase } from "@/lib/supabase";
import { ROLE_KEY } from "@/lib/nav";
import { ALL_CATEGORIES, isServiceCategory } from "@/lib/categories";

const CATEGORY_KEY = "lm_provider_category";
const VALID_CATEGORIES = new Set(ALL_CATEGORIES.map((category) => category.id));

export default function Register() {
  const router = useRouter();
  const { t } = useLanguage();
  const gps = useHyperlocalGPS();
  const [ready, setReady] = useState(false);
  const [uid, setUid] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState<string | undefined>();

  useEffect(() => {
    let active = true;
    void (async () => {
      let requestedCategory: string | null = null;
      let requestedRole: string | null = null;
      try {
        const params = new URLSearchParams(window.location.search);
        requestedCategory = params.get("category") || localStorage.getItem(CATEGORY_KEY);
        requestedRole = params.get("role") || localStorage.getItem(ROLE_KEY);
      } catch {
        requestedCategory = new URLSearchParams(window.location.search).get("category");
      }
      if (requestedCategory && VALID_CATEGORIES.has(requestedCategory)) {
        setCategory(requestedCategory);
        try { localStorage.setItem(CATEGORY_KEY, requestedCategory); } catch { /* optional */ }
      }

      try {
        const { data: { session } } = await getSupabase().auth.getSession();
        if (!active) return;
        if (!session) {
          const query = new URLSearchParams({ role: "shop_owner" });
          if (requestedCategory && VALID_CATEGORIES.has(requestedCategory)) query.set("category", requestedCategory);
          router.replace(`/login?${query.toString()}`);
          return;
        }

        const { data: profile } = await getSupabase().from("profiles").select("role").eq("id", session.user.id).maybeSingle();
        const sessionRole = profile?.role || session.user.user_metadata?.role || requestedRole;
        if (sessionRole !== "shop_owner") {
          router.replace("/customer");
          return;
        }
        setUid(session.user.id);
        setEmail(session.user.email ?? "");
        setReady(true);
      } catch {
        if (active) router.replace("/login?role=shop_owner");
      }
    })();
    return () => { active = false; };
  }, [router]);

  if (!ready) {
    return <main className="grid min-h-[100svh] place-items-center bg-sky-50 p-6 text-center text-sm font-bold text-blue-900">{t("Opening provider registration…", "प्रदाता पंजीकरण खोला जा रहा है…")}</main>;
  }

  return (
    <main className="min-h-[100svh] bg-gradient-to-b from-sky-50 via-white to-orange-50 px-4 py-4 text-slate-900 sm:px-6 sm:py-6">
      <div className="mx-auto max-w-3xl">
        <header className="flex items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-white/90 p-3 shadow-sm">
          <button type="button" onClick={() => router.push("/shop-services")} className="rounded-xl border border-blue-200 px-3 py-2 text-sm font-bold text-blue-800">{t("← Categories", "← श्रेणियाँ")}</button>
          <div className="flex items-center gap-2"><LanguageSwitcher /><MoreMenu /></div>
        </header>

        <section className="mt-4 rounded-3xl border border-sky-100 bg-white p-4 shadow-[0_16px_48px_rgba(30,64,175,0.1)] sm:mt-6 sm:p-7">
          <div className="mb-5 border-b border-slate-100 pb-4">
            <p className="text-[10px] font-black uppercase tracking-[.2em] text-orange-500">LOCAL MARKET · PROVIDER</p>
            <h1 className="mt-2 text-2xl font-black tracking-tight text-blue-950 sm:text-3xl">{t("Shop & Service Registration", "दुकान और सेवा पंजीकरण")}</h1>
            <p className="mt-1 text-sm text-slate-600">{t("Add your local shop, service, or skill.", "अपनी स्थानीय दुकान, सेवा या कौशल जोड़ें।")}</p>
          </div>
          <ShopForm
            userId={uid}
            email={email}
            initialCategory={category}
            gps={gps}
            submitLabel={t("Create Provider Listing", "प्रदाता सूची बनाएं")}
            onDone={(shop) => router.replace(shop.categories.some((id) => !isServiceCategory(id)) ? "/shop/items" : "/shop")}
          />
        </section>

        <button type="button" onClick={async () => { await getSupabase().auth.signOut(); router.replace("/"); }} className="mx-auto mt-5 block rounded-lg px-4 py-2 text-xs font-semibold text-slate-500 underline">
          {t("Use a different email", "दूसरा ईमेल इस्तेमाल करें")}
        </button>
      </div>
    </main>
  );
}
