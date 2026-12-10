"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LanguageSwitcher, useLanguage } from "@/components/LanguageProvider";
import { ROLE_KEY } from "@/lib/nav";
import { getSupabase } from "@/lib/supabase";

type ProviderCategory = {
  id: string;
  en: string;
  hi: string;
  icon: string;
  emoji: string;
};

const categories: ProviderCategory[] = [
  { id: "shop", en: "Shop / General Store", hi: "दुकान / जनरल स्टोर", icon: "/services/general-store.svg", emoji: "🏪" },
  { id: "teacher", en: "Tutor / Teacher", hi: "ट्यूटर / शिक्षक", icon: "/services/home-tuition.svg", emoji: "👩‍🏫" },
  { id: "maid", en: "Maid / Housekeeping", hi: "सफाई कर्मचारी / मेड", icon: "/services/cleaner-maid.svg", emoji: "🧹" },
  { id: "carpenter", en: "Carpenter", hi: "बढ़ई", icon: "/services/carpenter.svg", emoji: "🪚" },
  { id: "plumber", en: "Plumber", hi: "प्लंबर", icon: "/services/plumber.svg", emoji: "🔧" },
  { id: "delivery_boy", en: "Delivery Boy", hi: "डिलीवरी बॉय", icon: "/services/delivery-boy.svg", emoji: "🛵" },
  { id: "chicken", en: "Chicken Shop", hi: "चिकन शॉप", icon: "/services/chicken.svg", emoji: "🍗" },
  { id: "mutton", en: "Mutton Shop", hi: "मटन शॉप", icon: "/services/mutton.svg", emoji: "🥩" },
  { id: "fish", en: "Fish Shop", hi: "फिश शॉप", icon: "/services/fresh-machli.svg", emoji: "🐟" },
  { id: "sabzi", en: "Sabzi Mandi", hi: "सब्ज़ी मंडी", icon: "/services/sabji-wala.svg", emoji: "🥬" },
  { id: "general_store", en: "Kirana / General Store", hi: "किराना / जनरल स्टोर", icon: "/services/general-store.svg", emoji: "🛒" },
  { id: "tea_cafe", en: "Tea Cafe", hi: "चाय कैफ़े", icon: "/services/cafe-tea.svg", emoji: "☕" },
  { id: "bike_mistri", en: "Bike Mechanic", hi: "बाइक मिस्त्री", icon: "/services/bike-car-mechanic.svg", emoji: "🏍️" },
  { id: "car_mistri", en: "Car Mechanic", hi: "कार मिस्त्री", icon: "/services/bike-car-mechanic.svg", emoji: "🚗" },
  { id: "fast_food", en: "Fast Food", hi: "फास्ट फ़ूड", icon: "/services/fast-food.svg", emoji: "🍔", },
  { id: "pani_puri", en: "Pani Puri", hi: "पानी पुरी", icon: "/services/pani-puri.svg", emoji: "🥣" },
  { id: "laundryman", en: "Laundry / Dry Clean", hi: "लॉन्ड्री / ड्राई क्लीन", icon: "/services/laundryman.svg", emoji: "🧺" },
  { id: "fruit_shop", en: "Fruit Shop", hi: "फल की दुकान", icon: "/services/fruit-shop.svg", emoji: "🍎" },
  { id: "bike_ride", en: "Bike Ride", hi: "बाइक राइड", icon: "/services/bike-car-ride.svg", emoji: "🛵" },
  { id: "car_ride", en: "Car Ride", hi: "कार राइड", icon: "/services/bike-car-ride.svg", emoji: "🚕" },
];

export default function ShopServicesPage() {
  const router = useRouter();
  const { language, t } = useLanguage();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showSelectionHint, setShowSelectionHint] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);

  async function continueRegistration() {
    if (!selectedCategory) {
      setShowSelectionHint(true);
      document.getElementById("provider-categories")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setIsNavigating(true);
    try {
      localStorage.setItem(ROLE_KEY, "shop_owner");
      localStorage.setItem("lm_provider_category", selectedCategory);
    } catch {
      // Continue to registration even if browser storage is unavailable.
    }

    let hasSession = false;
    try {
      const { data: { session } } = await getSupabase().auth.getSession();
      hasSession = Boolean(session);
    } catch {
      // If session state cannot be read, continue through login.
    }

    const category = encodeURIComponent(selectedCategory);
    router.push(hasSession ? `/register?category=${category}` : `/login?role=shop_owner&category=${category}`);
  }

  function selectCategory(id: string) {
    setSelectedCategory(id);
    setShowSelectionHint(false);
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-sky-50 via-white to-orange-50 pb-32 text-slate-900">
      <header className="relative overflow-hidden bg-gradient-to-r from-blue-800 via-blue-700 to-blue-600 px-4 pb-6 pt-4 text-white shadow-md">
        <div className="pointer-events-none absolute -right-8 -top-12 h-36 w-36 rounded-full border-[18px] border-orange-400/70" />
        <div className="pointer-events-none absolute -bottom-8 left-1/3 h-20 w-20 rounded-full bg-orange-400/20" />
        <div className="relative mx-auto flex max-w-3xl items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label={t("Go back", "पीछे जाएँ")}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/40 bg-white/15 text-2xl leading-none transition hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <span aria-hidden="true">‹</span>
          </button>
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-orange-200">{t("Local Market · Shop · Service", "लोकल मार्केट · दुकान · सेवाएं")}</div>
            <h1 className="lm-display-heading mt-0.5 text-xl font-extrabold tracking-tight sm:text-2xl">{t("Shop & Services", "दुकान और सेवाएँ")}</h1>
          </div>
          <LanguageSwitcher className="relative z-10 border-white/40 bg-white text-slate-800" />
        </div>
        <div className="relative mx-auto mt-4 flex max-w-3xl items-center justify-between gap-3 rounded-2xl border border-white/20 bg-white/10 px-4 py-3">
          <div>
            <p className="text-sm font-bold">{t("Choose what you offer", "अपनी सेवा चुनें")}</p>
            <p className="mt-0.5 text-xs text-blue-100">{t("Select one category to get started", "शुरू करने के लिए एक श्रेणी चुनें")}</p>
          </div>
          <span aria-hidden="true" className="text-4xl drop-shadow-sm">🏪</span>
        </div>
        <div className="absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-orange-400 via-amber-300 to-orange-500" />
      </header>

      <section id="provider-categories" className="mx-auto max-w-3xl px-3 pt-5 sm:px-5" aria-labelledby="category-heading">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 id="category-heading" className="lm-display-heading text-sm font-extrabold text-blue-900 sm:text-base">
            {t("Select Category", "श्रेणी चुनें")}
          </h2>
          <span className="lm-promo-badge rounded-full bg-orange-100 px-2.5 py-1 text-[10px] font-bold text-orange-800 sm:text-xs">
            {t("20 options", "20 विकल्प")}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3">
          {categories.map((category) => {
            const selected = selectedCategory === category.id;
            const label = language === "hi" ? category.hi : category.en;
            const subtitle = category.id === "fast_food" && language === "hi" ? "(मोमोज़/चौमीन/पिज़्ज़ा)" : null;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => selectCategory(category.id)}
                aria-pressed={selected}
                className={`group relative flex min-h-[106px] flex-col items-center justify-center rounded-2xl border bg-white px-1.5 py-2 text-center shadow-sm transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 sm:min-h-[128px] sm:px-2 ${
                  selected
                    ? "border-blue-600 ring-2 ring-blue-500 ring-offset-2 shadow-md shadow-blue-100"
                    : "border-blue-100 hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-md"
                }`}
              >
                {selected && (
                  <span aria-label={t("Selected", "चयनित")} className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-blue-700 text-[11px] font-black text-white shadow">
                    ✓
                  </span>
                )}
                <span className="mb-1 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-100 via-amber-50 to-sky-100 text-3xl shadow-sm sm:h-16 sm:w-16 sm:text-4xl" aria-hidden="true">
                  {category.emoji}
                </span>
                <span className="lm-classic-serif line-clamp-2 text-[10px] font-extrabold leading-tight text-slate-800 sm:text-xs">{label}</span>
                {subtitle && <span className="mt-0.5 text-[9px] font-bold leading-tight text-slate-600">{subtitle}</span>}
              </button>
            );
          })}
        </div>

        {showSelectionHint && (
          <p role="alert" className="mt-3 rounded-xl border border-orange-300 bg-orange-50 px-3 py-2 text-center text-sm font-bold text-orange-900">
            {t("Please select a category from the grid above to continue.", "आगे बढ़ने के लिए ऊपर दी गई सूची में से एक श्रेणी चुनें।")}
          </p>
        )}
      </section>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-blue-100 bg-white/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_24px_rgba(30,64,175,0.12)] backdrop-blur">
        <div className="mx-auto max-w-3xl">
          <button
            type="button"
            onClick={continueRegistration}
            disabled={isNavigating}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-blue-700 via-blue-600 to-blue-700 px-5 py-3 text-base font-extrabold text-white shadow-lg shadow-blue-200 transition hover:from-blue-800 hover:to-blue-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 disabled:cursor-wait disabled:opacity-70 sm:text-lg"
          >
            <span aria-hidden="true" className="text-xl leading-none">＋</span>
            <span>{isNavigating ? t("Please wait…", "कृपया प्रतीक्षा करें…") : t("Register Now", "अभी पंजीकरण करें")}</span>
            <span aria-hidden="true" className="text-xl leading-none">›</span>
          </button>
          <p className="mt-2 text-center text-[10px] font-medium text-slate-500 sm:text-xs">
            {t("Safe & secure  ·  Fast service  ·  24×7 support", "सुरक्षित  ·  तेज़ सेवा  ·  24×7 सहायता")}
          </p>
        </div>
      </div>
    </main>
  );
}
