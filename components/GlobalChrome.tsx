"use client";

import { usePathname } from "next/navigation";
import { DeveloperCredit, LanguageSwitcher, useLanguage } from "./LanguageProvider";

export default function GlobalChrome() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const hasOwnHeader = ["/", "/login", "/shop-services", "/register"].includes(pathname);
  if (hasOwnHeader) return null;

  return (
    <>
      <div className="pointer-events-none fixed right-3 top-2 z-50">
        <div className="pointer-events-auto"><LanguageSwitcher /></div>
      </div>
      <div className="lm-global-credit pointer-events-none fixed bottom-1 left-1/2 z-40 w-full max-w-md -translate-x-1/2 text-center">
        <div className="pointer-events-auto inline-block rounded bg-white/90 px-2"><DeveloperCredit /></div>
      </div>
      <span className="sr-only">{t("Language switcher enabled", "भाषा बदलने का विकल्प सक्रिय है")}</span>
    </>
  );
}
