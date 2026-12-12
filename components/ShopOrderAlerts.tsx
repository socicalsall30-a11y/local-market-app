"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { useLanguage } from "@/components/LanguageProvider";

const ALERT_STORAGE_KEY = "lm-owner-order-alerts-enabled";
let audioContext: AudioContext | null = null;

function primeAudio() {
  if (typeof window === "undefined") return;
  const AudioContextConstructor = window.AudioContext;
  if (!AudioContextConstructor) return;
  try {
    audioContext ??= new AudioContextConstructor();
    void audioContext.resume();
  } catch {
    // Audio is optional; speech and notifications can still work.
  }
}

function playChime() {
  if (!audioContext) return;
  try {
    const now = audioContext.currentTime;
    [740, 988, 1245].forEach((frequency, index) => {
      const oscillator = audioContext!.createOscillator();
      const gain = audioContext!.createGain();
      const start = now + index * 0.16;
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.16, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);
      oscillator.connect(gain);
      gain.connect(audioContext!.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.15);
    });
  } catch {
    // Keep realtime order delivery independent of audio device support.
  }
}

function speakOrderAlert() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const utterance = new SpeechSynthesisUtterance("Order aaya, order aaya, order aaya");
  utterance.lang = "hi-IN";
  utterance.rate = 0.88;
  utterance.pitch = 1;
  utterance.volume = 1;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

function decodeVapidKey(value: string): Uint8Array {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  const raw = window.atob(padded);
  return Uint8Array.from(raw, (character) => character.charCodeAt(0));
}

function announceOrder() {
  if (localStorage.getItem(ALERT_STORAGE_KEY) !== "true") return;
  playChime();
  speakOrderAlert();
  if ("Notification" in window && Notification.permission === "granted") {
    void navigator.serviceWorker?.ready.then((registration) => registration.showNotification("New Local Market order", {
      body: "A customer placed an order. Tap to review it.",
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: "local-market-new-order",
      data: { url: "/shop/orders?tab=new" },
    })).catch(() => undefined);
  }
}

export default function ShopOrderAlerts() {
  const { t } = useLanguage();
  const [enabled, setEnabled] = useState(false);
  const [working, setWorking] = useState(false);
  const [realtime, setRealtime] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setEnabled(localStorage.getItem(ALERT_STORAGE_KEY) === "true");
    let active = true;
    let channel: ReturnType<ReturnType<typeof getSupabase>["channel"]> | null = null;

    void (async () => {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!active || !session?.user.id) return;
      const { data: shop } = await sb.from("shops").select("id").eq("owner_id", session.user.id).maybeSingle();
      if (!active || !shop) return;

      channel = sb.channel(`owner-order-alerts-${shop.id}`)
        .on("postgres_changes", {
          event: "*",
          schema: "public",
          table: "orders",
          filter: `shop_id=eq.${shop.id}`,
        }, (payload) => {
          const record = payload.new as { id?: string; status?: string };
          window.dispatchEvent(new CustomEvent("lm:shop-orders-changed"));
          if (payload.eventType === "INSERT" && record.status === "pending") announceOrder();
        })
        .subscribe((status) => {
          if (active) setRealtime(status === "SUBSCRIBED");
        });
    })().catch(() => {
      if (active) setRealtime(false);
    });

    return () => {
      active = false;
      if (channel) void getSupabase().removeChannel(channel);
    };
  }, []);

  async function enableAlerts() {
    setWorking(true);
    setMessage("");
    primeAudio();
    localStorage.setItem(ALERT_STORAGE_KEY, "true");
    setEnabled(true);

    try {
      const notificationPermission = "Notification" in window
        ? await Notification.requestPermission()
        : "unsupported";
      let backgroundReady = false;

      if ("serviceWorker" in navigator && "PushManager" in window && notificationPermission === "granted") {
        const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
        if (publicKey) {
          const registration = await navigator.serviceWorker.ready;
          const subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: decodeVapidKey(publicKey) as BufferSource,
          });
          const sb = getSupabase();
          const { data: { session } } = await sb.auth.getSession();
          if (!session?.user.id) throw new Error("Please sign in again to save push alerts.");
          const { data: shop, error: shopError } = await sb.from("shops").select("id").eq("owner_id", session.user.id).maybeSingle();
          if (shopError) throw shopError;
          if (!shop) throw new Error("No shop is linked to this account.");

          const endpoint = subscription.endpoint;
          const { data: existing, error: lookupError } = await sb.from("owner_push_subscriptions")
            .select("id").eq("owner_id", session.user.id).eq("endpoint", endpoint).maybeSingle();
          if (lookupError) throw lookupError;
          if (!existing) {
            const { error: insertError } = await sb.from("owner_push_subscriptions").insert({
              owner_id: session.user.id,
              shop_id: shop.id,
              endpoint,
              subscription: subscription.toJSON(),
            });
            if (insertError) throw insertError;
          }
          backgroundReady = true;
        }
      }

      const audioText = t("Foreground ringtone enabled.", "ऐप खुला होने पर रिंगटोन चालू है।");
      const backgroundText = backgroundReady
        ? t(" Background push is registered on this device.", " इस डिवाइस पर बैकग्राउंड पुश रजिस्टर है।")
        : t(" Background push still needs VAPID keys, the migration, and the Supabase order webhook.", " बैकग्राउंड पुश के लिए VAPID keys, migration और Supabase order webhook सेट करना बाकी है।");
      const permissionText = notificationPermission === "denied"
        ? t(" Browser notifications are blocked in settings.", " ब्राउज़र नोटिफिकेशन सेटिंग में बंद हैं।")
        : "";
      setMessage(audioText + backgroundText + permissionText);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      setMessage(t("Ringtone is enabled, but background setup failed: ", "रिंगटोन चालू है, पर बैकग्राउंड सेटअप नहीं हुआ: ") + reason);
    } finally {
      setWorking(false);
    }
  }

  async function disableAlerts() {
    setWorking(true);
    try {
      const sb = getSupabase();
      const [{ data: { session } }, registration] = await Promise.all([
        sb.auth.getSession(),
        "serviceWorker" in navigator ? navigator.serviceWorker.ready : Promise.resolve(null),
      ]);
      const subscription = registration ? await registration.pushManager.getSubscription() : null;
      if (session?.user.id && subscription) {
        const { error } = await sb.from("owner_push_subscriptions").delete()
          .eq("owner_id", session.user.id).eq("endpoint", subscription.endpoint);
        if (error) throw error;
        await subscription.unsubscribe();
      } else if (subscription) {
        await subscription.unsubscribe();
      }
      localStorage.removeItem(ALERT_STORAGE_KEY);
      setEnabled(false);
      setMessage(t("Alerts are disabled on this device.", "इस डिवाइस पर अलर्ट बंद हैं।"));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setWorking(false);
    }
  }

  return (
    <div className="fixed inset-x-3 bottom-[calc(92px+env(safe-area-inset-bottom,0px))] z-40 mx-auto flex max-w-xl flex-col items-stretch gap-1 rounded-2xl border border-blue-200 bg-white/95 p-2 shadow-lg backdrop-blur sm:bottom-4 sm:right-4 sm:left-auto sm:mx-0 sm:w-[min(32rem,calc(100vw-2rem))]">
      <div className="flex items-center gap-2">
        <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${realtime ? "bg-emerald-500" : "bg-amber-500"}`} />
        {enabled ? (
          <button type="button" disabled={working} onClick={() => void disableAlerts()} className="min-h-10 flex-1 rounded-xl bg-blue-700 px-3 py-2 text-left text-xs font-bold text-white disabled:opacity-60">
            {working ? t("Updating alerts…", "अलर्ट अपडेट हो रहे हैं…") : t("Order Ringtone & Alerts Enabled · Disable", "ऑर्डर रिंगटोन और अलर्ट चालू · बंद करें")}
          </button>
        ) : (
          <button type="button" disabled={working} onClick={() => void enableAlerts()} className="min-h-10 flex-1 rounded-xl bg-blue-700 px-3 py-2 text-left text-xs font-bold text-white disabled:opacity-60">
            {working ? t("Enabling alerts…", "अलर्ट चालू हो रहे हैं…") : t("Enable Order Ringtone & Background Alerts", "ऑर्डर रिंगटोन और बैकग्राउंड अलर्ट चालू करें")}
          </button>
        )}
        <span className="whitespace-nowrap text-[10px] font-semibold text-gray-600">{realtime ? t("Live", "लाइव") : t("Connecting", "कनेक्ट हो रहा है")}</span>
      </div>
      {message && <p role="status" className="px-1 text-[11px] leading-snug text-gray-700">{message}</p>}
    </div>
  );
}
