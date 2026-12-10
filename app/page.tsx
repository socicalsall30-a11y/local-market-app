"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import MoreMenu from "@/components/MoreMenu";
import { LanguageSwitcher, useLanguage } from "@/components/LanguageProvider";
import { ITEM_BY_ID } from "@/lib/items";
import { PENDING_ROUTE_KEY, ROLE_KEY } from "@/lib/nav";

type SpeechResult = { results: ArrayLike<ArrayLike<{ transcript: string }>> };
type SpeechRecognitionLike = {
  lang: string;
  start: () => void;
  onresult: ((event: SpeechResult) => void) | null;
  onerror: (() => void) | null;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

const BESTSELLERS = [
  { id: "produce", art: "produce", en: "Vegetables & Fruits", hi: "सब्ज़ी और फल", icons: ["🥬", "🍎", "🥕", "🍅"], term: "sabzi" },
  { id: "dairy", art: "dairy", en: "Dairy & Bread", hi: "डेयरी और ब्रेड", icons: ["🥛", "🍞", "🧈", "🥣"], term: "milk" },
  { id: "snacks", art: "snacks", en: "Chips & Namkeen", hi: "चिप्स और नमकीन", icons: ["🥔", "🥨", "🍪", "🍿"], term: "chips" },
  { id: "oil", art: "oil", en: "Oil, Ghee & Masala", hi: "तेल, घी और मसाले", icons: ["🛢️", "🧈", "🌶️", "🌿"], term: "oil" },
  { id: "bakery", art: "bakery", en: "Bakery & Biscuits", hi: "बेकरी और बिस्किट", icons: ["🍞", "🥐", "🍪", "🧁"], term: "bread" },
  { id: "sweets", art: "sweets", en: "Sweets & Chocolates", hi: "मिठाई और चॉकलेट", icons: ["🍬", "🍫", "🍥", "🍭"], term: "sugar" },
];

const CATALOG_SECTIONS = [
  { titleEn: "Grocery & Kitchen", titleHi: "किराना और रसोई", items: ["atta", "india_gate_basmati_1kg", "arhar_dal", "fortune_mustard_oil_1l"] },
  { titleEn: "Snacks & Drinks", titleHi: "स्नैक्स और पेय", items: ["chips", "namkeen", "biscuits", "tea_leaves"] },
  { titleEn: "Beauty & Personal Care", titleHi: "सौंदर्य और व्यक्तिगत देखभाल", items: ["bath_soap", "shampoo", "toothpaste", "coconut_oil"] },
  { titleEn: "Household Essentials", titleHi: "घर की ज़रूरी चीज़ें", items: ["detergent", "dishwash", "laundry_soap", "agarbatti"] },
];

const SERVICES = [
  { id: "carpenter", en: "Carpenter", hi: "बढ़ई", icon: "🪚", term: "carpenter" },
  { id: "painter", en: "Painter", hi: "पेंटर", icon: "🖌️", term: "painter" },
  { id: "electrician", en: "Electrician", hi: "इलेक्ट्रीशियन", icon: "🔌", term: "electrician" },
  { id: "plumber", en: "Plumber", hi: "प्लंबर", icon: "🔧", term: "plumber" },
  { id: "driver", en: "Driver", hi: "ड्राइवर", icon: "🚗", term: "driver" },
  { id: "teacher", en: "Teacher", hi: "शिक्षक", icon: "📚", term: "teacher" },
  { id: "bike-mechanic", en: "Bike Mechanic", hi: "बाइक मैकेनिक", icon: "🏍️", term: "bike mechanic" },
  { id: "car-mechanic", en: "Car Mechanic", hi: "कार मैकेनिक", icon: "🧰", term: "car mechanic" },
  { id: "rajmistri", en: "Rajmistri", hi: "राजमिस्त्री", icon: "🧱", term: "rajmistri" },
  { id: "cleaner", en: "Cleaner", hi: "सफाईकर्मी", icon: "🧹", term: "cleaner" },
  { id: "maid", en: "Maid", hi: "मेड", icon: "🧽", term: "maid" },
  { id: "cook", en: "Cook", hi: "रसोइया", icon: "👩‍🍳", term: "cook" },
  { id: "gardener", en: "Gardener", hi: "माली", icon: "🪴", term: "gardener" },
  { id: "security-guard", en: "Security Guard", hi: "सिक्योरिटी गार्ड", icon: "🛡️", term: "security guard" },
  { id: "ac-technician", en: "AC Technician", hi: "एसी टेक्नीशियन", icon: "❄️", term: "ac technician" },
  { id: "home-tutor", en: "Home Tutor", hi: "होम ट्यूटर", icon: "✏️", term: "home tutor" },
  { id: "tailor", en: "Tailor", hi: "दर्जी", icon: "🧵", term: "tailor" },
  { id: "laundry", en: "Laundry", hi: "लॉन्ड्री", icon: "🧺", term: "laundry" },
  { id: "packers-movers", en: "Packers & Movers", hi: "पैकर्स और मूवर्स", icon: "📦", term: "packers movers" },
  { id: "beauty", en: "Beauty Services", hi: "ब्यूटी सर्विस", icon: "💇", term: "beauty services" },
  { id: "massage", en: "Massage Therapist", hi: "मसाज थेरेपिस्ट", icon: "💆", term: "massage therapist" },
  { id: "dog-walker", en: "Dog Walker", hi: "डॉग वॉकर", icon: "🐕", term: "dog walker" },
  { id: "babysitter", en: "Babysitter", hi: "बेबीसिटर", icon: "🧸", term: "babysitter" },
  { id: "pest-control", en: "Pest Control", hi: "कीट नियंत्रण", icon: "🪲", term: "pest control" },
  { id: "furniture-assembly", en: "Furniture Assembly", hi: "फर्नीचर असेंबली", icon: "🪑", term: "furniture assembly" },
];

function Icon({ name }: { name: "home" | "search" | "activity" | "explore" | "profile" }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (name === "home") return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" /></svg>;
  if (name === "search") return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg>;
  if (name === "activity") return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M4 5h16v15H4zM8 3v4m8-4v4M4 9h16" /><path d="m8 14 2.2 2.2L16 11" /></svg>;
  if (name === "explore") return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><circle cx="12" cy="12" r="9" /><path d="m15.8 8.2-2.3 5.3-5.3 2.3 2.3-5.3z" /></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>;
}

export default function Landing() {
  const { language, t } = useLanguage();
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [voiceMessage, setVoiceMessage] = useState("");
  const [areaNotice, setAreaNotice] = useState(false);
  const [activeDock, setActiveDock] = useState("home");
  const localizedProducts = useMemo(() => new Map(Array.from(ITEM_BY_ID.entries())), []);

  function setCustomerIntent(searchTerm = "", afterAuth = "/customer") {
    try {
      localStorage.setItem(ROLE_KEY, "customer");
      localStorage.setItem(PENDING_ROUTE_KEY, afterAuth);
      if (searchTerm) localStorage.setItem("lm_pending_search", searchTerm);
      else localStorage.removeItem("lm_pending_search");
    } catch { /* continue to sign in if storage is unavailable */ }
    router.push("/login?role=customer");
  }

  function startVoiceSearch() {
    const speech = window as SpeechWindow;
    const Recognition = speech.SpeechRecognition ?? speech.webkitSpeechRecognition;
    if (!Recognition) {
      searchRef.current?.focus();
      setVoiceMessage(t("Voice search is not available in this browser. Type your search instead.", "इस ब्राउज़र में वॉइस सर्च उपलब्ध नहीं है। कृपया टाइप करें।"));
      return;
    }
    setVoiceMessage(t("Listening…", "सुन रहे हैं…"));
    const recognition = new Recognition();
    recognition.lang = language === "hi" ? "hi-IN" : "en-IN";
    recognition.onresult = (event) => {
      const spoken = event.results[0]?.[0]?.transcript ?? "";
      setQuery(spoken);
      setVoiceMessage("");
      searchRef.current?.focus();
    };
    recognition.onerror = () => setVoiceMessage(t("Voice search stopped. Try typing instead.", "वॉइस सर्च रुक गया। कृपया टाइप करें।"));
    try { recognition.start(); } catch { setVoiceMessage(t("Voice search could not start. Try typing instead.", "वॉइस सर्च शुरू नहीं हो सका। कृपया टाइप करें।")); }
  }

  function submitSearch(event?: FormEvent) {
    event?.preventDefault();
    if (query.trim()) setCustomerIntent(query.trim());
    else searchRef.current?.focus();
  }

  function scrollTo(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-sky-50 via-white to-violet-50 pb-28 text-slate-900 md:pb-8">
      <header className="sticky top-0 z-30 border-b border-white/60 bg-white/90 px-3 py-2 shadow-sm backdrop-blur-xl sm:px-5">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <Link href="/" className="flex min-w-0 items-center gap-2" aria-label="Local Market home">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-700 to-violet-500 text-xl text-white shadow-md">⌂</span>
            <span className="min-w-0">
              <b className="lm-display-heading block truncate text-base leading-tight text-violet-900 sm:text-lg">{t("Local Market", "घरेलू बाज़ार")}</b>
              <span className="block text-[10px] font-bold text-slate-500">{t("Darbhanga · Bihar", "दरभंगा · बिहार")}</span>
            </span>
          </Link>
          <div className="hidden items-center gap-2 md:flex">
            <span className="rounded-full bg-sky-100 px-3 py-2 text-xs font-extrabold text-violet-900">⏱ {t("Delivery in 10–15 mins*", "डिलीवरी 10–15 मिनट में*")}</span>
            <button type="button" onClick={() => scrollTo("offers")} className="rounded-full border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-extrabold text-violet-800">{t("Wallet · Offers", "वॉलेट · ऑफर")}</button>
            <LanguageSwitcher />
            <MoreMenu triggerClassName="inline-flex items-center gap-2 rounded-xl border border-violet-200 bg-white px-3 py-2 text-sm font-bold text-violet-900 shadow-sm" />
            <Link href="/shop-services" onClick={() => { try { localStorage.setItem(ROLE_KEY, "shop_owner"); } catch { /* ignore */ } }} className="rounded-xl bg-violet-700 px-3 py-2 text-xs font-extrabold text-white">{t("Register Shop / Service", "दुकान / सेवा जोड़ें")}</Link>
          </div>
          <div className="flex items-center gap-2 md:hidden">
            <span className="rounded-full bg-sky-100 px-2 py-1.5 text-[10px] font-extrabold text-violet-900">⏱ {t("10–15 min*", "10–15 मिनट*")}</span>
            <LanguageSwitcher />
          </div>
        </div>
        <div className="mx-auto mt-2 flex max-w-6xl items-center gap-2">
          <button type="button" onClick={() => setAreaNotice((value) => !value)} className="shrink-0 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-slate-700" aria-label={t("Current area: Darbhanga", "मौजूदा इलाका: दरभंगा")}>
            📍 {t("Darbhanga", "दरभंगा")} <span aria-hidden="true">⌄</span>
          </button>
          <form id="search" onSubmit={submitSearch} className="flex min-w-0 flex-1 items-center rounded-2xl border border-violet-200 bg-white px-3 shadow-sm focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-100">
            <span aria-hidden="true" className="text-slate-400">⌕</span>
            <input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("Search chawal, aata, murga, bijli mistri…", "चावल, आटा, मुर्गा, बिजली मिस्त्री खोजें…")} aria-label={t("Search shops, products and services", "दुकान, सामान और सेवाएँ खोजें")} className="min-w-0 flex-1 bg-transparent px-2 py-2.5 text-sm outline-none placeholder:text-slate-400" />
            <button type="button" onClick={startVoiceSearch} aria-label={t("Start voice search", "वॉइस सर्च शुरू करें")} className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sky-100 text-violet-700">🎙</button>
          </form>
          <button type="button" onClick={() => scrollTo("offers")} className="inline-flex shrink-0 rounded-xl bg-violet-100 px-2.5 py-2 text-[10px] font-extrabold text-violet-800 sm:px-3 sm:text-xs">🎁 {t("Offers", "ऑफर")}</button>
        </div>
        {voiceMessage && <p role="status" className="mx-auto mt-1 max-w-6xl text-xs text-violet-700">{voiceMessage}</p>}
        {areaNotice && <p role="status" className="mx-auto mt-1 max-w-6xl text-xs text-slate-600">{t("Darbhanga is the current service area. Nearby results use your saved or device location after sign-in.", "दरभंगा मौजूदा सेवा क्षेत्र है। लॉगिन के बाद पास के नतीजे सेव या डिवाइस लोकेशन से दिखेंगे।")}</p>}
      </header>

      <div className="mx-auto max-w-6xl px-3 sm:px-5">
        <section className="relative mt-4 overflow-hidden rounded-[1.8rem] bg-gradient-to-br from-violet-800 via-violet-600 to-sky-400 p-5 text-white shadow-lg sm:mt-6 sm:p-8">
          <div className="pointer-events-none absolute -right-10 -top-12 h-48 w-48 rounded-full border-[22px] border-white/15" />
          <div className="pointer-events-none absolute -bottom-12 right-20 h-36 w-36 rounded-full bg-sky-200/20 blur-xl" />
          <div className="relative max-w-2xl">
            <span className="lm-promo-badge inline-flex rounded-full bg-white/20 px-3 py-1 text-xs text-white">{t("OFFERS FOR YOU", "आपके लिए ऑफर")}</span>
            <h1 className="lm-display-heading mt-3 text-3xl font-black leading-tight sm:text-5xl">{t("Welcome to the local bazaar", "घरेलू बाज़ार में आपका स्वागत है")}</h1>
            <p className="mt-2 max-w-xl text-sm text-white/90 sm:text-base">{t("Everyday groceries, nearby shops and trusted home services around Darbhanga.", "दरभंगा के आसपास रोज़मर्रा का सामान, पास की दुकानें और भरोसेमंद घरेलू सेवाएँ।")}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" onClick={() => setCustomerIntent()} className="rounded-full bg-white px-5 py-3 text-sm font-extrabold text-violet-800 shadow">🛒 {t("Customer Login", "ग्राहक लॉगिन")} →</button>
              <Link href="/shop-services" onClick={() => { try { localStorage.setItem(ROLE_KEY, "shop_owner"); } catch { /* ignore */ } }} className="rounded-full border border-white/50 bg-white/10 px-5 py-3 text-sm font-extrabold text-white">🏪 {t("Shop Owner / Worker · Register", "दुकानदार / कामगार · रजिस्टर करें")} →</Link>
            </div>
          </div>
          <div className="relative mt-5 grid grid-cols-2 gap-2 sm:absolute sm:bottom-6 sm:right-6 sm:mt-0 sm:w-64 sm:grid-cols-1">
            <div id="offers" className="rounded-2xl border border-white/30 bg-white/15 p-3 backdrop-blur-md"><span className="lm-promo-title">FLAT ₹50 OFF</span><p className="mt-1 text-xs font-semibold">{t("On eligible first orders · terms apply", "चुनिंदा पहले ऑर्डर पर · शर्तें लागू")}</p></div>
            <div className="rounded-2xl border border-white/30 bg-white/15 p-3 backdrop-blur-md"><span className="lm-promo-title">FREE DELIVERY</span><p className="mt-1 text-xs font-semibold">{t("At participating shops", "चुनिंदा दुकानों पर")}</p></div>
          </div>
          <p className="relative mt-3 text-[10px] text-white/75">*{t("Actual delivery time and offers depend on shop and order details.", "डिलीवरी का समय और ऑफर दुकान व ऑर्डर पर निर्भर हैं।")}</p>
        </section>

        <section className="mt-6" aria-labelledby="bestsellers-title">
          <div className="mb-3 flex items-end justify-between gap-2"><div><p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-violet-600">{t("Shop the essentials", "ज़रूरी सामान देखें")}</p><h2 id="bestsellers-title" className="lm-display-heading text-xl font-extrabold text-slate-900">{t("Bestsellers", "लोकप्रिय श्रेणियाँ")}</h2></div><span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-violet-800">{t("Local picks", "लोकल पसंद")}</span></div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
            {BESTSELLERS.map((category) => (
              <button key={category.id} type="button" onClick={() => setCustomerIntent(category.term)} className="group relative rounded-2xl border border-sky-100 bg-white p-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-md">
                <span className="absolute right-2 top-2 rounded-full bg-violet-700 px-2 py-1 text-[9px] font-extrabold text-white">+177 {t("more", "और")}</span>
                <span className="mb-2 grid grid-cols-2 gap-1 pr-12">
                  {category.icons.map((icon, index) => <span key={`${category.id}-${index}`} className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-sky-50 to-violet-50 text-lg sm:h-9 sm:w-9">{index === 0 ? <svg viewBox="0 0 64 64" className="h-7 w-7" aria-hidden="true"><use href={`/catalog-thumbnails.svg#${category.art}`} /></svg> : icon}</span>)}
                </span>
                <b className="lm-classic-serif block text-xs leading-tight text-slate-800 sm:text-sm">{language === "hi" ? category.hi : category.en}</b>
              </button>
            ))}
          </div>
        </section>

        {CATALOG_SECTIONS.map((section, sectionIndex) => (
          <section key={section.titleEn} className="mt-7" aria-labelledby={`catalog-${sectionIndex}`}>
            <h2 id={`catalog-${sectionIndex}`} className="lm-display-heading mb-3 text-lg font-extrabold text-violet-950">{language === "hi" ? section.titleHi : section.titleEn}</h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
              {section.items.map((id) => {
                const item = localizedProducts.get(id);
                if (!item) return null;
                return (
                  <article key={id} className="flex items-center gap-2 rounded-2xl border border-sky-100 bg-white p-2.5 shadow-sm sm:p-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sky-50 text-2xl">{item.icon}</span>
                    <div className="min-w-0 flex-1"><h3 className="lm-classic-serif line-clamp-2 text-[11px] leading-tight text-slate-800 sm:text-xs">{language === "hi" ? item.hi : item.en}</h3><p className="mt-1 text-[10px] text-slate-500">{language === "hi" ? "पास की दुकान से" : "From nearby shops"}</p></div>
                    <button type="button" onClick={() => setCustomerIntent(language === "hi" ? item.hi : item.en)} className="lm-promo-badge shrink-0 rounded-lg border border-green-200 bg-green-50 px-2 py-1.5 text-[10px] font-black text-green-700 transition hover:bg-green-100">ADD</button>
                  </article>
                );
              })}
            </div>
          </section>
        ))}

        <section id="services" className="mt-8 scroll-mt-36" aria-labelledby="services-title">
          <div className="mb-3 flex items-center justify-between gap-2"><div><p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-violet-600">{t("Local professionals", "पास के विशेषज्ञ")}</p><h2 id="services-title" className="lm-display-heading text-xl font-extrabold">{t("Services at Your Doorstep", "आपके दरवाज़े पर सेवाएँ")}</h2></div><span className="lm-promo-badge rounded-full bg-violet-100 px-3 py-1 text-xs font-extrabold text-violet-800">25 {t("Services", "सेवाएँ")}</span></div>
          <div className="grid grid-cols-5 gap-1.5 rounded-3xl border border-sky-100 bg-white p-2 shadow-sm sm:gap-2 sm:p-3">
            {SERVICES.map((service) => <button key={service.id} type="button" onClick={() => setCustomerIntent(service.term)} className="group flex min-h-[76px] flex-col items-center justify-center gap-1 rounded-2xl px-0.5 py-2 text-center transition hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"><span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-sky-100 to-violet-100 text-xl group-hover:scale-105">{service.icon}</span><span className="lm-classic-serif line-clamp-2 text-[8px] leading-tight text-slate-700 sm:text-[10px]">{language === "hi" ? service.hi : service.en}</span></button>)}
          </div>
          <div className="mt-3 flex justify-center"><Link href="/shop-services" onClick={() => { try { localStorage.setItem(ROLE_KEY, "shop_owner"); } catch { /* ignore */ } }} className="rounded-full bg-violet-700 px-5 py-2.5 text-sm font-extrabold text-white shadow">{t("Register as a service provider", "सेवा प्रदाता के रूप में जुड़ें")} →</Link></div>
        </section>

        <section className="mt-8 rounded-3xl border border-violet-100 bg-white p-4 shadow-sm sm:p-5" aria-labelledby="role-entry-title">
          <h2 id="role-entry-title" className="lm-display-heading text-lg font-extrabold">{t("Choose how to continue", "आगे बढ़ने का तरीका चुनें")}</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={() => setCustomerIntent()} className="flex items-center gap-3 rounded-2xl bg-violet-700 p-4 text-left text-white shadow"><span className="text-3xl">🛒</span><span><b className="block">{t("Customer · Login Now", "ग्राहक · अभी लॉगिन करें")}</b><span className="text-xs text-violet-100">{t("Browse nearby rates and place orders", "पास के रेट देखें और ऑर्डर करें")}</span></span></button>
            <Link href="/shop-services" onClick={() => { try { localStorage.setItem(ROLE_KEY, "shop_owner"); } catch { /* ignore */ } }} className="flex items-center gap-3 rounded-2xl border-2 border-violet-200 bg-sky-50 p-4 text-left text-violet-950"><span className="text-3xl">🏪</span><span><b className="block">{t("Shop Owner / Worker · Register Now", "दुकानदार / कामगार · अभी रजिस्टर करें")}</b><span className="text-xs text-slate-600">{t("Add your shop or service", "अपनी दुकान या सेवा जोड़ें")}</span></span></Link>
          </div>
        </section>

        <footer className="mt-8 border-t border-sky-100 py-5 text-center text-xs text-slate-500">
          <p className="font-bold text-slate-700">{t("Local Market · Darbhanga, Bihar", "घरेलू बाज़ार · दरभंगा, बिहार")}</p>
          <p className="mt-1">{t("Typical delivery 10–15 minutes; actual ETA depends on the shop.", "आम डिलीवरी समय 10–15 मिनट; वास्तविक समय दुकान पर निर्भर है।")}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1"><a className="underline" href="mailto:socicalsall30@gmail.com">socicalsall30@gmail.com</a><a className="underline" href="tel:+919147725191">+91 91477 25191</a><a className="underline text-green-700" href="https://wa.me/919147725191" target="_blank" rel="noopener noreferrer">WhatsApp</a></div>
          <address className="mt-1 not-italic">NOIDA, UP, India</address>
        </footer>
      </div>

      <nav aria-label={t("Mobile navigation", "मोबाइल नेविगेशन")} className="lm-glass-dock">
        <button type="button" onClick={() => { setActiveDock("home"); window.scrollTo({ top: 0, behavior: "smooth" }); }} className={`lm-dock-item ${activeDock === "home" ? "lm-dock-item-active" : ""}`}><span className="lm-dock-bubble" /><span className="lm-dock-icon"><Icon name="home" /></span><span>{t("Home", "होम")}</span></button>
        <button type="button" onClick={() => { setActiveDock("search"); scrollTo("search"); searchRef.current?.focus(); }} className={`lm-dock-item ${activeDock === "search" ? "lm-dock-item-active" : ""}`}><span className="lm-dock-bubble" /><span className="lm-dock-icon"><Icon name="search" /></span><span>{t("Search", "खोजें")}</span></button>
        <button type="button" onClick={() => { setActiveDock("orders"); setCustomerIntent("", "/customer/orders"); }} className={`lm-dock-item ${activeDock === "orders" ? "lm-dock-item-active" : ""}`}><span className="lm-dock-bubble" /><span className="lm-dock-icon"><Icon name="activity" /></span><span>{t("Orders", "ऑर्डर")}</span></button>
        <button type="button" onClick={() => { setActiveDock("explore"); scrollTo("services"); }} className={`lm-dock-item ${activeDock === "explore" ? "lm-dock-item-active" : ""}`}><span className="lm-dock-bubble" /><span className="lm-dock-icon"><Icon name="explore" /></span><span>{t("Explore", "एक्सप्लोर")}</span></button>
        <button type="button" onClick={() => { setActiveDock("profile"); setCustomerIntent("", "/customer/profile"); }} className={`lm-dock-item ${activeDock === "profile" ? "lm-dock-item-active" : ""}`}><span className="lm-dock-bubble" /><span className="lm-dock-icon"><Icon name="profile" /></span><span>{t("Profile", "प्रोफ़ाइल")}</span></button>
      </nav>
    </main>
  );
}
