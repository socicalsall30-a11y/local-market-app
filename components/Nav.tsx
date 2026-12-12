"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useLanguage } from "./LanguageProvider";
import { getSupabase } from "@/lib/supabase";
import ShopOrderAlerts from "@/components/ShopOrderAlerts";

type IconName = "home" | "search" | "activity" | "explore" | "profile" | "switch";
interface Tab { href: string; path: string; hash?: string; icon: IconName; en: string; hi: string }

function NavIcon({ name }: { name: IconName }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (name === "home") return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" /></svg>;
  if (name === "search") return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg>;
  if (name === "activity") return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M4 5h16v15H4zM8 3v4m8-4v4M4 9h16" /><path d="m8 14 2.2 2.2L16 11" /></svg>;
  if (name === "explore") return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><circle cx="12" cy="12" r="9" /><path d="m15.8 8.2-2.3 5.3-5.3 2.3 2.3-5.3z" /></svg>;
  if (name === "switch") return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M4 7h15l-3-3m4 13H5l3 3" /><path d="M19 7l-3 3M5 17l3-3" /></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>;
}

function Nav({ tabs }: { tabs: Tab[] }) {
  const path = usePathname();
  const { language, t } = useLanguage();
  const [hash, setHash] = useState("");
  useEffect(() => {
    const updateHash = () => setHash(window.location.hash);
    updateHash();
    window.addEventListener("hashchange", updateHash);
    return () => window.removeEventListener("hashchange", updateHash);
  }, [path]);

  return (
    <nav aria-label={t("Mobile navigation", "मोबाइल नेविगेशन")} className="lm-glass-dock">
      {tabs.map((tab) => {
        const active = path === tab.path && (tab.hash ? hash === tab.hash : !hash);
        return (
          <Link key={tab.href} href={tab.href} aria-current={active ? "page" : undefined} className="lm-dock-item">
            <span className="lm-dock-bubble" />
            <span className="lm-dock-icon"><NavIcon name={tab.icon} /></span>
            <span>{language === "hi" ? tab.hi : tab.en}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function CustomerNav() {
  const [isOwner, setIsOwner] = useState(false);
  useEffect(() => {
    let active = true;
    getSupabase().auth.getSession().then(async ({ data }) => {
      const userId = data.session?.user.id;
      if (!userId) return;
      const sb = getSupabase();
      const [{ data: profile }, { data: shop }] = await Promise.all([
        sb.from("profiles").select("role").eq("id", userId).maybeSingle(),
        sb.from("shops").select("id").eq("owner_id", userId).limit(1).maybeSingle(),
      ]);
      if (active) setIsOwner(profile?.role === "shop_owner" || Boolean(shop));
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);
  const tabs: Tab[] = [
    { href: "/customer", path: "/customer", icon: "home", en: "Home", hi: "होम" },
    { href: "/customer#search", path: "/customer", hash: "#search", icon: "search", en: "Search", hi: "खोजें" },
    { href: "/customer/orders", path: "/customer/orders", icon: "activity", en: "Orders", hi: "ऑर्डर" },
    { href: "/customer#categories", path: "/customer", hash: "#categories", icon: "explore", en: "Explore", hi: "एक्सप्लोर" },
    { href: "/profile", path: "/profile", icon: "profile", en: "Profile", hi: "प्रोफ़ाइल" },
  ];
  if (isOwner) tabs.push({ href: "/shop", path: "/shop", icon: "switch", en: "Shop View", hi: "दुकान व्यू" });
  return <Nav tabs={tabs} />;
}

export function ShopNav() {
  const tabs: Tab[] = [
    { href: "/shop", path: "/shop", icon: "home", en: "Home", hi: "होम" },
    { href: "/shop/items#item-search", path: "/shop/items", hash: "#item-search", icon: "search", en: "Search", hi: "खोजें" },
    { href: "/shop/orders", path: "/shop/orders", icon: "activity", en: "Orders", hi: "ऑर्डर" },
    { href: "/shop/items#item-catalog", path: "/shop/items", hash: "#item-catalog", icon: "explore", en: "Explore", hi: "एक्सप्लोर" },
    { href: "/profile", path: "/profile", icon: "profile", en: "Profile", hi: "प्रोफ़ाइल" },
    { href: "/customer", path: "/customer", icon: "switch", en: "Customer", hi: "ग्राहक" },
  ];
  return (
    <>
      <ShopOrderAlerts />
      <Nav tabs={tabs} />
    </>
  );
}
