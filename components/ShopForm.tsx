"use client";
import { useLanguage } from "./LanguageProvider";
import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { getSupabase } from "@/lib/supabase";
import { isValidCoords, requestPosition, type Coords } from "@/lib/geo";
import { uploadPhoto } from "@/lib/image";
import { SHOP_CATEGORIES, SERVICE_CATEGORIES, isServiceCategory } from "@/lib/categories";
import type { Shop } from "@/lib/types";

interface Props {
  userId: string;
  email: string;
  initial?: Shop | null;
  submitLabel: string;
  onDone: (shop: Shop) => void;
}

const input = "mt-1 w-full rounded-xl border-2 border-gray-300 px-4 py-3 outline-none focus:border-blue-600";
const DEFAULT_SHOP_COORDS: Coords = { lat: 26.1542, lng: 85.8918 };
type LocationStatus = "locating" | "found" | "unavailable" | "manual" | "saved";

function formatShopSaveError(error: { code?: string; message?: string } | null, language: "en" | "hi") {
  const detail = (error?.message || "Supabase returned no saved shop row.").replace(/\s+/g, " ").slice(0, 240);
  const reason = error?.code ? `${error.code}: ${detail}` : detail;
  return language === "hi"
    ? `सेव नहीं हुआ। फिर कोशिश करें। (${reason})`
    : `Could not save. Try again. (${reason})`;
}

const ShopLocationMap = dynamic(() => import("./ShopLocationMap"), {
  ssr: false,
  loading: () => <div className="flex h-[250px] items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-sm text-gray-600">Loading map…</div>,
});

export default function ShopForm({ userId, email, initial, submitLabel, onDone }: Props) {
  const { language, bi } = useLanguage();
  const savedCoords = initial?.lat != null && initial?.lng != null ? { lat: initial.lat, lng: initial.lng } : null;
  const hasSavedCoords = savedCoords !== null && isValidCoords(savedCoords);
  const [step, setStep] = useState<1 | 2>(1);
  const [ownerName, setOwnerName] = useState(initial?.owner_name ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [shopName, setShopName] = useState(initial?.name ?? "");
  const [pincode, setPincode] = useState(initial?.pincode ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [coords, setCoords] = useState<Coords>(
    savedCoords && isValidCoords(savedCoords) ? savedCoords : DEFAULT_SHOP_COORDS
  );
  const [year, setYear] = useState(initial?.opening_year ? String(initial.opening_year) : "");
  const [gst, setGst] = useState(initial?.gst_no ?? "");
  const [ownerPhoto, setOwnerPhoto] = useState<string | null>(initial?.owner_photo_url ?? null);
  const [shopPhoto, setShopPhoto] = useState<string | null>(initial?.shop_photo_url ?? null);
  const [cats, setCats] = useState<string[]>(initial?.categories ?? []);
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
  const [gpsBusy, setGpsBusy] = useState(false);
  const [upBusy, setUpBusy] = useState(false);
  const [locationStatus, setLocationStatus] = useState<LocationStatus>(hasSavedCoords ? "saved" : "locating");
  const pinWasMoved = useRef(false);

  const hasService = cats.some(isServiceCategory);
  const hasShop = cats.some((c) => !isServiceCategory(c));

  const locationStatusText: Record<LocationStatus, string> = language === "hi"
    ? {
        locating: "लोकेशन खोज रहे हैं। आप अभी पिन खिसका सकते हैं।",
        found: "लोकेशन मिल गई। सटीक दुकान की जगह के लिए पिन ठीक करें।",
        unavailable: "लोकेशन नहीं मिल सकी। पिन खिसकाएँ या पिनकोड और पूरा पता देकर आगे बढ़ें।",
        manual: "दुकान की जगह मैप पिन से चुनी गई है।",
        saved: "पहले से सेव लोकेशन लोड हुई। ज़रूरत हो तो पिन खिसकाएँ।",
      }
    : {
        locating: "Finding your location. You can move the pin while the map is ready.",
        found: "Location found. Move the pin to fine-tune your shop location.",
        unavailable: "Location was not detected. Move the pin, or continue with Pincode and Full Address.",
        manual: "Shop location selected from the map pin.",
        saved: "Saved location loaded. Move the pin to adjust it.",
      };

  const toggle = (id: string) => setCats((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

  const detect = useCallback(async (userRetry = false) => {
    if (userRetry) pinWasMoved.current = false;
    setGpsBusy(true);
    setLocationStatus("locating");
    try {
      const c = await requestPosition({ timeoutMs: 6000, fallbackTimeoutMs: 6000 });
      if (!pinWasMoved.current) {
        setCoords({ lat: c.lat, lng: c.lng });
        setLocationStatus("found");
      }
    } catch {
      if (!pinWasMoved.current) setLocationStatus("unavailable");
    } finally {
      setGpsBusy(false);
    }
  }, []);

  const updatePin = useCallback((next: Coords) => {
    pinWasMoved.current = true;
    setCoords(next);
    setLocationStatus("manual");
  }, []);

  useEffect(() => {
    if (hasSavedCoords) {
      setLocationStatus("saved");
      return;
    }
    void detect();
  }, [detect, hasSavedCoords]);

  async function pick(file: File | undefined, kind: "owner" | "shop") {
    if (!file) return;
    setUpBusy(true); setErr(null);
    try {
      const url = await uploadPhoto(file, userId, kind);
      if (kind === "owner") setOwnerPhoto(url); else setShopPhoto(url);
    } catch {
      setErr(bi("Photo upload failed. / फोटो अपलोड नहीं हुई।"));
    }
    setUpBusy(false);
  }

  function next() {
    setErr(null);
    if (ownerName.trim().length < 2) return setErr(bi("Enter owner/provider name / मालिक का नाम लिखें"));
    if (!/^[6-9]\d{9}$/.test(phone)) return setErr(bi("Enter 10-digit mobile number / 10 अंकों का मोबाइल नंबर लिखें"));
    if (shopName.trim().length < 2) return setErr(bi("Enter shop/service name / दुकान या सेवा का नाम लिखें"));
    if (!/^\d{6}$/.test(pincode)) return setErr(bi("Enter 6-digit pincode / 6 अंकों का पिनकोड लिखें"));
    if (address.trim().length < 5) return setErr(bi("Enter full address / पूरा पता लिखें"));
    if (!ownerPhoto) return setErr(bi("Owner face photo is required / मालिक का फोटो ज़रूरी है"));
    if (year && !/^(19|20)\d{2}$/.test(year)) return setErr(bi("Enter valid opening year / सही साल लिखें"));
    setStep(2);
  }

  async function save() {
    setErr(null);
    if (cats.length === 0) return setErr(bi("Select at least one category / कम से कम एक श्रेणी चुनें"));
    if (hasService && (exp === "" || Number(exp) < 0 || Number(exp) > 70)) return setErr(bi("Enter experience in years / अनुभव (साल में) लिखें"));
    setBusy(true);
    const payload = {
      owner_id: userId, owner_name: ownerName.trim(), name: shopName.trim(), phone, email,
      pincode, address: address.trim(), lat: coords.lat, lng: coords.lng,
      opening_year: year ? Number(year) : null, gst_no: gst.trim() || null,
      owner_photo_url: ownerPhoto, shop_photo_url: shopPhoto, categories: cats,
      experience_years: hasService ? Number(exp) : null,
      specialization: hasService ? spec.trim() || null : null,
      service_price: hasService && price !== "" ? Number(price) : null,
      service_price_unit: hasService ? priceUnit : "visit",
      free_delivery_min: hasShop && freeMin !== "" ? Number(freeMin) : null,
      delivery_fee: hasShop ? Number(fee || 0) : 0,
      allows_pickup: pickup,
      delivery_minutes: Number(mins || 30),
    };
    let savedShop: Shop | null = null;
    try {
      const sb = getSupabase();
      const { data: existing, error: lookupError } = await sb
        .from("shops")
        .select("id")
        .eq("owner_id", userId)
        .maybeSingle();

      if (lookupError) {
        console.error("Shop registration lookup failed", lookupError);
        setErr(formatShopSaveError(lookupError, language));
        return;
      }

      let result = existing
        ? await sb.from("shops").update(payload).eq("owner_id", userId).select("*").single()
        : await sb.from("shops").insert(payload).select("*").single();

      // Another tab may have created the owner's row after the lookup.
      if (!existing && result.error?.code === "23505") {
        result = await sb.from("shops").update(payload).eq("owner_id", userId).select("*").single();
      }

      if (result.error || !result.data) {
        console.error("Shop registration save failed", result.error);
        setErr(formatShopSaveError(result.error, language));
        return;
      }

      savedShop = result.data as Shop;
      try {
        const { error: profileError } = await sb.from("profiles").upsert({
          id: userId, role: "shop_owner", name: ownerName.trim(), phone, email, pincode, address: address.trim(),
          lat: coords.lat, lng: coords.lng,
        });
        if (profileError) console.warn("Shop saved, but profile sync failed", profileError);
      } catch (profileError) {
        console.warn("Shop saved, but profile sync failed", profileError);
      }
    } catch (error) {
      console.error("Shop registration request failed", error);
      const message = error instanceof Error ? error.message : String(error);
      setErr(formatShopSaveError({ message }, language));
    } finally {
      setBusy(false);
    }

    if (savedShop) onDone(savedShop);
  }

  const Photo = ({ label, url, kind, required }: { label: string; url: string | null; kind: "owner" | "shop"; required?: boolean }) => (
    <label className="flex flex-1 cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-blue-400 p-3 text-center text-xs">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt={label} className="h-20 w-20 rounded-full object-cover" /> : <span className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-50 text-3xl">📷</span>}
      <span className="mt-1 font-semibold">{label}{required ? " *" : ""}</span>
      <input type="file" accept="image/*" capture={kind === "owner" ? "user" : undefined} className="hidden" onChange={(e) => pick(e.target.files?.[0], kind)} />
    </label>
  );

  return (
    <div className="space-y-4">
      <p className="text-xs font-semibold text-blue-700">{language === "hi" ? `चरण ${step} / 2` : `Step ${step} of 2`}</p>

      {step === 1 && (
        <>
          <label className="block text-sm font-semibold">{language === "hi" ? "मालिक / कामगार का नाम" : "Owner / Provider Name"} *
            <input className={input} value={ownerName} onChange={(e) => setOwnerName(e.target.value)} />
          </label>
          <label className="block text-sm font-semibold">{language === "hi" ? "मोबाइल नंबर" : "Mobile No."} * <span className="font-normal text-gray-500">{language === "hi" ? "– ग्राहक कॉल / WhatsApp करेंगे" : "– customers will call / WhatsApp"}</span>
            <input className={input} value={phone} inputMode="numeric" maxLength={10} onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} />
          </label>
          <label className="block text-sm font-semibold">{language === "hi" ? "दुकान या सेवा का नाम" : "Shop / Service Name"} *
            <input className={input} value={shopName} onChange={(e) => setShopName(e.target.value)} />
          </label>
          <label className="block text-sm font-semibold">{language === "hi" ? "ईमेल" : "Email ID"}
            <input className={`${input} bg-gray-100`} value={email} readOnly />
          </label>
          <label className="block text-sm font-semibold">{language === "hi" ? "पिनकोड" : "Pincode"} *
            <input className={input} value={pincode} inputMode="numeric" maxLength={6} onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))} />
          </label>
          <section className="space-y-2 rounded-2xl border border-blue-200 bg-blue-50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="lm-display-heading text-sm font-extrabold">{language === "hi" ? "दुकान की जगह चुनें" : "Set shop location"}</h2>
              <button type="button" onClick={() => void detect(true)} disabled={gpsBusy} className="rounded-xl border-2 border-blue-700 px-3 py-2 text-sm font-semibold text-blue-700 disabled:opacity-60">
                {gpsBusy
                  ? (language === "hi" ? "लोकेशन खोज रहे हैं…" : "Locating…")
                  : (language === "hi" ? "मेरी वर्तमान लोकेशन लें" : "Use my current location")}
              </button>
            </div>
            <ShopLocationMap center={coords} onChange={updatePin} />
            <p role="status" aria-live="polite" className="text-xs text-gray-700">{locationStatusText[locationStatus]}</p>
            <p className="text-xs text-gray-600">
              {language === "hi"
                ? "पिन खिसकाएँ या नक्शे पर टैप करें। GPS वैकल्पिक है; पिनकोड और पूरा पता देकर आगे बढ़ सकते हैं।"
                : "Drag the pin or tap the map. GPS is optional; you can continue with Pincode and Full Address."}
            </p>
            <p className="text-xs text-gray-500">{coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}</p>
          </section>
          <label className="block text-sm font-semibold">{language === "hi" ? "पूरा पता" : "Full Address"} *
            <textarea className={input} rows={2} value={address} onChange={(e) => setAddress(e.target.value)} />
          </label>
          <label className="block text-sm font-semibold">{language === "hi" ? "शुरू करने का साल" : "Opening Year"}
            <input className={input} value={year} inputMode="numeric" maxLength={4} placeholder="2015" onChange={(e) => setYear(e.target.value.replace(/\D/g, "").slice(0, 4))} />
          </label>
          <label className="block text-sm font-semibold">{language === "hi" ? "GST नंबर (वैकल्पिक)" : "GST No. (optional)"}
            <input className={input} value={gst} maxLength={15} onChange={(e) => setGst(e.target.value.toUpperCase())} />
          </label>
          <div className="flex gap-3">
            <Photo label={bi("Owner Face (मालिक का फोटो)")} url={ownerPhoto} kind="owner" required />
            <Photo label={bi("Shop Image (दुकान का फोटो)")} url={shopPhoto} kind="shop" />
          </div>
          <p className="text-xs text-gray-500">{language === "hi" ? "फोटो सबको दिखेंगी और अपने-आप छोटी हो जाएंगी।" : "Photos are public and auto-compressed."}</p>
          {err && <p role="alert" className="text-sm font-medium text-red-600">{err}</p>}
          <button onClick={next} disabled={upBusy} className="w-full rounded-xl bg-blue-700 py-3.5 font-semibold text-white disabled:bg-blue-300">
            {upBusy ? bi("Uploading… / अपलोड हो रहा है…") : bi("Next / आगे बढ़ें →")}
          </button>
        </>
      )}

      {step === 2 && (
        <>
          <h2 className="lm-display-heading text-lg font-extrabold">{language === "hi" ? "कैटेगरी चुनें" : "Category Selection"}</h2>
          <fieldset>
            <legend className="font-bold">{language === "hi" ? "दुकानें" : "Shops"}</legend>
            {SHOP_CATEGORIES.map((c) => (
              <label key={c.id} className="lm-classic-serif flex items-center gap-3 py-1.5"><input type="checkbox" className="h-5 w-5" checked={cats.includes(c.id)} onChange={() => toggle(c.id)} /> {language === "hi" ? c.hi : c.en}</label>
            ))}
          </fieldset>
          <fieldset>
            <legend className="font-bold">{language === "hi" ? "मिस्त्री, कामगार और शिक्षक" : "Mistri, Workers &amp; Teachers"}</legend>
            {SERVICE_CATEGORIES.map((c) => (
              <label key={c.id} className="lm-classic-serif flex items-center gap-3 py-1.5"><input type="checkbox" className="h-5 w-5" checked={cats.includes(c.id)} onChange={() => toggle(c.id)} /> {language === "hi" ? c.hi : c.en}</label>
            ))}
          </fieldset>

          {hasService && (
            <div className="space-y-3 rounded-2xl bg-amber-50 p-3">
              <b>{language === "hi" ? "सेवा की जानकारी" : "Service details"}</b>
              <label className="block text-sm font-semibold">{language === "hi" ? "अनुभव – साल में" : "Work Experience in Years"} *
                <input className={input} value={exp} inputMode="numeric" maxLength={2} onChange={(e) => setExp(e.target.value.replace(/\D/g, "").slice(0, 2))} />
              </label>
              <label className="block text-sm font-semibold">{language === "hi" ? "विशेषज्ञता" : "Specialization / Skill"}
                <input className={input} value={spec} placeholder="e.g. Inverter AC, Bharatnatyam, Maths 10th" onChange={(e) => setSpec(e.target.value)} />
              </label>
              <div className="flex gap-2">
                <label className="flex-1 text-sm font-semibold">{language === "hi" ? "सेवा शुल्क" : "Service Price ₹"}
                  <input className={input} value={price} inputMode="numeric" onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))} />
                </label>
                <label className="flex-1 text-sm font-semibold">{language === "hi" ? "प्रति" : "Per"}
                  <select className={input} value={priceUnit} onChange={(e) => setPriceUnit(e.target.value)}>
                    <option value="visit">{language === "hi" ? "विज़िट" : "Visit"}</option><option value="hour">{language === "hi" ? "घंटा" : "Hour"}</option>
                    <option value="day">{language === "hi" ? "दिन" : "Day"}</option><option value="month">{language === "hi" ? "महीना" : "Month"}</option>
                  </select>
                </label>
              </div>
            </div>
          )}

          {hasShop && (
            <div className="space-y-3 rounded-2xl bg-green-50 p-3">
              <b>{language === "hi" ? "डिलीवरी नियम" : "Delivery rules"}</b>
              <label className="block text-sm font-semibold">{language === "hi" ? "इतने से ऊपर फ्री डिलीवरी" : "Free delivery above ₹"}
                <input className={input} value={freeMin} inputMode="numeric" placeholder="200 (leave empty = no free delivery)" onChange={(e) => setFreeMin(e.target.value.replace(/\D/g, ""))} />
              </label>
              <label className="block text-sm font-semibold">{language === "hi" ? "कम ऑर्डर पर डिलीवरी शुल्क" : "Delivery fee below that ₹"}
                <input className={input} value={fee} inputMode="numeric" onChange={(e) => setFee(e.target.value.replace(/\D/g, ""))} />
              </label>
              <label className="block text-sm font-semibold">{language === "hi" ? "अनुमानित समय" : "Estimated delivery time, minutes"}
                <input className={input} value={mins} inputMode="numeric" onChange={(e) => setMins(e.target.value.replace(/\D/g, ""))} />
              </label>
              <label className="flex items-center gap-3 text-sm font-semibold">
                <input type="checkbox" className="h-5 w-5" checked={pickup} onChange={(e) => setPickup(e.target.checked)} /> {language === "hi" ? "खुद लेने की अनुमति" : "Allow self-pickup"}
              </label>
            </div>
          )}

          {err && <p role="alert" className="text-sm font-medium text-red-600">{err}</p>}
          <div className="flex gap-2">
            <button onClick={() => setStep(1)} className="rounded-xl border-2 border-gray-300 px-4 py-3 font-semibold">← Back</button>
            <button onClick={save} disabled={busy} className="flex-1 rounded-xl bg-blue-700 py-3.5 font-semibold text-white disabled:bg-blue-300">
              {busy ? bi("Saving… / सेव हो रहा है…") : submitLabel}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
