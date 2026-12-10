"use client";
import { useLanguage } from "@/components/LanguageProvider";
import { useRouter } from "next/navigation";
import { ROLE_KEY } from "@/lib/nav";

// Landing + Role Selection: only two choices.
export default function Landing() {
  const { language, bi } = useLanguage();
  const router = useRouter();

  const choose = (role: "customer" | "shop_owner") => {
    try { localStorage.setItem(ROLE_KEY, role); } catch { /* ignore */ }
    router.push("/login");
  };

  return (
    <main className="flex min-h-screen flex-col px-5 py-10">
      <div className="text-center">
        <div className="text-5xl">🏪</div>
        <h1 className="lm-display-heading mt-3 text-3xl font-extrabold text-blue-800">
          {language === "hi" ? "लोकल मार्केट" : "Local Market"}
        </h1>
        <p className="mt-3 text-sm text-gray-600">
          {language === "hi" ? "2 किमी में पास की दुकान, सस्ता भाव और मिस्त्री" : "Nearby shops, cheapest rates & mistri within 2 km"}
        </p>
      </div>

      <div className="mt-10 space-y-4">
        <button
          onClick={() => choose("customer")}
          className="w-full rounded-2xl bg-blue-700 p-5 text-left text-white shadow active:scale-[0.99]"
        >
          <span className="text-lg font-bold">🛒 {language === "hi" ? "ग्राहक ID बनाएं" : "Customer ID Create"}</span>
          <span className="block text-base">{language === "hi" ? "खरीदारी करने के लिए" : "For buying"}</span>
        </button>

        <button
          onClick={() => choose("shop_owner")}
          className="w-full rounded-2xl border-2 border-blue-700 bg-white p-5 text-left text-blue-800 shadow active:scale-[0.99]"
        >
          <span className="text-lg font-bold">🧰 {language === "hi" ? "दुकानदार और मिस्त्री ID बनाएं" : "Shop Owner & Mistri ID Create"}</span>
          <span className="block text-base">{language === "hi" ? "दुकान या सेवा जोड़ने के लिए" : "To add a shop or service"}</span>
        </button>
      </div>

      <section className="mt-10 space-y-2 text-sm text-gray-600">
        <h2 className="lm-display-heading text-base font-extrabold text-gray-800">{language === "hi" ? "क्यों लोकल मार्केट?" : "Why Local Market?"}</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>{language === "hi" ? "पास की दुकानों के लाइव रेट" : "Live rates from shops near you"}</li>
          <li>{language === "hi" ? "आज का सबसे सस्ता भाव" : "Today&apos;s lowest price"}</li>
          <li>{language === "hi" ? "इलेक्ट्रीशियन, बढ़ई, शिक्षक और भी" : "Electrician, carpenter, teacher &amp; more"}</li>
        </ul>
      </section>

      <p className="mt-auto pt-8 text-center text-xs text-gray-400">{language === "hi" ? "Email OTP या पासवर्ड से लॉगिन" : "Login with Email OTP or Password"}</p>
    </main>
  );
}
