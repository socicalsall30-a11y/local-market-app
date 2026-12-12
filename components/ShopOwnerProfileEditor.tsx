"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import type { Shop } from "@/lib/types";
import { getSupabase } from "@/lib/supabase";
import { uploadPhotoVersioned } from "@/lib/image";

type DeliveryMode = "pickup_only" | "free_conditional" | "paid_distance";

// These columns are being added to the checked-in shop contract by the root task.
// Keep this local intersection so this component remains scoped to the requested files.
interface ProfileShop extends Shop {
  owner_code?: string | null;
  shop_bio?: string | null;
  opening_date?: string | null;
  profile_photo_updated_at?: string | null;
  whatsapp_number?: string | null;
  delivery_mode?: DeliveryMode | null;
  free_delivery_min_order?: number | null;
  free_delivery_radius_km?: number | null;
  outside_radius_fee?: number | null;
  per_distance_fee?: number | null;
  per_distance_meters?: number | null;
  per_distance_enabled?: boolean | null;
}

interface Props {
  shop: Shop;
  sessionEmail: string;
  onShopSaved: (shop: Shop) => void;
}

const fieldClass = "mt-1 w-full rounded-xl border-2 border-slate-300 bg-white px-3 py-3 text-base outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100";
const sectionClass = "space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm";

function supabaseDetails(error: unknown): string {
  if (!error || typeof error !== "object") return String(error || "Unknown error");
  const e = error as { code?: string; message?: string; details?: string; hint?: string };
  return [e.code, e.message, e.details, e.hint].filter(Boolean).join(" — ") || "Unknown Supabase error";
}

function cooldownRemaining(updatedAt: string | null | undefined, now: number): number {
  if (!updatedAt) return 0;
  const timestamp = Date.parse(updatedAt);
  if (!Number.isFinite(timestamp)) return 0;
  return Math.max(0, timestamp + 72 * 60 * 60 * 1000 - now);
}

export default function ShopOwnerProfileEditor({ shop, sessionEmail, onShopSaved }: Props) {
  const { language, t } = useLanguage();
  const profileShop = shop as ProfileShop;
  const ownerFileRef = useRef<HTMLInputElement>(null);
  const shopFileRef = useRef<HTMLInputElement>(null);
  const [ownerName, setOwnerName] = useState(profileShop.owner_name ?? "");
  const [shopName, setShopName] = useState(profileShop.name ?? "");
  const [phone, setPhone] = useState(profileShop.phone ?? "");
  const [whatsapp, setWhatsapp] = useState(profileShop.whatsapp_number ?? profileShop.phone ?? "");
  const [bio, setBio] = useState(profileShop.shop_bio ?? "");
  const [openingDate, setOpeningDate] = useState(profileShop.opening_date?.slice(0, 10) ?? (profileShop.opening_year ? `${profileShop.opening_year}-01-01` : ""));
  const [gst, setGst] = useState(profileShop.gst_no ?? "");
  const [emailDraft, setEmailDraft] = useState(sessionEmail);
  const [ownerPhoto, setOwnerPhoto] = useState(profileShop.owner_photo_url ?? "");
  const [shopPhoto, setShopPhoto] = useState(profileShop.shop_photo_url ?? "");
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>(profileShop.delivery_mode ?? (profileShop.free_delivery_min != null ? "free_conditional" : "paid_distance"));
  const [freeMin, setFreeMin] = useState(String(profileShop.free_delivery_min_order ?? profileShop.free_delivery_min ?? 200));
  const [freeRadius, setFreeRadius] = useState(String(profileShop.free_delivery_radius_km ?? 2));
  const [outsideFee, setOutsideFee] = useState(String(profileShop.outside_radius_fee ?? profileShop.delivery_fee ?? 20));
  const [distanceFee, setDistanceFee] = useState(String(profileShop.per_distance_fee ?? 10));
  const [distanceMeters, setDistanceMeters] = useState(String(profileShop.per_distance_meters ?? 200));
  const [distanceEnabled, setDistanceEnabled] = useState(profileShop.per_distance_enabled ?? false);
  const [deliveredCount, setDeliveredCount] = useState<number | null>(null);
  const [countError, setCountError] = useState<string | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [busy, setBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [emailBusy, setEmailBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copyMessage, setCopyMessage] = useState<string | null>(null);

  useEffect(() => {
    const refreshCount = async () => {
      const { count, error: requestError } = await getSupabase()
        .from("orders")
        .select("id", { count: "exact", head: true })
        .eq("shop_id", profileShop.id)
        .eq("status", "completed");
      if (requestError) {
        setCountError(supabaseDetails(requestError));
        setDeliveredCount(null);
      } else {
        setCountError(null);
        setDeliveredCount(count ?? 0);
      }
    };
    void refreshCount();
  }, [profileShop.id]);

  useEffect(() => {
    const update = () => setRemaining(cooldownRemaining(profileShop.profile_photo_updated_at, Date.now()));
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, [profileShop.profile_photo_updated_at]);

  const cooldownText = useMemo(() => {
    if (remaining <= 0) return "";
    const hoursLeft = Math.ceil(remaining / (60 * 60 * 1000));
    const days = Math.floor(hoursLeft / 24);
    const hours = hoursLeft % 24;
    if (language === "hi") {
      const parts = [];
      if (days) parts.push(`${days} दिन`);
      if (hours || !days) parts.push(`${hours} घंटे`);
      return `आप अगली बार प्रोफ़ाइल फ़ोटो ${parts.join(" ")} बाद बदल सकते हैं।`;
    }
    const parts = [];
    if (days) parts.push(`${days} day${days === 1 ? "" : "s"}`);
    if (hours || !days) parts.push(`${hours} hour${hours === 1 ? "" : "s"}`);
    return `You can change your profile photo again after ${parts.join(" ")}.`;
  }, [language, remaining]);

  async function upload(file: File | undefined, kind: "owner" | "shop") {
    if (!file) return;
    setError(null);
    setNotice(null);
    setPhotoBusy(true);
    try {
      const url = await uploadPhotoVersioned(file, profileShop.owner_id, kind);
      if (kind === "owner") setOwnerPhoto(url);
      else setShopPhoto(url);
      setNotice(t("Photo uploaded. Save your profile to publish the change.", "फ़ोटो अपलोड हो गई। बदलाव लागू करने के लिए प्रोफ़ाइल सेव करें।"));
    } catch (uploadError) {
      setError(`${t("Photo upload failed", "फ़ोटो अपलोड नहीं हुई")}: ${supabaseDetails(uploadError)}`);
    } finally {
      setPhotoBusy(false);
      if (ownerFileRef.current) ownerFileRef.current.value = "";
      if (shopFileRef.current) shopFileRef.current.value = "";
    }
  }

  async function requestEmailChange() {
    const nextEmail = emailDraft.trim();
    if (!nextEmail || nextEmail.toLowerCase() === sessionEmail.trim().toLowerCase()) {
      setNotice(t("Enter a different email address first.", "पहले कोई दूसरा ईमेल पता लिखें।"));
      return;
    }
    setEmailBusy(true);
    setError(null);
    setNotice(null);
    try {
      const { error: authError } = await getSupabase().auth.updateUser({ email: nextEmail });
      if (authError) throw authError;
      setNotice(t(
        `Verification requested for ${nextEmail}. Follow the confirmation link/code from your email; the new address will not be saved to your profile until it is verified. Reload this page after confirmation to sync the verified session email.`,
        `${nextEmail} के लिए पुष्टि का अनुरोध भेजा गया है। ईमेल में आए लिंक/कोड से पुष्टि करें; पुष्टि होने तक नया पता प्रोफ़ाइल में सेव नहीं होगा। पुष्टि के बाद प्रमाणित ईमेल सिंक करने के लिए यह पेज फिर से खोलें।`
      ));
    } catch (authError) {
      setError(`${t("Email update failed", "ईमेल अपडेट नहीं हुआ")}: ${supabaseDetails(authError)}`);
    } finally {
      setEmailBusy(false);
    }
  }

  function numeric(value: string, label: string): number | null {
    const trimmed = value.trim();
    if (!trimmed) {
      setError(t(`${label} is required.`, `${label} भरना ज़रूरी है।`));
      return null;
    }
    const result = Number(trimmed);
    if (!Number.isFinite(result) || result < 0) {
      setError(t(`${label} must be a non-negative number.`, `${label} शून्य या उससे बड़ी संख्या होनी चाहिए।`));
      return null;
    }
    return result;
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (ownerName.trim().length < 2 || shopName.trim().length < 2) {
      setError(t("Enter an owner name and shop name (at least 2 characters each).", "मालिक और दुकान का नाम कम से कम 2 अक्षरों में लिखें।"));
      return;
    }
    const phoneDigits = phone.replace(/\D/g, "");
    if (phoneDigits.length < 10) {
      setError(t("Enter a valid phone number.", "सही मोबाइल नंबर लिखें।"));
      return;
    }
    const minOrder = deliveryMode === "free_conditional" ? numeric(freeMin, "Minimum order") : null;
    if (deliveryMode === "free_conditional" && minOrder === null) return;
    const radius = deliveryMode === "free_conditional" ? numeric(freeRadius, "Free-delivery radius") : null;
    if (deliveryMode === "free_conditional" && radius === null) return;
    const outside = deliveryMode !== "pickup_only" ? numeric(outsideFee, "Delivery fee") : 0;
    if (deliveryMode !== "pickup_only" && outside === null) return;
    const slabRate = numeric(distanceFee, "Per-distance rate");
    if (slabRate === null) return;
    const slabMeters = numeric(distanceMeters, "Distance step");
    if (slabMeters === null || (distanceEnabled && slabMeters === 0)) {
      if (slabMeters === 0) setError(t("Distance step must be greater than zero when per-distance pricing is enabled.", "दूरी-आधारित शुल्क चालू होने पर दूरी का चरण शून्य से बड़ा होना चाहिए।"));
      return;
    }

    setBusy(true);
    const sb = getSupabase();
    const payload = {
      owner_name: ownerName.trim(),
      name: shopName.trim(),
      phone: phoneDigits.slice(-10),
      email: sessionEmail || null,
      whatsapp_number: whatsapp.replace(/\D/g, "").slice(-15) || phoneDigits.slice(-10),
      shop_bio: bio.trim() || null,
      opening_date: openingDate || null,
      opening_year: openingDate ? Number(openingDate.slice(0, 4)) : null,
      gst_no: gst.trim().toUpperCase() || null,
      owner_photo_url: ownerPhoto || null,
      shop_photo_url: shopPhoto || null,
      delivery_mode: deliveryMode,
      free_delivery_min_order: deliveryMode === "free_conditional" ? minOrder : null,
      free_delivery_radius_km: deliveryMode === "free_conditional" ? radius : null,
      outside_radius_fee: deliveryMode !== "pickup_only" ? outside : 0,
      per_distance_fee: slabRate,
      per_distance_meters: slabMeters,
      per_distance_enabled: deliveryMode === "paid_distance" && distanceEnabled,
      // Maintain the checked-in delivery fields for existing app views while the new
      // mode/radius columns become the source for the expanded delivery engine.
      free_delivery_min: deliveryMode === "free_conditional" ? minOrder : null,
      delivery_fee: deliveryMode === "pickup_only" ? 0 : (outside ?? 0),
      allows_pickup: deliveryMode === "pickup_only" ? true : profileShop.allows_pickup,
    };

    try {
      const { data, error: shopError } = await sb.from("shops").update(payload).eq("id", profileShop.id).select("*").single();
      if (shopError) throw shopError;
      if (!data) throw new Error("Supabase returned no updated shop row.");

      const { error: profileError } = await sb.from("profiles").upsert({
        id: profileShop.owner_id,
        role: "shop_owner",
        name: ownerName.trim(),
        phone: phoneDigits.slice(-10),
        // Keep the currently authenticated/session address only. emailDraft is a
        // pending request and must never be persisted before auth verification.
        email: sessionEmail || null,
      });
      if (profileError) {
        setError(`${t("Shop saved, but profile sync failed", "दुकान सेव हुई, लेकिन प्रोफ़ाइल सिंक नहीं हुई")}: ${supabaseDetails(profileError)}`);
      } else {
        setNotice(t("Profile saved.", "प्रोफ़ाइल सेव हो गई।"));
      }
      onShopSaved(data as Shop);
    } catch (saveError) {
      setError(`${t("Could not save profile", "प्रोफ़ाइल सेव नहीं हुई")}: ${supabaseDetails(saveError)}`);
    } finally {
      setBusy(false);
    }
  }

  async function copyOwnerCode() {
    const code = profileShop.owner_code;
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopyMessage(t("Owner ID copied.", "ओनर आईडी कॉपी हो गई।"));
    } catch (copyError) {
      setCopyMessage(`${t("Could not copy Owner ID", "ओनर आईडी कॉपी नहीं हुई")}: ${supabaseDetails(copyError)}`);
    }
  }

  const inputLabel = (text: string, id: string, child: React.ReactNode) => (
    <label htmlFor={id} className="block text-sm font-semibold text-slate-800">{text}{child}</label>
  );

  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-blue-800 p-4 text-white shadow-sm" aria-label={t("Shop profile summary", "दुकान प्रोफ़ाइल सारांश")}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-blue-100">{t("Delivered Orders", "डिलीवर किए गए ऑर्डर")}</p>
            <p className="mt-1 text-3xl font-extrabold" aria-live="polite">{deliveredCount === null ? "—" : deliveredCount}</p>
            {countError && <p role="status" className="mt-1 max-w-sm break-words text-xs text-blue-100">{t("Order count unavailable", "ऑर्डर संख्या उपलब्ध नहीं")}: {countError}</p>}
          </div>
          <div className="min-w-[130px] rounded-xl bg-white/10 p-3">
            <p className="text-xs text-blue-100">{t("Shop Status", "दुकान की स्थिति")}</p>
            <p className="mt-1 font-bold" role="status">{profileShop.is_open ? t("Open", "खुली है") : t("Closed", "बंद है")}</p>
            <Link href="/shop" className="mt-1 inline-block text-xs underline underline-offset-2">{t("Manage on dashboard", "डैशबोर्ड पर बदलें")}</Link>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/customer" className="rounded-lg bg-white px-3 py-2 text-sm font-bold text-blue-800">{t("Browse Marketplace", "मार्केटप्लेस देखें")}</Link>
          <Link href="/shop" className="rounded-lg border border-white/70 px-3 py-2 text-sm font-bold text-white">{t("Shop Dashboard", "दुकान डैशबोर्ड")}</Link>
        </div>
      </section>

      <section className={sectionClass} aria-labelledby="owner-id-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="owner-id-heading" className="font-bold">{t("Owner ID", "ओनर आईडी")}</h2>
            <p className="mt-1 text-xs text-slate-600">{t("Your read-only shop owner identifier.", "आपकी केवल-पढ़ने योग्य दुकान मालिक पहचान।")}</p>
          </div>
          <div className="flex items-center gap-2">
            <output className="rounded-lg bg-slate-100 px-3 py-2 font-mono text-sm font-bold tracking-wide" aria-label={t("Owner ID value", "ओनर आईडी")}>{profileShop.owner_code || t("Not assigned yet", "अभी नहीं मिला")}</output>
            <button type="button" onClick={() => void copyOwnerCode()} disabled={!profileShop.owner_code} className="min-h-11 rounded-lg border-2 border-blue-700 px-3 text-sm font-semibold text-blue-800 disabled:cursor-not-allowed disabled:opacity-50">{t("Copy", "कॉपी")}</button>
          </div>
        </div>
        {copyMessage && <p role="status" className="text-sm text-slate-700">{copyMessage}</p>}
      </section>

      <form onSubmit={(event) => void save(event)} className="space-y-4" noValidate>
        <section className={sectionClass} aria-labelledby="profile-fields-heading">
          <h2 id="profile-fields-heading" className="text-lg font-bold">{t("Profile details", "प्रोफ़ाइल जानकारी")}</h2>
          {inputLabel(t("Owner name", "मालिक का नाम"), "owner-name", <input id="owner-name" autoComplete="name" required className={fieldClass} value={ownerName} onChange={(e) => setOwnerName(e.target.value)} />)}
          {inputLabel(t("Shop name", "दुकान का नाम"), "shop-name", <input id="shop-name" autoComplete="organization" required className={fieldClass} value={shopName} onChange={(e) => setShopName(e.target.value)} />)}
          {inputLabel(t("Phone number", "फ़ोन नंबर"), "shop-phone", <input id="shop-phone" type="tel" autoComplete="tel" inputMode="tel" className={fieldClass} value={phone} onChange={(e) => setPhone(e.target.value)} />)}
          {inputLabel(t("WhatsApp number", "WhatsApp नंबर"), "whatsapp-number", <input id="whatsapp-number" type="tel" inputMode="tel" className={fieldClass} value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} />)}
          {inputLabel(t("Shop bio / description", "दुकान का परिचय"), "shop-bio", <textarea id="shop-bio" rows={3} maxLength={500} className={fieldClass} value={bio} onChange={(e) => setBio(e.target.value)} />)}
          {inputLabel(t("Shop opening date", "दुकान शुरू होने की तारीख"), "opening-date", <input id="opening-date" type="date" className={fieldClass} value={openingDate} onChange={(e) => setOpeningDate(e.target.value)} />)}
          {inputLabel(t("GST number (optional)", "GST नंबर (वैकल्पिक)"), "gst-number", <input id="gst-number" autoCapitalize="characters" maxLength={15} className={fieldClass} value={gst} onChange={(e) => setGst(e.target.value.toUpperCase())} />)}

          <div className="space-y-2 rounded-xl bg-slate-50 p-3">
            <label htmlFor="profile-email" className="block text-sm font-semibold">{t("Email address", "ईमेल पता")}</label>
            <input id="profile-email" type="email" autoComplete="email" className={fieldClass} value={emailDraft} onChange={(e) => setEmailDraft(e.target.value)} />
            <p className="text-xs leading-5 text-slate-600">{t("A changed email needs confirmation. It is not copied to your shop/profile until the authenticated email has been verified.", "बदले हुए ईमेल की पुष्टि ज़रूरी है। प्रमाणित होने तक इसे दुकान/प्रोफ़ाइल में सेव नहीं किया जाएगा।")}</p>
            <button type="button" onClick={() => void requestEmailChange()} disabled={emailBusy || !emailDraft.trim()} className="min-h-11 rounded-xl border-2 border-blue-700 px-4 py-2 font-semibold text-blue-800 disabled:opacity-50">
              {emailBusy ? t("Requesting…", "अनुरोध भेज रहे हैं…") : t("Request email verification", "ईमेल पुष्टि का अनुरोध करें")}
            </button>
          </div>
        </section>

        <section className={sectionClass} aria-labelledby="photos-heading">
          <div>
            <h2 id="photos-heading" className="text-lg font-bold">{t("Shop photos", "दुकान की फ़ोटो")}</h2>
            <p className="mt-1 text-xs leading-5 text-slate-600">{t("Owner photo changes are limited by the 72-hour database cooldown. The database sets the cooldown timestamp automatically.", "मालिक की फ़ोटो 72 घंटे में एक बार बदली जा सकती है। कूलडाउन का समय डेटाबेस अपने-आप रखता है।")}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <span className="block text-sm font-semibold">{t("Owner profile photo", "मालिक की प्रोफ़ाइल फ़ोटो")}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {ownerPhoto ? <img src={ownerPhoto} alt={t("Owner profile photo preview", "मालिक की प्रोफ़ाइल फ़ोटो का पूर्वावलोकन")} className="h-28 w-28 rounded-full border object-cover" /> : <div className="flex h-28 w-28 items-center justify-center rounded-full bg-slate-100 text-3xl" aria-hidden="true">👤</div>}
              <input ref={ownerFileRef} id="owner-photo-file" type="file" accept="image/*" capture="user" className="sr-only" aria-label={t("Choose owner profile photo", "मालिक की प्रोफ़ाइल फ़ोटो चुनें")} disabled={photoBusy || remaining > 0} onChange={(e) => void upload(e.target.files?.[0], "owner")} />
              <button type="button" onClick={() => ownerFileRef.current?.click()} disabled={photoBusy || remaining > 0} className="min-h-11 rounded-xl border-2 border-blue-700 px-3 py-2 text-sm font-semibold text-blue-800 disabled:cursor-not-allowed disabled:opacity-50">
                {photoBusy ? t("Uploading…", "अपलोड हो रहा है…") : t("Change owner photo", "मालिक की फ़ोटो बदलें")}
              </button>
              {remaining > 0 && <p role="status" className="text-xs font-medium text-amber-800">{cooldownText}</p>}
            </div>
            <div className="space-y-2">
              <span className="block text-sm font-semibold">{t("Shop photo", "दुकान की फ़ोटो")}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {shopPhoto ? <img src={shopPhoto} alt={t("Shop photo preview", "दुकान की फ़ोटो का पूर्वावलोकन")} className="h-28 w-28 rounded-xl border object-cover" /> : <div className="flex h-28 w-28 items-center justify-center rounded-xl bg-slate-100 text-3xl" aria-hidden="true">🏪</div>}
              <input ref={shopFileRef} id="shop-photo-file" type="file" accept="image/*" className="sr-only" aria-label={t("Choose shop photo", "दुकान की फ़ोटो चुनें")} disabled={photoBusy} onChange={(e) => void upload(e.target.files?.[0], "shop")} />
              <button type="button" onClick={() => shopFileRef.current?.click()} disabled={photoBusy} className="min-h-11 rounded-xl border-2 border-blue-700 px-3 py-2 text-sm font-semibold text-blue-800 disabled:opacity-50">{t("Change shop photo", "दुकान की फ़ोटो बदलें")}</button>
            </div>
          </div>
        </section>

        <Link href="/shop/items" className="flex min-h-20 items-center justify-between rounded-2xl border-2 border-blue-700 bg-white p-4 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <span><strong className="block text-base">{t("My Product Listing", "मेरी सामान सूची")}</strong><span className="mt-1 block text-sm text-slate-600">{t("Add, edit, remove, and update stock for your products.", "अपने सामान जोड़ें, बदलें, हटाएँ और स्टॉक अपडेट करें।")}</span></span>
          <span aria-hidden="true" className="ml-3 text-2xl text-blue-800">→</span>
        </Link>

        <section className={sectionClass} aria-labelledby="delivery-heading">
          <div>
            <h2 id="delivery-heading" className="text-lg font-bold">{t("Delivery method & charges", "डिलीवरी तरीका और शुल्क")}</h2>
            <p className="mt-1 text-xs text-slate-600">{t("Choose a simple delivery mode, then adjust its numeric rules.", "डिलीवरी का तरीका चुनें, फिर उसके नियमों में बदलाव करें।")}</p>
          </div>
          <div className="grid gap-2">
            {([
              ["pickup_only", t("No Delivery — Self-Pickup Only", "डिलीवरी नहीं — केवल दुकान से लें")],
              ["free_conditional", t("Free Delivery with Conditions", "शर्तों पर मुफ़्त डिलीवरी")],
              ["paid_distance", t("Paid / Distance-Based Delivery", "सशुल्क / दूरी के अनुसार डिलीवरी")],
            ] as [DeliveryMode, string][]).map(([mode, label]) => (
              <button key={mode} type="button" aria-pressed={deliveryMode === mode} onClick={() => setDeliveryMode(mode)} className={`min-h-12 rounded-xl border-2 px-3 py-2 text-left text-sm font-semibold ${deliveryMode === mode ? "border-blue-700 bg-blue-50 text-blue-900" : "border-slate-300 bg-white text-slate-800"}`}>
                {deliveryMode === mode ? "✓ " : ""}{label}
              </button>
            ))}
          </div>

          {deliveryMode === "free_conditional" && <div className="space-y-3 rounded-xl bg-green-50 p-3">
            <fieldset>
              <legend className="text-sm font-semibold">{t("Free delivery from order total", "इस ऑर्डर राशि से मुफ़्त डिलीवरी")}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {[200, 300].map((amount) => <button key={amount} type="button" aria-pressed={freeMin === String(amount)} onClick={() => setFreeMin(String(amount))} className={`min-h-10 rounded-lg border px-3 py-2 text-sm font-semibold ${freeMin === String(amount) ? "border-green-700 bg-green-100" : "border-slate-300 bg-white"}`}>{t(`Free delivery above ₹${amount}`, `₹${amount} से ऊपर मुफ़्त डिलीवरी`)}</button>)}
              </div>
            </fieldset>
            <label htmlFor="free-min" className="block text-sm font-semibold">{t("Custom minimum order (₹)", "कस्टम न्यूनतम ऑर्डर (₹)")}<input id="free-min" type="number" min="0" step="1" inputMode="decimal" className={fieldClass} value={freeMin} onChange={(e) => setFreeMin(e.target.value)} /></label>
            <label htmlFor="free-radius" className="block text-sm font-semibold">{t("Free delivery radius (km)", "मुफ़्त डिलीवरी की दूरी (किमी)")}<input id="free-radius" type="number" min="0" step="0.1" inputMode="decimal" className={fieldClass} value={freeRadius} onChange={(e) => setFreeRadius(e.target.value)} /></label>
            <label htmlFor="outside-fee" className="block text-sm font-semibold">{t("Charge outside free-delivery radius (₹)", "मुफ़्त दूरी से बाहर डिलीवरी शुल्क (₹)")}<input id="outside-fee" type="number" min="0" step="1" inputMode="decimal" className={fieldClass} value={outsideFee} onChange={(e) => setOutsideFee(e.target.value)} /></label>
          </div>}

          {deliveryMode === "paid_distance" && <div className="space-y-3 rounded-xl bg-amber-50 p-3">
            <label htmlFor="distance-fee" className="block text-sm font-semibold">{t("Delivery rate per distance step (₹)", "हर दूरी चरण का डिलीवरी शुल्क (₹)")}<input id="distance-fee" type="number" min="0" step="1" inputMode="decimal" className={fieldClass} value={distanceFee} onChange={(e) => setDistanceFee(e.target.value)} /></label>
            <label htmlFor="distance-meters" className="block text-sm font-semibold">{t("Distance step (meters)", "दूरी का चरण (मीटर)")}<input id="distance-meters" type="number" min="1" step="1" inputMode="numeric" className={fieldClass} value={distanceMeters} onChange={(e) => setDistanceMeters(e.target.value)} /></label>
            <label className="flex min-h-12 items-center justify-between gap-4 rounded-lg border border-amber-200 bg-white p-3 text-sm font-semibold" htmlFor="distance-enabled">
              <span>{t("Apply per-distance charge", "दूरी के अनुसार शुल्क लागू करें")}</span>
              <input id="distance-enabled" type="checkbox" className="h-5 w-5 accent-blue-700" checked={distanceEnabled} onChange={(e) => setDistanceEnabled(e.target.checked)} />
            </label>
            <label htmlFor="paid-base-fee" className="block text-sm font-semibold">{t("Outside-radius / base delivery charge (₹)", "बाहरी दूरी / आधार डिलीवरी शुल्क (₹)")}<input id="paid-base-fee" type="number" min="0" step="1" inputMode="decimal" className={fieldClass} value={outsideFee} onChange={(e) => setOutsideFee(e.target.value)} /></label>
          </div>}
          {deliveryMode === "pickup_only" && <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700">{t("Customers can collect orders from your shop; delivery is turned off.", "ग्राहक दुकान से सामान ले सकते हैं; डिलीवरी बंद रहेगी।")}</p>}
        </section>

        {error && <p role="alert" className="break-words rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-800">{error}</p>}
        {notice && <p role="status" aria-live="polite" className="break-words rounded-xl border border-green-200 bg-green-50 p-3 text-sm font-medium text-green-800">{notice}</p>}
        <button type="submit" disabled={busy || photoBusy} className="min-h-12 w-full rounded-xl bg-blue-700 px-4 py-3 font-bold text-white shadow-sm disabled:cursor-not-allowed disabled:bg-blue-300">
          {busy ? t("Saving…", "सेव हो रहा है…") : t("Save profile & delivery settings", "प्रोफ़ाइल और डिलीवरी सेटिंग सेव करें")}
        </button>
      </form>

    </div>
  );
}
