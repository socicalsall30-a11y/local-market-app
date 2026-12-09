"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { pickLang } from "@/lib/i18n";

export type Language = "en" | "hi";

const LANGUAGE_KEY = "lm_language";

type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (english: string, hindi: string) => string;
  // Picks the selected language out of an "English / हिंदी" string.
  bi: (text: string) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANGUAGE_KEY);
      if (saved === "en" || saved === "hi") {
        setLanguageState(saved);
        document.documentElement.lang = saved;
      }
    } catch {
      // Storage may be unavailable in private browsing; English remains the safe default.
    }
  }, []);

  function setLanguage(next: Language) {
    setLanguageState(next);
    try { localStorage.setItem(LANGUAGE_KEY, next); } catch { /* ignore */ }
    document.documentElement.lang = next === "hi" ? "hi" : "en";
  }

  const value = useMemo(() => ({
    language,
    setLanguage,
    t: (english: string, hindi: string) => (language === "hi" ? hindi : english),
    bi: (text: string) => pickLang(text, language),
  }), [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used inside LanguageProvider");
  return context;
}

export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { language, setLanguage } = useLanguage();
  return (
    <div className={`inline-flex items-center rounded-full border border-slate-300 bg-white/90 p-0.5 text-xs font-bold shadow-sm ${className}`} aria-label="Language / भाषा">
      <button type="button" onClick={() => setLanguage("hi")} className={`rounded-full px-2 py-1 transition ${language === "hi" ? "bg-slate-900 text-white" : "text-slate-600"}`}>हिंदी</button>
      <span className="text-slate-300">|</span>
      <button type="button" onClick={() => setLanguage("en")} className={`rounded-full px-2 py-1 transition ${language === "en" ? "bg-slate-900 text-white" : "text-slate-600"}`}>English</button>
    </div>
  );
}

export function DeveloperCredit({ className = "" }: { className?: string }) {
  return <p className={`font-mono text-[10px] font-normal tracking-wide text-slate-400 ${className}`}>Developed by Chandan Sharma</p>;
}
