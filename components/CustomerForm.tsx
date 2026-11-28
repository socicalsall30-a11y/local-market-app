"use client";
import { useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { getPosition } from "@/lib/geo";
import type { Profile } from "@/lib/types";

interface Props {
  role: "customer" | "shop_owner";
  initial?: Partial<Profile>;
  email: string;
  userId: string;
  submitLabel: string;
  onDone: () => void;
}

export default function CustomerForm({ role, initial, email, userId, submitLabel, onDone }: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [pincode, setPincode] = useState(initial?.pincode ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    initial?.lat != null && initial?.lng != null ? { lat: initial.lat, lng: initial.lng } : null
  );
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [gpsBusy, setGpsBusy] = useState(false);

  async function detect() {
    setGpsBusy(true);
    const c = await getPosition();
    setGpsBusy(false);
    if (c) setCoords(c);
    else setErr("Could not get GPS. Allow location. / GPS नहीं मिला, लोकेशन की अनुमति दें।");
  }

  async function save() {
    setErr(null);
    if (name.trim().length < 2) return setErr("Enter name / नाम लिखें");
    if (!/^[6-9]\d{9}$/.test(phone)) return setErr("Enter 10-digit mobile number / 10 अंकों का मोबाइल नंबर लिखें");
    if (!/^\d{6}$/.test(pincode)) return setErr("Enter 6-digit pincode / 6 अंकों का पिनकोड लिखें");
    if (!coords && address.trim().length < 5) return setErr("Use GPS or write full address / GPS चालू करें या पूरा पता लिखें");
    setBusy(true);
    const { error } = await getSupabase().from("profiles").upsert({
      id: userId, role, name: name.trim(), phone, email, pincode, address: address.trim() || null,
      lat: coords?.lat ?? null, lng: coords?.lng ?? null,
    });
    setBusy(false);
    if (error) return setErr("Could not save. Try again. / सेव नहीं हुआ, फिर कोशिश करें");
    onDone();
  }

  const input = "mt-1 w-full rounded-xl border-2 border-gray-300 px-4 py-3 outline-none focus:border-blue-600";
  return (
    <div className="space-y-4">
      <label className="block text-sm font-semibold">Name (नाम) *
        <input className={input} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
      </label>
      <label className="block text-sm font-semibold">Mobile No. (मोबाइल नंबर) * <span className="font-normal text-gray-500">– for calls &amp; WhatsApp / कॉल और WhatsApp के लिए</span>
        <input className={input} value={phone} inputMode="numeric" maxLength={10} autoComplete="tel-national"
          onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} />
      </label>
      <label className="block text-sm font-semibold">Email ID (ईमेल)
        <input className={`${input} bg-gray-100`} value={email} readOnly />
      </label>
      <label className="block text-sm font-semibold">Pincode (पिनकोड) *
        <input className={input} value={pincode} inputMode="numeric" maxLength={6}
          onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))} />
      </label>
      <button type="button" onClick={detect} disabled={gpsBusy} className="w-full rounded-xl border-2 border-blue-700 py-3 font-semibold text-blue-700">
        {gpsBusy ? "Detecting… / खोज रहे हैं…" : coords ? "📍 GPS saved ✔ (tap to refresh) / GPS सेव है" : "📍 Use GPS Location / GPS लोकेशन लें"}
      </button>
      <label className="block text-sm font-semibold">Full Address (पूरा पता)
        <textarea className={input} rows={2} value={address} onChange={(e) => setAddress(e.target.value)} />
      </label>
      {err && <p role="alert" className="text-sm font-medium text-red-600">{err}</p>}
      <button onClick={save} disabled={busy} className="w-full rounded-xl bg-blue-700 py-3.5 font-semibold text-white disabled:bg-blue-300">
        {busy ? "Saving… / सेव हो रहा है…" : submitLabel}
      </button>
    </div>
  );
}
