"use client";

import { useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { useHyperlocalGPS } from "@/hooks/useHyperlocalGPS";
import { isValidCoords } from "@/lib/geo";
import { useLanguage } from "@/components/LanguageProvider";
import type { Profile } from "@/lib/types";

interface Props {
  role: "customer" | "shop_owner";
  initial?: Partial<Profile>;
  email: string;
  userId: string;
  submitLabel: string;
  onDone: () => void;
}

const input = "mt-1 w-full rounded-xl border-2 border-gray-300 px-4 py-3 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100";

export default function CustomerForm({ role, initial, email, userId, submitLabel, onDone }: Props) {
  const { t } = useLanguage();
  const gps = useHyperlocalGPS();
  const [name, setName] = useState(initial?.name ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [pincode, setPincode] = useState(initial?.pincode ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const initialCoords = initial?.lat != null && initial?.lng != null && isValidCoords({ lat: initial.lat, lng: initial.lng })
    ? { lat: initial.lat, lng: initial.lng }
    : null;
  const gpsFresh = gps.timestamp != null && Date.now() - gps.timestamp >= 0 && Date.now() - gps.timestamp <= 15 * 60 * 1000;
  const coords = gps.coords && gpsFresh ? gps.coords : initialCoords;
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setError(null);
    if (name.trim().length < 2) return setError(t("Enter your name.", "अपना नाम लिखें।"));
    if (!/^[6-9]\d{9}$/.test(phone)) return setError(t("Enter a valid 10-digit mobile number.", "सही 10 अंकों का मोबाइल नंबर लिखें।"));
    if (!/^\d{6}$/.test(pincode)) return setError(t("Enter a valid 6-digit PIN code.", "सही 6 अंकों का पिन कोड लिखें।"));
    if (!isValidCoords(coords) && address.trim().length < 5) return setError(t("Capture your location or enter your full address.", "अपना स्थान लें या पूरा पता लिखें।"));

    setBusy(true);
    try {
      const { error: saveError } = await getSupabase().from("profiles").upsert({
        id: userId,
        role,
        name: name.trim(),
        phone,
        email,
        pincode,
        address: address.trim() || null,
        lat: isValidCoords(coords) ? coords.lat : null,
        lng: isValidCoords(coords) ? coords.lng : null,
      });
      if (saveError) { setError(t("Could not save your profile. Please try again.", "आपकी प्रोफ़ाइल सेव नहीं हुई। फिर से कोशिश करें।")); return; }
      onDone();
    } catch {
      setError(t("Could not save your profile. Check your connection and try again.", "प्रोफ़ाइल सेव नहीं हुई। इंटरनेट जाँचकर फिर कोशिश करें।"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <label className="block text-sm font-bold">{t("Full Name *", "पूरा नाम *")}
        <input className={input} value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
      </label>
      <label className="block text-sm font-bold">{t("Mobile Number *", "मोबाइल नंबर *")}
        <span className="ml-1 font-normal text-gray-500">{t("Used for calls and messages.", "कॉल और संदेश के लिए उपयोग होगा।")}</span>
        <input className={input} value={phone} inputMode="numeric" maxLength={10} autoComplete="tel-national" onChange={(event) => setPhone(event.target.value.replace(/\D/g, "").slice(0, 10))} />
      </label>
      <label className="block text-sm font-bold">{t("Email ID", "ईमेल पता")}
        <input className={`${input} bg-gray-100`} value={email} readOnly />
      </label>
      <label className="block text-sm font-bold">{t("Pincode *", "पिन कोड *")}
        <input className={input} value={pincode} inputMode="numeric" maxLength={6} autoComplete="postal-code" onChange={(event) => setPincode(event.target.value.replace(/\D/g, "").slice(0, 6))} />
      </label>
      <div className={`rounded-2xl border-2 p-3 ${isValidCoords(coords) ? "border-emerald-300 bg-emerald-50" : "border-blue-200 bg-blue-50"}`}>
        <button type="button" onClick={() => void gps.retry()} disabled={gps.loading} className="w-full rounded-xl border-2 border-blue-700 bg-white py-3 font-bold text-blue-800 disabled:opacity-60">{gps.loading ? t("Detecting GPS location…", "जीपीएस स्थान खोजा जा रहा है…") : isValidCoords(coords) ? t("GPS Location Verified ✓ · Refresh", "जीपीएस स्थान सत्यापित ✓ · अपडेट करें") : t("📍 Capture GPS Location", "📍 जीपीएस स्थान लें")}</button>
        {!isValidCoords(coords) && gps.errorCode === 1 && <div className="mt-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-950" role="alert"><p className="font-bold">{t("Location access is blocked in your browser.", "आपके ब्राउज़र में स्थान की अनुमति बंद है।")}</p><p className="mt-1">{t("Tap the Lock/Settings icon in the top address bar → Permissions → Location → Allow, then retry GPS.", "ऊपर पता-पट्टी में ताला/सेटिंग चिह्न → अनुमतियाँ → स्थान → अनुमति दें, फिर जीपीएस फिर आज़माएं।")}</p></div>}
      </div>
      <label className="block text-sm font-bold">{t("Full Address", "पूरा पता")}
        <textarea className={input} rows={2} value={address} onChange={(event) => setAddress(event.target.value)} />
      </label>
      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
      <button type="button" onClick={() => void save()} disabled={busy} className="w-full rounded-xl bg-blue-700 py-3.5 font-extrabold text-white disabled:bg-blue-300">{busy ? t("Saving…", "सेव हो रहा है…") : submitLabel}</button>
    </div>
  );
}
