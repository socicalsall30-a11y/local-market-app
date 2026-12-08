"use client";
import { useRouter } from "next/navigation";
import { ROLE_KEY } from "@/lib/nav";
import MoreMenu from "@/components/MoreMenu";
import { LanguageSwitcher } from "@/components/LanguageProvider";

// Landing + Role Selection: only two choices.
export default function Landing() {
  const router = useRouter();

  const choose = (role: "customer" | "shop_owner") => {
    try { localStorage.setItem(ROLE_KEY, role); } catch { /* ignore */ }
    router.push("/login");
  };

  return (
    <main className="flex min-h-screen flex-col px-5 pb-10 pt-5">
      <div className="mx-auto flex w-full max-w-md items-center justify-between gap-3">
        <MoreMenu />
        <LanguageSwitcher />
      </div>
      <div className="text-center">
        <div className="mt-5 text-5xl">🏪</div>
        <h1 className="mt-3 text-3xl font-extrabold text-blue-800">
          Local Market
          <span className="block text-xl font-bold text-blue-700">लोकल मार्केट</span>
        </h1>
        <p className="mt-3 text-base font-bold text-slate-800">Welcome / स्वागत है</p>
        <p className="mt-3 text-sm text-gray-600">
          Nearby shops, cheapest rates &amp; mistri within 2 km
          <br />
          2 किमी में पास की दुकान, सस्ता भाव और मिस्त्री
        </p>
      </div>

      <div className="mt-8 space-y-4" aria-label="Choose your role / अपनी भूमिका चुनें">
        <button
          type="button"
          onClick={() => choose("customer")}
          className="flex w-full items-center gap-4 rounded-2xl bg-blue-700 p-5 text-left text-white shadow-lg transition hover:bg-blue-800 active:scale-[0.99]"
        >
          <span aria-hidden="true" className="text-4xl">🛒</span>
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-extrabold">Customer Login</span>
            <span className="mt-1 block text-sm text-blue-100">ग्राहक — दुकानें देखें, भाव तुलना करें और खरीदारी करें</span>
            <span className="mt-3 inline-flex rounded-lg bg-white px-3 py-1.5 text-sm font-extrabold text-blue-800">Login Now →</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => choose("shop_owner")}
          className="flex w-full items-center gap-4 rounded-2xl border-2 border-blue-700 bg-white p-5 text-left text-blue-900 shadow-lg transition hover:bg-blue-50 active:scale-[0.99]"
        >
          <span aria-hidden="true" className="text-4xl">🏪</span>
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-extrabold">Shop Owner / Worker</span>
            <span className="mt-1 block text-sm text-slate-600">दुकानदार / कामगार — अपनी दुकान या सेवा जोड़ें</span>
            <span className="mt-3 inline-flex rounded-lg bg-blue-700 px-3 py-1.5 text-sm font-extrabold text-white">Register Now →</span>
            <span className="mt-1 block text-xs font-semibold text-blue-700">Shop &amp; Services / दुकान और सेवाएं</span>
          </span>
        </button>
      </div>

      <section className="mt-10 space-y-2 text-sm text-gray-600">
        <h2 className="text-base font-semibold text-gray-800">Why Local Market? / क्यों लोकल मार्केट?</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Live rates from shops near you / पास की दुकानों के लाइव रेट</li>
          <li>Today&apos;s lowest price / आज का सबसे सस्ता भाव</li>
          <li>Electrician, carpenter, teacher &amp; more / इलेक्ट्रीशियन, बढ़ई, शिक्षक और भी</li>
        </ul>
      </section>

      <p className="mt-auto pt-8 text-center text-xs text-gray-400">Login with Email OTP or Password · OTP या password से लॉगिन</p>
    </main>
  );
}
