"use client";
import { useRouter } from "next/navigation";
import { ROLE_KEY } from "@/lib/nav";

// Landing + Role Selection: only two choices.
export default function Landing() {
  const router = useRouter();

  const choose = (role: "customer" | "shop_owner") => {
    try { localStorage.setItem(ROLE_KEY, role); } catch { /* ignore */ }
    router.push("/login");
  };

  return (
    <main className="flex min-h-screen flex-col px-5 py-10">
      <div className="text-center">
        <div className="text-5xl">🏪</div>
        <h1 className="mt-3 text-3xl font-extrabold text-blue-800">
          Local Market
          <span className="block text-xl font-bold text-blue-700">लोकल मार्केट</span>
        </h1>
        <p className="mt-3 text-sm text-gray-600">
          Nearby shops, cheapest rates &amp; mistri within 2 km
          <br />
          2 किमी में पास की दुकान, सस्ता भाव और मिस्त्री
        </p>
      </div>

      <div className="mt-10 space-y-4">
        <button
          onClick={() => choose("customer")}
          className="w-full rounded-2xl bg-blue-700 p-5 text-left text-white shadow active:scale-[0.99]"
        >
          <span className="text-lg font-bold">🛒 Customer ID Create</span>
          <span className="block text-base">ग्राहक – खरीदारी करने के लिए</span>
        </button>

        <button
          onClick={() => choose("shop_owner")}
          className="w-full rounded-2xl border-2 border-blue-700 bg-white p-5 text-left text-blue-800 shadow active:scale-[0.99]"
        >
          <span className="text-lg font-bold">🧰 Shop Owner &amp; Mistri ID Create</span>
          <span className="block text-base">दुकानदार और मिस्त्री – दुकान या सेवा जोड़ने के लिए</span>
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
