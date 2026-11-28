"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import CustomerForm from "@/components/CustomerForm";
import ShopForm from "@/components/ShopForm";
import { getSupabase } from "@/lib/supabase";
import { ROLE_KEY } from "@/lib/nav";
import { isServiceCategory } from "@/lib/categories";

export default function Register() {
  const router = useRouter();
  const [role, setRole] = useState<"customer" | "shop_owner" | null>(null);
  const [uid, setUid] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    (async () => {
      const { data: { session } } = await getSupabase().auth.getSession();
      if (!session) { router.replace("/"); return; }
      setUid(session.user.id);
      setEmail(session.user.email ?? "");
      let r: string | null = null;
      try { r = localStorage.getItem(ROLE_KEY); } catch { /* ignore */ }
      setRole(r === "shop_owner" ? "shop_owner" : r === "customer" ? "customer" : (session.user.user_metadata?.role as "customer" | "shop_owner") ?? "customer");
    })();
  }, [router]);

  if (!role) return <div className="p-6">Loading… / लोड हो रहा है…</div>;

  return (
    <main className="px-5 py-6">
      <h1 className="text-xl font-bold">
        {role === "customer" ? "Customer Registration" : "Shop Owner & Mistri Registration"}
        <span className="block text-base text-gray-700">{role === "customer" ? "ग्राहक पंजीकरण" : "दुकानदार और मिस्त्री पंजीकरण"}</span>
      </h1>
      <div className="mt-5">
        {role === "customer" ? (
          <CustomerForm role="customer" email={email} userId={uid} submitLabel="Submit / दर्ज करें" onDone={() => router.replace("/customer")} />
        ) : (
          <ShopForm userId={uid} email={email} submitLabel="Submit / दर्ज करें"
            onDone={(s) => router.replace(s.categories.some((c) => !isServiceCategory(c)) ? "/shop/items" : "/shop")} />
        )}
      </div>
      <button onClick={async () => { await getSupabase().auth.signOut(); router.replace("/"); }} className="mt-6 w-full text-center text-xs text-gray-500 underline">
        Use different email / दूसरा ईमेल इस्तेमाल करें
      </button>
    </main>
  );
}
