"use client";

import { useRouter } from "next/navigation";
import MoreMenu from "@/components/MoreMenu";
import { LanguageSwitcher, useLanguage } from "@/components/LanguageProvider";
import { useHyperlocalGPS } from "@/hooks/useHyperlocalGPS";
import { ROLE_KEY } from "@/lib/nav";

function MarketHero({ language }: { language: "en" | "hi" }) {
  return (
    <svg className="h-full w-full" viewBox="0 0 900 360" role="img" aria-label={language === "hi" ? "स्थानीय बाज़ार में दुकान, सेवा प्रदाता और ग्राहक" : "A local shop, service provider, and customer in a neighborhood market"} preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="heroSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#93D9FF"/><stop offset="1" stopColor="#EAF8FF"/></linearGradient>
        <linearGradient id="storeFront" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFF7ED"/><stop offset="1" stopColor="#FED7AA"/></linearGradient>
      </defs>
      <rect width="900" height="360" rx="36" fill="url(#heroSky)"/>
      <circle cx="765" cy="65" r="35" fill="#FFD166"/>
      <g fill="#fff" opacity=".8"><ellipse cx="145" cy="78" rx="68" ry="21"/><ellipse cx="183" cy="70" rx="32" ry="28"/><ellipse cx="540" cy="55" rx="57" ry="18"/><ellipse cx="574" cy="49" rx="28" ry="24"/></g>
      <g fill="#A7D6E8" opacity=".65"><rect x="0" y="180" width="95" height="180"/><rect x="78" y="155" width="78" height="205"/><rect x="744" y="168" width="72" height="192"/><rect x="812" y="130" width="88" height="230"/></g>
      <g fill="#88C6E1" opacity=".7"><rect x="18" y="204" width="22" height="28" rx="3"/><rect x="55" y="204" width="22" height="28" rx="3"/><rect x="98" y="183" width="22" height="28" rx="3"/><rect x="133" y="183" width="22" height="28" rx="3"/><rect x="762" y="194" width="20" height="26" rx="3"/><rect x="788" y="194" width="20" height="26" rx="3"/><rect x="832" y="156" width="22" height="29" rx="3"/><rect x="866" y="156" width="22" height="29" rx="3"/></g>
      <path d="M0 287 Q220 261 405 284 T900 270 V360 H0Z" fill="#9AD98F"/>
      <g>
        <rect x="267" y="140" width="375" height="195" rx="10" fill="url(#storeFront)" stroke="#B45309" strokeWidth="5"/>
        <rect x="292" y="166" width="325" height="170" fill="#FFFDF8" stroke="#F97316" strokeWidth="4"/>
        <path d="M278 162 L306 115 H602 L632 162Z" fill="#EF4444" stroke="#B91C1C" strokeWidth="4"/>
        <path d="M306 115 H350 L344 162 H278Z M394 115 H438 L438 162 H388Z M482 115 H526 L532 162 H482Z M570 115 H602 L632 162 H576Z" fill="#FFF"/>
        <rect x="423" y="211" width="65" height="125" rx="5" fill="#93C5FD" stroke="#1D4ED8" strokeWidth="4"/>
        <rect x="314" y="204" width="77" height="82" rx="5" fill="#DBEAFE" stroke="#3B82F6" strokeWidth="4"/>
        <rect x="522" y="204" width="77" height="82" rx="5" fill="#DBEAFE" stroke="#3B82F6" strokeWidth="4"/>
        <path d="M325 249h55M533 249h55" stroke="#60A5FA" strokeWidth="6"/>
        <rect x="364" y="75" width="180" height="39" rx="18" fill="#1D4ED8"/>
        <text x="454" y="101" textAnchor="middle" fontSize="22" fontWeight="800" fill="white" fontFamily="system-ui, sans-serif">GENERAL STORE</text>
      </g>
      <g stroke="#12345A" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="163" cy="180" r="28" fill="#D99169"/><path d="M137 174q7-40 45-27l12 18-13-3-11-12-12 18Z" fill="#17324D" stroke="none"/>
        <path d="M135 218q28-22 57 0l18 79h-94Z" fill="#2563EB"/><path d="M140 232l-32 40M186 231l28 36" fill="none"/><path d="M142 294l-5 43M185 294l6 43" fill="none"/>
        <circle cx="712" cy="184" r="27" fill="#B97958"/><path d="M684 180q7-43 44-25l13 25-13-10-12-17-14 22Z" fill="#392B2A" stroke="none"/>
        <path d="M682 220q30-20 60 0l14 76h-89Z" fill="#FB923C"/><path d="M685 236l-27 39M739 236l25 30" fill="none"/><path d="M696 293l-5 44M732 293l7 44" fill="none"/>
        <rect x="747" y="257" width="37" height="48" rx="6" fill="#C58A54" stroke="#8B5E34" strokeWidth="4"/><path d="M753 257q12-24 25 0" fill="none" stroke="#8B5E34" strokeWidth="4"/>
        <circle cx="364" cy="206" r="27" fill="#B97958"/><path d="M337 202q7-40 44-23l12 18-13-7-14-17-13 26Z" fill="#1E293B" stroke="none"/>
        <path d="M333 242q31-22 62 0l13 56h-88Z" fill="#1D4ED8"/><path d="M339 251l-32 33M389 251l28 26" fill="none"/><path d="M345 296l-3 41M383 296l7 41" fill="none"/>
        <path d="M415 265l27-36 22 12-31 42Z" fill="#EF4444"/><path d="M442 230l10-16" fill="none"/>
        <rect x="295" y="218" width="44" height="57" rx="4" fill="#1E3A8A" stroke="#172554" strokeWidth="4"/>
      </g>
      <path d="M0 332 Q190 296 370 332 T720 322 Q820 312 900 325 V360 H0Z" fill="#FFF" opacity=".7"/>
    </svg>
  );
}

function BrandMark({ tagline }: { tagline: string }) {
  return (
    <div className="flex items-center gap-2.5" aria-label="Local Market">
      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-blue-700 text-2xl text-white shadow-md" aria-hidden="true">🛍️</span>
      <span className="text-left leading-none"><span className="text-lg font-black text-blue-700">Local</span> <span className="text-lg font-black text-orange-500">Market</span><span className="mt-1 block text-[9px] font-bold tracking-wide text-slate-500">{tagline}</span></span>
    </div>
  );
}

export default function Landing() {
  const router = useRouter();
  const { language, t } = useLanguage();
  const gps = useHyperlocalGPS();

  function choose(role: "customer" | "shop_owner") {
    try { localStorage.setItem(ROLE_KEY, role); } catch { /* storage is optional */ }
    router.push(role === "customer" ? "/login?role=customer" : "/shop-services");
  }

  return (
    <main className="relative min-h-[100svh] overflow-hidden bg-gradient-to-b from-sky-100 via-sky-50 to-white px-4 pb-8 pt-4 text-slate-900 sm:px-6">
      <div className="pointer-events-none absolute -left-24 top-36 h-64 w-64 rounded-full bg-sky-200/45 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 top-[28rem] h-72 w-72 rounded-full bg-orange-100/70 blur-3xl" />
      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between gap-3">
        <BrandMark tagline={t("Local Services • Local Business • For Everyone", "स्थानीय सेवाएं • स्थानीय व्यापार • सबके लिए")} />
        <div className="flex items-center gap-2"><LanguageSwitcher className="hidden sm:inline-flex" /><MoreMenu triggerClassName="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-white px-3 py-2 text-sm font-extrabold text-blue-900 shadow-sm" /></div>
      </header>
      <div className="relative z-10 mx-auto mt-3 flex max-w-5xl justify-end sm:hidden"><LanguageSwitcher /></div>

      <section className="relative z-10 mx-auto mt-5 w-full max-w-5xl overflow-hidden rounded-[2rem] border border-sky-100 bg-white/50 p-2 shadow-[0_20px_60px_rgba(30,64,175,0.12)] sm:mt-6 sm:p-4">
        <div className="h-[190px] overflow-hidden rounded-[1.5rem] sm:h-[300px] lg:h-[350px]"><MarketHero language={language} /></div>
        <div className="relative -mt-4 rounded-t-[2rem] bg-white px-3 pb-4 pt-6 text-center sm:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[.16em] text-blue-800 sm:text-xs"><span className="h-2 w-2 rounded-full bg-green-500"/>{t("Find it close. Support local.", "पास में खोजें। स्थानीय व्यापार को बढ़ावा दें।")}</span>
          <h1 className="mt-3 text-2xl font-black tracking-tight text-slate-900 sm:text-4xl">{t("Welcome to", "स्वागत है")} <span className="text-blue-700">Local</span> <span className="text-orange-500">Market</span></h1>
          <p className="mt-2 text-sm font-semibold text-slate-600 sm:text-base">{t("Choose what you need:", "अपनी ज़रूरत के अनुसार चुनें:")}</p>

          <div className="mx-auto mt-5 grid max-w-4xl grid-cols-2 gap-3 text-left sm:mt-7 sm:gap-5">
            <button type="button" onClick={() => choose("shop_owner")} className="group flex min-h-[194px] flex-col rounded-2xl border-2 border-blue-400 bg-gradient-to-br from-blue-50 to-blue-100 p-3 text-blue-950 shadow-md transition hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 sm:min-h-[220px] sm:rounded-3xl sm:p-5">
              <div className="flex w-full items-start justify-between"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-white text-2xl shadow-sm sm:h-14 sm:w-14 sm:text-3xl" aria-hidden="true">🏪</span><span className="rounded-full bg-blue-700 px-2.5 py-1 text-[9px] font-black text-white sm:text-[11px]">{t("PROVIDER", "प्रदाता")}</span></div>
              <span className="mt-3 block text-[14px] font-black leading-tight sm:text-xl">{t("Shop Owner / Worker", "दुकानदार / कामगार")}</span>
              <span className="mt-1.5 block text-[10px] leading-snug text-blue-900/80 sm:text-sm">{t("Register your shop, service, or skill.", "अपनी दुकान, सेवा या कौशल पंजीकृत करें।")}</span>
              <span className="mt-3 hidden flex-wrap gap-1.5 sm:flex"><span className="rounded-full bg-white/80 px-2 py-1 text-[10px] font-bold">＋ {t("Add a shop or service", "दुकान या सेवा जोड़ें")}</span><span className="rounded-full bg-white/80 px-2 py-1 text-[10px] font-bold">{t("Share your experience", "अपना अनुभव साझा करें")}</span></span>
              <span className="mt-auto inline-flex w-fit items-center gap-2 rounded-full bg-blue-700 px-3 py-2 text-[11px] font-extrabold text-white shadow group-hover:bg-blue-800 sm:mt-4 sm:px-4 sm:text-sm">{t("Register Now", "अभी पंजीकरण करें")} <span aria-hidden="true">→</span></span>
            </button>

            <button type="button" onClick={() => choose("customer")} className="group flex min-h-[194px] flex-col rounded-2xl border-2 border-orange-400 bg-gradient-to-br from-orange-50 to-orange-100 p-3 text-orange-950 shadow-md transition hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-200 sm:min-h-[220px] sm:rounded-3xl sm:p-5">
              <div className="flex w-full items-start justify-between"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-white text-2xl shadow-sm sm:h-14 sm:w-14 sm:text-3xl" aria-hidden="true">🛒</span><span className="rounded-full bg-orange-500 px-2.5 py-1 text-[9px] font-black text-white sm:text-[11px]">{t("CUSTOMER", "ग्राहक")}</span></div>
              <span className="mt-3 block text-[14px] font-black leading-tight sm:text-xl">{t("Customer", "ग्राहक")}</span>
              <span className="mt-1.5 block text-[10px] leading-snug text-orange-950/80 sm:text-sm">{t("Order products or services from local businesses.", "स्थानीय दुकानों से सामान या सेवाएं मंगाएं।")}</span>
              <span className="mt-3 hidden flex-wrap gap-1.5 sm:flex"><span className="rounded-full bg-white/80 px-2 py-1 text-[10px] font-bold">{t("Order products", "सामान मंगाएं")}</span><span className="rounded-full bg-white/80 px-2 py-1 text-[10px] font-bold">{t("Book a service", "सेवा बुक करें")}</span></span>
              <span className="mt-auto inline-flex w-fit items-center gap-2 rounded-full bg-orange-500 px-3 py-2 text-[11px] font-extrabold text-white shadow group-hover:bg-orange-600 sm:mt-4 sm:px-4 sm:text-sm">{t("Login Now", "अभी लॉगिन करें")} <span aria-hidden="true">→</span></span>
            </button>
          </div>

          {gps.errorCode === 1 && (
            <div className="mx-auto mt-4 max-w-3xl rounded-2xl border border-amber-300 bg-amber-50 p-3 text-left text-xs text-amber-950 sm:text-sm" role="alert">
              <p className="font-extrabold">{t("Location access is blocked in your browser.", "आपके ब्राउज़र में स्थान की अनुमति बंद है।")}</p>
              <p className="mt-1">{t("Tap the Lock/Settings icon in the top address bar → Permissions → Location → Allow, then tap Retry GPS.", "ऊपर पता-पट्टी में ताला/सेटिंग चिह्न → अनुमतियाँ → स्थान → अनुमति दें, फिर जीपीएस फिर से आज़माएं।")}</p>
              <button type="button" onClick={() => void gps.retry()} disabled={gps.loading} className="mt-2 rounded-xl bg-amber-700 px-3 py-2 font-bold text-white disabled:opacity-60">{gps.loading ? t("Checking location…", "स्थान जाँचा जा रहा है…") : t("Retry GPS", "जीपीएस फिर से आज़माएं")}</button>
            </div>
          )}

          <div className="mx-auto mt-5 grid max-w-3xl grid-cols-3 gap-2 sm:mt-6 sm:gap-4">
            {[{ icon: "🛡️", label: t("Safe & Secure", "सुरक्षित और भरोसेमंद") }, { icon: "⚡", label: t("Fast Service", "तेज़ सेवा") }, { icon: "🎧", label: t("24×7 Support", "24×7 सहायता") }].map((item) => <div key={item.label} className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-50 px-1.5 py-2 text-[9px] font-extrabold text-slate-700 sm:gap-2 sm:rounded-2xl sm:px-3 sm:py-3 sm:text-sm"><span className="text-base sm:text-xl" aria-hidden="true">{item.icon}</span>{item.label}</div>)}
          </div>
        </div>
      </section>

      <footer className="relative z-10 mx-auto mt-6 max-w-5xl overflow-hidden rounded-t-[50%] bg-gradient-to-r from-blue-700 via-blue-600 to-orange-500 px-4 py-4 text-center text-xs font-bold text-white shadow-inner sm:mt-8 sm:py-5 sm:text-sm">
        {t("Local Market — For Everyone, For Every Need", "लोकल मार्केट — सबके लिए, हर ज़रूरत के लिए")}
      </footer>
    </main>
  );
}
