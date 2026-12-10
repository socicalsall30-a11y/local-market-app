"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ROLE_KEY } from "@/lib/nav";
import { useLanguage } from "./LanguageProvider";

interface Props {
  userName?: string;
  triggerClassName?: string;
  children?: (close: () => void) => ReactNode;
}

export default function MoreMenu({ userName, triggerClassName, children }: Props) {
  const router = useRouter();
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  function chooseRole(role: "customer" | "shop_owner") {
    try { localStorage.setItem(ROLE_KEY, role); } catch { /* ignore */ }
    close();
    router.push(role === "customer" ? "/login?role=customer" : "/shop-services");
  }

  return (
    <>
      <button
        type="button"
        aria-label={t("More menu", "और विकल्प")}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className={triggerClassName ?? "inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-white px-3 py-2 text-sm font-bold text-blue-900 shadow-sm"}
      >
        <span aria-hidden="true">☰</span>
        <span>{t("More", "और")}</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-[100] flex bg-black/45" onClick={close}>
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="lm-more-menu-title"
            className="h-full w-80 max-w-[88vw] overflow-y-auto bg-white p-4 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 id="lm-more-menu-title" className="lm-display-heading text-lg font-extrabold text-slate-900">☰ {t("More", "और")}</h2>
                <p className="mt-0.5 text-xs text-slate-600">👤 {userName || t("Guest", "अतिथि")}</p>
              </div>
              <button type="button" onClick={close} aria-label={t("Close menu", "मेनू बंद करें")} className="rounded-lg px-3 py-2 text-xl font-bold text-slate-600 hover:bg-slate-100">×</button>
            </div>

            <section className="mt-4 space-y-2" aria-label={t("Choose your role", "अपनी भूमिका चुनें")}>
              <button type="button" onClick={() => chooseRole("customer")} className="flex w-full items-center gap-3 rounded-2xl bg-blue-700 p-3 text-left text-white shadow-sm">
                <span aria-hidden="true" className="text-3xl">🛒</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-extrabold">{t("Customer Login", "ग्राहक लॉगिन")}</span>
                  <span className="block text-xs text-blue-100">{t("Shop, compare and order", "खरीदें, भाव देखें और ऑर्डर करें")}</span>
                </span>
                <span className="whitespace-nowrap text-xs font-bold">{t("Login Now", "लॉगिन करें")} →</span>
              </button>
              <button type="button" onClick={() => chooseRole("shop_owner")} className="flex w-full items-center gap-3 rounded-2xl border-2 border-blue-700 bg-white p-3 text-left text-blue-900 shadow-sm">
                <span aria-hidden="true" className="text-3xl">🏪</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-extrabold">{t("Shop Owner / Worker", "दुकानदार / कामगार")}</span>
                  <span className="block text-xs text-slate-600">{t("Shop & Services", "दुकान और सेवाएं")}</span>
                </span>
                <span className="whitespace-nowrap text-xs font-bold">{t("Register Now", "रजिस्टर करें")} →</span>
              </button>
            </section>

            {children?.(close)}

            <section className="mt-4 rounded-2xl border border-slate-200 p-3" aria-labelledby="lm-about-title">
              <h3 id="lm-about-title" className="lm-display-heading font-extrabold text-slate-900">{t("About Us", "हमारे बारे में")}</h3>
              <p className="mt-1 text-sm text-slate-600">{t("Local Market helps customers find nearby shops, services, and workers.", "लोकल मार्केट ग्राहकों को पास की दुकानें, सेवाएं और कामगार खोजने में मदद करता है।")}</p>
              <address className="mt-2 not-italic text-sm text-slate-700"><b>{t("Address:", "पता:")}</b> NOIDA, UP, India</address>
              <a className="mt-2 block break-all text-sm font-semibold text-blue-700 underline" href="mailto:socicalsall30@gmail.com">{t("Email ID:", "ईमेल पता:")} socicalsall30@gmail.com</a>
              <a className="mt-1 block text-sm font-semibold text-blue-700 underline" href="tel:+919147725191">{t("Phone Number:", "फोन नंबर:")} +91 91477 25191</a>
              <a className="mt-1 block text-sm font-semibold text-green-700 underline" href="https://wa.me/919147725191" target="_blank" rel="noopener noreferrer">{t("WhatsApp Number:", "व्हाट्सऐप नंबर:")} +91 91477 25191</a>
            </section>

            <section className="mt-3 rounded-2xl border border-green-200 bg-green-50 p-3" aria-labelledby="lm-care-title">
              <h3 id="lm-care-title" className="lm-display-heading font-extrabold text-slate-900">{t("Customer Care", "ग्राहक सहायता")}</h3>
              <a className="mt-2 block text-sm font-semibold text-blue-700 underline" href="tel:+919147725191">{t("Customer Care Number:", "ग्राहक सहायता नंबर:")} +91 91477 25191</a>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <a className="rounded-xl bg-blue-700 px-3 py-2 text-center text-xs font-bold text-white" href="tel:+919147725191">{t("Call Support", "कॉल सहायता")}</a>
                <a className="rounded-xl bg-green-600 px-3 py-2 text-center text-xs font-bold text-white" href="https://wa.me/919147725191" target="_blank" rel="noopener noreferrer">{t("WhatsApp Support", "व्हाट्सऐप सहायता")}</a>
              </div>
              <a className="mt-2 block break-all text-xs font-semibold text-blue-700 underline" href="mailto:socicalsall30@gmail.com">socicalsall30@gmail.com</a>
            </section>
          </aside>
          <div className="flex-1" aria-hidden="true" />
        </div>
      )}
    </>
  );
}
