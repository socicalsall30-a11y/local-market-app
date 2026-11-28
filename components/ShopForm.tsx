"use client";
import { useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { getPosition } from "@/lib/geo";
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

export default function ShopForm({ userId, email, initial, submitLabel, onDone }: Props) {
  const [step, setStep] = useState<1 | 2>(1);
  const [ownerName, setOwnerName] = useState(initial?.owner_name ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [shopName, setShopName] = useState(initial?.name ?? "");
  const [pincode, setPincode] = useState(initial?.pincode ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    initial?.lat != null && initial?.lng != null ? { lat: initial.lat, lng: initial.lng } : null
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

  const hasService = cats.some(isServiceCategory);
  const hasShop = cats.some((c) => !isServiceCategory(c));

  const toggle = (id: string) => setCats((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

  async function detect() {
    setGpsBusy(true);
    const c = await getPosition();
    setGpsBusy(false);
    if (c) setCoords(c);
    else setErr("Could not get GPS. Allow location. / GPS नहीं मिला, लोकेशन की अनुमति दें।");
  }

  async function pick(file: File | undefined, kind: "owner" | "shop") {
    if (!file) return;
    setUpBusy(true); setErr(null);
    try {
      const url = await uploadPhoto(file, userId, kind);
      if (kind === "owner") setOwnerPhoto(url); else setShopPhoto(url);
    } catch {
      setErr("Photo upload failed. / फोटो अपलोड नहीं हुई।");
    }
    setUpBusy(false);
  }

  function next() {
    setErr(null);
    if (ownerName.trim().length < 2) return setErr("Enter owner/provider name / मालिक का नाम लिखें");
    if (!/^[6-9]\d{9}$/.test(phone)) return setErr("Enter 10-digit mobile number / 10 अंकों का मोबाइल नंबर लिखें");
    if (shopName.trim().length < 2) return setErr("Enter shop/service name / दुकान या सेवा का नाम लिखें");
    if (!/^\d{6}$/.test(pincode)) return setErr("Enter 6-digit pincode / 6 अंकों का पिनकोड लिखें");
    if (!coords) return setErr("GPS location is required / GPS लोकेशन ज़रूरी है");
    if (address.trim().length < 5) return setErr("Enter full address / पूरा पता लिखें");
    if (!ownerPhoto) return setErr("Owner face photo is required / मालिक का फोटो ज़रूरी है");
    if (year && !/^(19|20)\d{2}$/.test(year)) return setErr("Enter valid opening year / सही साल लिखें");
    setStep(2);
  }

  async function save() {
    setErr(null);
    if (cats.length === 0) return setErr("Select at least one category / कम से कम एक श्रेणी चुनें");
    if (hasService && (exp === "" || Number(exp) < 0 || Number(exp) > 70)) return setErr("Enter experience in years / अनुभव (साल में) लिखें");
    setBusy(true);
    const payload = {
      owner_id: userId, owner_name: ownerName.trim(), name: shopName.trim(), phone, email,
      pincode, address: address.trim(), lat: coords!.lat, lng: coords!.lng,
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
    const sb = getSupabase();
    const { data, error } = await sb.from("shops").upsert(payload, { onConflict: "owner_id" }).select("*").single();
    if (error || !data) { setBusy(false); return setErr("Could not save. Try again. / सेव नहीं हुआ, फिर कोशिश करें"); }
    // keep profile in sync (role + contact)
    await sb.from("profiles").upsert({
      id: userId, role: "shop_owner", name: ownerName.trim(), phone, email, pincode, address: address.trim(),
      lat: coords!.lat, lng: coords!.lng,
    });
    setBusy(false);
    onDone(data as Shop);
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
      <p className="text-xs font-semibold text-blue-700">Step {step} of 2 / चरण {step} / 2</p>

      {step === 1 && (
        <>
          <label className="block text-sm font-semibold">Owner / Provider Name (मालिक / कामगार का नाम) *
            <input className={input} value={ownerName} onChange={(e) => setOwnerName(e.target.value)} />
          </label>
          <label className="block text-sm font-semibold">Mobile No. (मोबाइल नंबर) * <span className="font-normal text-gray-500">– customers will call / WhatsApp</span>
            <input className={input} value={phone} inputMode="numeric" maxLength={10} onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} />
          </label>
          <label className="block text-sm font-semibold">Shop / Service Name (दुकान या सेवा का नाम) *
            <input className={input} value={shopName} onChange={(e) => setShopName(e.target.value)} />
          </label>
          <label className="block text-sm font-semibold">Email ID (ईमेल)
            <input className={`${input} bg-gray-100`} value={email} readOnly />
          </label>
          <label className="block text-sm font-semibold">Pincode (पिनकोड) *
            <input className={input} value={pincode} inputMode="numeric" maxLength={6} onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))} />
          </label>
          <button type="button" onClick={detect} disabled={gpsBusy} className="w-full rounded-xl border-2 border-blue-700 py-3 font-semibold text-blue-700">
            {gpsBusy ? "Detecting… / खोज रहे हैं…" : coords ? "📍 GPS saved ✔ (tap to refresh) / GPS सेव है" : "📍 GPS Location (लोकेशन) *"}
          </button>
          <label className="block text-sm font-semibold">Full Address (पूरा पता) *
            <textarea className={input} rows={2} value={address} onChange={(e) => setAddress(e.target.value)} />
          </label>
          <label className="block text-sm font-semibold">Opening Year (शुरू करने का साल)
            <input className={input} value={year} inputMode="numeric" maxLength={4} placeholder="2015" onChange={(e) => setYear(e.target.value.replace(/\D/g, "").slice(0, 4))} />
          </label>
          <label className="block text-sm font-semibold">GST No. (Optional / वैकल्पिक)
            <input className={input} value={gst} maxLength={15} onChange={(e) => setGst(e.target.value.toUpperCase())} />
          </label>
          <div className="flex gap-3">
            <Photo label="Owner Face (मालिक का फोटो)" url={ownerPhoto} kind="owner" required />
            <Photo label="Shop Image (दुकान का फोटो)" url={shopPhoto} kind="shop" />
          </div>
          <p className="text-xs text-gray-500">Photos are public and auto-compressed. / फोटो सबको दिखेंगी और अपने-आप छोटी हो जाएंगी।</p>
          {err && <p role="alert" className="text-sm font-medium text-red-600">{err}</p>}
          <button onClick={next} disabled={upBusy} className="w-full rounded-xl bg-blue-700 py-3.5 font-semibold text-white disabled:bg-blue-300">
            {upBusy ? "Uploading… / अपलोड हो रहा है…" : "Next / आगे बढ़ें →"}
          </button>
        </>
      )}

      {step === 2 && (
        <>
          <h2 className="text-lg font-bold">Category Selection (कैटेगरी चुनें)</h2>
          <fieldset>
            <legend className="font-bold">Shops (दुकानें)</legend>
            {SHOP_CATEGORIES.map((c) => (
              <label key={c.id} className="flex items-center gap-3 py-1.5"><input type="checkbox" className="h-5 w-5" checked={cats.includes(c.id)} onChange={() => toggle(c.id)} /> {c.en} ({c.hi})</label>
            ))}
          </fieldset>
          <fieldset>
            <legend className="font-bold">Mistri, Workers &amp; Teachers (मिस्त्री, कामगार और शिक्षक)</legend>
            {SERVICE_CATEGORIES.map((c) => (
              <label key={c.id} className="flex items-center gap-3 py-1.5"><input type="checkbox" className="h-5 w-5" checked={cats.includes(c.id)} onChange={() => toggle(c.id)} /> {c.en} ({c.hi})</label>
            ))}
          </fieldset>

          {hasService && (
            <div className="space-y-3 rounded-2xl bg-amber-50 p-3">
              <b>Service details (सेवा की जानकारी)</b>
              <label className="block text-sm font-semibold">Work Experience in Years (अनुभव – साल में) *
                <input className={input} value={exp} inputMode="numeric" maxLength={2} onChange={(e) => setExp(e.target.value.replace(/\D/g, "").slice(0, 2))} />
              </label>
              <label className="block text-sm font-semibold">Specialization / Skill (विशेषज्ञता)
                <input className={input} value={spec} placeholder="e.g. Inverter AC, Bharatnatyam, Maths 10th" onChange={(e) => setSpec(e.target.value)} />
              </label>
              <div className="flex gap-2">
                <label className="flex-1 text-sm font-semibold">Service Price ₹ (सेवा शुल्क)
                  <input className={input} value={price} inputMode="numeric" onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))} />
                </label>
                <label className="flex-1 text-sm font-semibold">Per (प्रति)
                  <select className={input} value={priceUnit} onChange={(e) => setPriceUnit(e.target.value)}>
                    <option value="visit">Visit / विज़िट</option><option value="hour">Hour / घंटा</option>
                    <option value="day">Day / दिन</option><option value="month">Month / महीना</option>
                  </select>
                </label>
              </div>
            </div>
          )}

          {hasShop && (
            <div className="space-y-3 rounded-2xl bg-green-50 p-3">
              <b>Delivery rules (डिलीवरी नियम)</b>
              <label className="block text-sm font-semibold">Free delivery above ₹ (इतने से ऊपर फ्री डिलीवरी)
                <input className={input} value={freeMin} inputMode="numeric" placeholder="200 (leave empty = no free delivery)" onChange={(e) => setFreeMin(e.target.value.replace(/\D/g, ""))} />
              </label>
              <label className="block text-sm font-semibold">Delivery fee below that ₹ (कम ऑर्डर पर डिलीवरी शुल्क)
                <input className={input} value={fee} inputMode="numeric" onChange={(e) => setFee(e.target.value.replace(/\D/g, ""))} />
              </label>
              <label className="block text-sm font-semibold">Estimated delivery time, minutes (अनुमानित समय)
                <input className={input} value={mins} inputMode="numeric" onChange={(e) => setMins(e.target.value.replace(/\D/g, ""))} />
              </label>
              <label className="flex items-center gap-3 text-sm font-semibold">
                <input type="checkbox" className="h-5 w-5" checked={pickup} onChange={(e) => setPickup(e.target.checked)} /> Allow self-pickup (खुद लेने की अनुमति)
              </label>
            </div>
          )}

          {err && <p role="alert" className="text-sm font-medium text-red-600">{err}</p>}
          <div className="flex gap-2">
            <button onClick={() => setStep(1)} className="rounded-xl border-2 border-gray-300 px-4 py-3 font-semibold">← Back</button>
            <button onClick={save} disabled={busy} className="flex-1 rounded-xl bg-blue-700 py-3.5 font-semibold text-white disabled:bg-blue-300">
              {busy ? "Saving… / सेव हो रहा है…" : submitLabel}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
