"use client";

import { useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { useHyperlocalGPS, type HyperlocalGPSState } from "@/hooks/useHyperlocalGPS";
import { isValidCoords } from "@/lib/geo";
import { uploadPhoto } from "@/lib/image";
import { SHOP_CATEGORIES, SERVICE_CATEGORIES, categoryLabel, isServiceCategory } from "@/lib/categories";
import { useLanguage } from "@/components/LanguageProvider";
import type { Shop } from "@/lib/types";

interface Props {
  userId: string;
  email: string;
  initial?: Shop | null;
  initialCategory?: string;
  gps?: HyperlocalGPSState;
  submitLabel: string;
  onDone: (shop: Shop) => void;
}

const input = "mt-1 w-full rounded-xl border-2 border-gray-300 px-4 py-3 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100";

function formatCoordinates(coords: { lat: number; lng: number }) {
  const lat = `${Math.abs(coords.lat).toFixed(4)}° ${coords.lat >= 0 ? "N" : "S"}`;
  const lng = `${Math.abs(coords.lng).toFixed(4)}° ${coords.lng >= 0 ? "E" : "W"}`;
  return `${lat}, ${lng}`;
}

export default function ShopForm({ userId, email, initial, initialCategory, gps: sharedGPS, submitLabel, onDone }: Props) {
  const { language, t } = useLanguage();
  const ownGPS = useHyperlocalGPS({ auto: !sharedGPS });
  const gps = sharedGPS ?? ownGPS;
  const [step, setStep] = useState<1 | 2>(1);
  const [ownerName, setOwnerName] = useState(initial?.owner_name ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [shopName, setShopName] = useState(initial?.name ?? "");
  const [pincode, setPincode] = useState(initial?.pincode ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const initialCoords = initial?.lat != null && initial?.lng != null && isValidCoords({ lat: initial.lat, lng: initial.lng })
    ? { lat: initial.lat, lng: initial.lng }
    : null;
  const gpsCacheFresh = gps.timestamp != null && Date.now() - gps.timestamp >= 0 && Date.now() - gps.timestamp <= 15 * 60 * 1000;
  const coords = gps.coords && gpsCacheFresh ? gps.coords : initialCoords;
  const [year, setYear] = useState(initial?.opening_year ? String(initial.opening_year) : "");
  const [gst, setGst] = useState(initial?.gst_no ?? "");
  const [ownerPhoto, setOwnerPhoto] = useState<string | null>(initial?.owner_photo_url ?? null);
  const [shopPhoto, setShopPhoto] = useState<string | null>(initial?.shop_photo_url ?? null);
  const [cats, setCats] = useState<string[]>(initial?.categories?.length ? initial.categories : initialCategory ? [initialCategory] : []);
  const [exp, setExp] = useState(initial?.experience_years != null ? String(initial.experience_years) : "");
  const [spec, setSpec] = useState(initial?.specialization ?? "");
  const [price, setPrice] = useState(initial?.service_price != null ? String(initial.service_price) : "");
  const [priceUnit, setPriceUnit] = useState(initial?.service_price_unit ?? "visit");
  const [freeMin, setFreeMin] = useState(initial?.free_delivery_min != null ? String(initial.free_delivery_min) : "");
  const [fee, setFee] = useState(String(initial?.delivery_fee ?? 20));
  const [pickup, setPickup] = useState(initial?.allows_pickup ?? true);
  const [mins, setMins] = useState(String(initial?.delivery_minutes ?? 30));
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [upBusy, setUpBusy] = useState(false);

  const hasService = cats.some(isServiceCategory);
  const hasShop = cats.some((category) => !isServiceCategory(category));
  const toggle = (id: string) => setCats((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));

  async function detect() {
    setErr(null);
    await gps.retry();
  }

  async function pick(file: File | undefined, kind: "owner" | "shop") {
    if (!file) return;
    setUpBusy(true);
    setErr(null);
    try {
      const url = await uploadPhoto(file, userId, kind);
      if (kind === "owner") setOwnerPhoto(url);
      else setShopPhoto(url);
    } catch {
      setErr(t("Photo upload failed. Please try again.", "फ़ोटो अपलोड नहीं हुई। कृपया फिर से कोशिश करें।"));
    } finally {
      setUpBusy(false);
    }
  }

  function next() {
    setErr(null);
    if (ownerName.trim().length < 2) return setErr(t("Enter the owner or provider name.", "मालिक या सेवा प्रदाता का नाम लिखें।"));
    if (!/^[6-9]\d{9}$/.test(phone)) return setErr(t("Enter a valid 10-digit mobile number.", "सही 10 अंकों का मोबाइल नंबर लिखें।"));
    if (shopName.trim().length < 2) return setErr(t("Enter the shop or service name.", "दुकान या सेवा का नाम लिखें।"));
    if (!/^\d{6}$/.test(pincode)) return setErr(t("Enter a valid 6-digit PIN code.", "सही 6 अंकों का पिन कोड लिखें।"));
    if (!isValidCoords(coords)) return setErr(t("A valid GPS location is required. Capture or refresh your location to continue.", "सही जीपीएस स्थान ज़रूरी है। आगे बढ़ने के लिए स्थान लें या अपडेट करें।"));
    if (address.trim().length < 5) return setErr(t("Enter your full address.", "अपना पूरा पता लिखें।"));
    if (!ownerPhoto) return setErr(t("Add a clear owner photo to continue.", "आगे बढ़ने के लिए मालिक की साफ़ फ़ोटो जोड़ें।"));
    if (year && !/^(19|20)\d{2}$/.test(year)) return setErr(t("Enter a valid opening year.", "दुकान शुरू होने का सही साल लिखें।"));
    setStep(2);
  }

  async function save() {
    setErr(null);
    if (cats.length === 0) return setErr(t("Select at least one shop or service category.", "कम से कम एक दुकान या सेवा श्रेणी चुनें।"));
    if (hasService && (exp === "" || Number(exp) < 0 || Number(exp) > 70)) return setErr(t("Enter your experience in years.", "अपने अनुभव के साल लिखें।"));
    if (!isValidCoords(coords)) return setErr(t("A valid GPS location is required before saving.", "सेव करने से पहले सही जीपीएस स्थान ज़रूरी है।"));

    setBusy(true);
    const payload = {
      owner_id: userId,
      owner_name: ownerName.trim(),
      name: shopName.trim(),
      phone,
      email,
      pincode,
      address: address.trim(),
      lat: coords.lat,
      lng: coords.lng,
      opening_year: year ? Number(year) : null,
      gst_no: gst.trim() || null,
      owner_photo_url: ownerPhoto,
      shop_photo_url: shopPhoto,
      categories: cats,
      experience_years: hasService ? Number(exp) : null,
      specialization: hasService ? spec.trim() || null : null,
      service_price: hasService && price !== "" ? Number(price) : null,
      service_price_unit: hasService ? priceUnit : "visit",
      free_delivery_min: hasShop && freeMin !== "" ? Number(freeMin) : null,
      delivery_fee: hasShop ? Number(fee || 0) : 0,
      allows_pickup: pickup,
      delivery_minutes: Number(mins || 30),
    };

    try {
      const sb = getSupabase();
      const { data, error } = await sb.from("shops").upsert(payload, { onConflict: "owner_id" }).select("*").single();
      if (error || !data) {
        setErr(t("Could not save your listing. Please try again.", "आपकी सूची सेव नहीं हुई। कृपया फिर से कोशिश करें।"));
        return;
      }
      await sb.from("profiles").upsert({
        id: userId,
        role: "shop_owner",
        name: ownerName.trim(),
        phone,
        email,
        pincode,
        address: address.trim(),
        lat: coords.lat,
        lng: coords.lng,
      });
      onDone(data as Shop);
    } catch {
      setErr(t("Could not save your listing. Check your connection and try again.", "आपकी सूची सेव नहीं हुई। इंटरनेट जाँचकर फिर कोशिश करें।"));
    } finally {
      setBusy(false);
    }
  }

  const Photo = ({ label, url, kind, required }: { label: string; url: string | null; kind: "owner" | "shop"; required?: boolean }) => (
    <label className="flex flex-1 cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-blue-400 p-3 text-center text-xs font-semibold focus-within:ring-2 focus-within:ring-blue-300">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt={label} className="h-20 w-20 rounded-full object-cover" /> : <span className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-50 text-3xl" aria-hidden="true">📷</span>}
      <span className="mt-2">{label}{required ? " *" : ""}</span>
      <input type="file" accept="image/*" capture={kind === "owner" ? "user" : undefined} className="sr-only" onChange={(event) => void pick(event.target.files?.[0], kind)} />
    </label>
  );

  return (
    <div className="space-y-4">
      <p className="text-xs font-extrabold text-blue-700">{t(`Step ${step} of 2`, `चरण ${step} / 2`)}</p>

      {step === 1 && (
        <>
          <label className="block text-sm font-bold">{t("Owner / Provider Name *", "मालिक / सेवा प्रदाता का नाम *")}
            <input className={input} value={ownerName} autoComplete="name" onChange={(event) => setOwnerName(event.target.value)} />
          </label>
          <label className="block text-sm font-bold">{t("Mobile Number *", "मोबाइल नंबर *")}
            <span className="ml-1 font-normal text-gray-500">{t("Customers can call or message you.", "ग्राहक आपको कॉल या संदेश कर सकते हैं।")}</span>
            <input className={input} value={phone} inputMode="numeric" maxLength={10} autoComplete="tel-national" onChange={(event) => setPhone(event.target.value.replace(/\D/g, "").slice(0, 10))} />
          </label>
          <label className="block text-sm font-bold">{t("Shop / Service Name *", "दुकान / सेवा का नाम *")}
            <input className={input} value={shopName} onChange={(event) => setShopName(event.target.value)} />
          </label>
          <label className="block text-sm font-bold">{t("Email ID", "ईमेल आईडी")}
            <input className={`${input} bg-gray-100`} value={email} readOnly />
          </label>
          <label className="block text-sm font-bold">{t("Pincode *", "पिन कोड *")}
            <input className={input} value={pincode} inputMode="numeric" maxLength={6} autoComplete="postal-code" onChange={(event) => setPincode(event.target.value.replace(/\D/g, "").slice(0, 6))} />
          </label>

          <div className={`rounded-2xl border-2 p-3 ${isValidCoords(coords) ? "border-emerald-300 bg-emerald-50" : "border-blue-200 bg-blue-50/50"}`}>
            <button type="button" onClick={() => void detect()} disabled={gps.loading} className={`flex w-full items-center justify-center gap-2 rounded-xl border-2 px-3 py-3 text-sm font-extrabold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 disabled:cursor-wait disabled:opacity-70 ${isValidCoords(coords) ? "border-emerald-300 bg-emerald-100 text-emerald-900" : "border-blue-600 bg-white text-blue-800 hover:bg-blue-50"}`}>
              {gps.loading ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-300 border-t-blue-700" aria-hidden="true" />{t("Detecting GPS Location…", "जीपीएस स्थान खोजा जा रहा है…")}</> : isValidCoords(coords) ? <>{t("GPS Location Verified ✓", "जीपीएस स्थान सत्यापित ✓")}<span className="text-xs underline">{t("Refresh", "अपडेट करें")}</span></> : t("📍 Capture GPS Location *", "📍 जीपीएस स्थान लें *")}
            </button>
            {isValidCoords(coords) && <p className="mt-2 text-center text-xs font-bold text-emerald-800">{formatCoordinates(coords)}</p>}
            {!isValidCoords(coords) && gps.errorCode === 1 && (
              <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950" role="alert">
                <p className="font-extrabold">{t("Location access is blocked in your browser.", "आपके ब्राउज़र में स्थान की अनुमति बंद है।")}</p>
                <p className="mt-1">{t("Tap the Lock/Settings icon in the top address bar → Permissions → Location → Allow, then tap Retry GPS.", "ऊपर पता-पट्टी में ताला/सेटिंग चिह्न → अनुमतियाँ → स्थान → अनुमति दें, फिर जीपीएस पुनः प्रयास करें।")}</p>
                <button type="button" onClick={() => void detect()} disabled={gps.loading} className="mt-2 rounded-lg bg-amber-700 px-3 py-2 font-bold text-white">{t("Retry GPS", "जीपीएस फिर से आज़माएं")}</button>
              </div>
            )}
            {!isValidCoords(coords) && gps.error && gps.errorCode !== 1 && <p className="mt-2 text-center text-xs font-semibold text-amber-800" role="status">{gps.error}</p>}
          </div>

          <label className="block text-sm font-bold">{t("Full Address *", "पूरा पता *")}
            <textarea className={input} rows={2} value={address} onChange={(event) => setAddress(event.target.value)} />
          </label>
          <label className="block text-sm font-bold">{t("Opening Year", "शुरू होने का साल")}
            <input className={input} value={year} inputMode="numeric" maxLength={4} placeholder="2015" onChange={(event) => setYear(event.target.value.replace(/\D/g, "").slice(0, 4))} />
          </label>
          <label className="block text-sm font-bold">{t("GST No. (Optional)", "जीएसटी नंबर (वैकल्पिक)")}
            <input className={input} value={gst} maxLength={15} onChange={(event) => setGst(event.target.value.toUpperCase())} />
          </label>
          <div className="flex gap-3">
            <Photo label={t("Owner Photo", "मालिक की फ़ोटो")} url={ownerPhoto} kind="owner" required />
            <Photo label={t("Shop Photo", "दुकान की फ़ोटो")} url={shopPhoto} kind="shop" />
          </div>
          <p className="text-xs text-gray-500">{t("Photos are public and automatically compressed.", "फ़ोटो सार्वजनिक होंगी और अपने-आप संकुचित की जाएंगी।")}</p>
          {err && <p role="alert" className="text-sm font-semibold text-red-700">{err}</p>}
          <button type="button" onClick={next} disabled={upBusy || gps.loading} className="w-full rounded-xl bg-blue-700 py-3.5 font-extrabold text-white transition hover:bg-blue-800 disabled:bg-blue-300">{upBusy ? t("Uploading…", "अपलोड हो रहा है…") : t("Next →", "आगे →")}</button>
        </>
      )}

      {step === 2 && (
        <>
          <h2 className="text-lg font-extrabold">{t("Shop / Service Category *", "दुकान / सेवा श्रेणी *")}</h2>
          <fieldset className="rounded-2xl border border-slate-200 p-3">
            <legend className="px-1 text-sm font-extrabold text-blue-900">{t("Shops", "दुकानें")}</legend>
            <div className="grid gap-1 sm:grid-cols-2">{SHOP_CATEGORIES.map((category) => <label key={category.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-blue-50"><input type="checkbox" className="h-5 w-5 accent-blue-700" checked={cats.includes(category.id)} onChange={() => toggle(category.id)} />{categoryLabel(category.id, language)}</label>)}</div>
          </fieldset>
          <fieldset className="rounded-2xl border border-slate-200 p-3">
            <legend className="px-1 text-sm font-extrabold text-blue-900">{t("Services and Workers", "सेवाएं और कामगार")}</legend>
            <div className="grid gap-1 sm:grid-cols-2">{SERVICE_CATEGORIES.map((category) => <label key={category.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-blue-50"><input type="checkbox" className="h-5 w-5 accent-blue-700" checked={cats.includes(category.id)} onChange={() => toggle(category.id)} />{categoryLabel(category.id, language)}</label>)}</div>
          </fieldset>

          {hasService && (
            <div className="space-y-3 rounded-2xl bg-amber-50 p-3">
              <b>{t("Service Details", "सेवा का विवरण")}</b>
              <label className="block text-sm font-bold">{t("Work Experience in Years *", "काम का अनुभव (साल) *")}
                <input className={input} value={exp} inputMode="numeric" maxLength={2} onChange={(event) => setExp(event.target.value.replace(/\D/g, "").slice(0, 2))} />
              </label>
              <label className="block text-sm font-bold">{t("Specialization / Skill", "विशेष कौशल")}
                <input className={input} value={spec} placeholder={t("Example: Inverter AC, dance, maths", "उदाहरण: इन्वर्टर एसी, नृत्य, गणित")} onChange={(event) => setSpec(event.target.value)} />
              </label>
              <div className="flex gap-2">
                <label className="flex-1 text-sm font-bold">{t("Service Price (₹)", "सेवा शुल्क (₹)")}
                  <input className={input} value={price} inputMode="numeric" onChange={(event) => setPrice(event.target.value.replace(/\D/g, ""))} />
                </label>
                <label className="flex-1 text-sm font-bold">{t("Per", "प्रति")}
                  <select className={input} value={priceUnit} onChange={(event) => setPriceUnit(event.target.value)}>
                    <option value="visit">{t("Visit", "भेंट")}</option><option value="hour">{t("Hour", "घंटा")}</option><option value="day">{t("Day", "दिन")}</option><option value="month">{t("Month", "महीना")}</option>
                  </select>
                </label>
              </div>
            </div>
          )}

          {hasShop && (
            <div className="space-y-3 rounded-2xl bg-green-50 p-3">
              <b>{t("Delivery Rules", "डिलीवरी के नियम")}</b>
              <label className="block text-sm font-bold">{t("Free Delivery Above (₹)", "इससे अधिक पर निःशुल्क डिलीवरी (₹)")}
                <input className={input} value={freeMin} inputMode="numeric" placeholder={t("Leave blank for no free-delivery minimum", "निःशुल्क डिलीवरी सीमा न हो तो खाली छोड़ें")} onChange={(event) => setFreeMin(event.target.value.replace(/\D/g, ""))} />
              </label>
              <label className="block text-sm font-bold">{t("Delivery Fee Below That (₹)", "इससे कम ऑर्डर पर डिलीवरी शुल्क (₹)")}
                <input className={input} value={fee} inputMode="numeric" onChange={(event) => setFee(event.target.value.replace(/\D/g, ""))} />
              </label>
              <label className="block text-sm font-bold">{t("Estimated Delivery Time (minutes)", "अनुमानित डिलीवरी समय (मिनट)")}
                <input className={input} value={mins} inputMode="numeric" onChange={(event) => setMins(event.target.value.replace(/\D/g, ""))} />
              </label>
              <label className="flex items-center gap-3 text-sm font-bold">
                <input type="checkbox" className="h-5 w-5 accent-blue-700" checked={pickup} onChange={(event) => setPickup(event.target.checked)} />{t("Allow self-pickup", "खुद आकर सामान लेने की सुविधा")}
              </label>
            </div>
          )}

          {err && <p role="alert" className="text-sm font-semibold text-red-700">{err}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => setStep(1)} className="rounded-xl border-2 border-gray-300 px-4 py-3 font-bold">{t("← Back", "← वापस")}</button>
            <button type="button" onClick={() => void save()} disabled={busy} className="flex-1 rounded-xl bg-blue-700 py-3.5 font-extrabold text-white disabled:bg-blue-300">{busy ? t("Saving…", "सेव हो रहा है…") : submitLabel}</button>
          </div>
        </>
      )}
    </div>
  );
}
