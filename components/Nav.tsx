"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "./LanguageProvider";

interface Tab { href: string; icon: string; en: string; hi: string }

function Nav({ tabs }: { tabs: Tab[] }) {
  const path = usePathname();
  const { language } = useLanguage();
  return (
    <nav className="fixed bottom-0 left-1/2 z-30 flex w-full max-w-md -translate-x-1/2 border-t bg-white">
      {tabs.map((t) => {
        const active = path === t.href;
        return (
          <Link key={t.href} href={t.href} className={`flex flex-1 flex-col items-center py-2 text-[11px] ${active ? "font-bold text-blue-700" : "text-gray-500"}`}>
            <span className="text-xl">{t.icon}</span>
            {language === "hi" ? t.hi : t.en}
          </Link>
        );
      })}
    </nav>
  );
}

export function CustomerNav() {
  return <Nav tabs={[
    { href: "/customer", icon: "🏠", en: "Home", hi: "होम" },
    { href: "/customer/orders", icon: "📦", en: "Orders", hi: "ऑर्डर" },
    { href: "/customer/lowest", icon: "💰", en: "Lowest Price", hi: "सबसे सस्ता" },
    { href: "/customer/profile", icon: "👤", en: "Profile", hi: "प्रोफ़ाइल" },
  ]} />;
}

export function ShopNav() {
  return <Nav tabs={[
    { href: "/shop", icon: "🏠", en: "Home", hi: "होम" },
    { href: "/shop/items", icon: "➕", en: "Add/Update", hi: "जोड़ें/बदलें" },
    { href: "/shop/orders", icon: "🔔", en: "Orders", hi: "ऑर्डर" },
    { href: "/shop/profile", icon: "👤", en: "Profile", hi: "प्रोफ़ाइल" },
  ]} />;
}
