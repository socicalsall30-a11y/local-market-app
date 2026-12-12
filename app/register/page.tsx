"use client";
import { useLanguage } from "@/components/LanguageProvider";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import CustomerForm from "@/components/CustomerForm";
import ShopForm from "@/components/ShopForm";
import { getSupabase } from "@/lib/supabase";
import { ROLE_KEY } from "@/lib/nav";
import { isServiceCategory } from "@/lib/categories";

export default function Register() {
  const { language, bi } = useLanguage();
  const router = useRouter();
  const [role, setRole] = useState<"customer" | "shop_owner" | null>(null);
  const [uid, setUid] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data: { session }, error: sessionError } = await getSupabase().auth.getSession();
      if (!active) return;
      if (sessionError) { setError(sessionError.message); return; }
      if (!session) { router.replace("/login"); return; }
      setUid(session.user.id);
      setEmail(session.user.email ?? "");

      const { data: profile, error: profileError } = await getSupabase()
        .from("profiles").select("role").eq("id", session.user.id).maybeSingle();
      if (!active) return;
      if (profileError) { setError(profileError.message); return; }
      if (profile?.role === "admin") { router.replace("/admin"); return; }

      const { data: existingShop, error: shopError } = await getSupabase()
        .from("shops").select("id").eq("owner_id", session.user.id).maybeSingle();
      if (!active) return;
      if (shopError) { setError(shopError.message); return; }
      if (existingShop) { router.replace("/shop"); return; }
      if (profile?.role === "customer") { router.replace("/customer"); return; }

      if (profile?.role === "shop_owner") {
        setRole("shop_owner");
        return;
      }
      const metadataRole = session.user.user_metadata?.role;
      let storedRole: string | null = null;
      try { storedRole = localStorage.getItem(ROLE_KEY); } catch { /* ignore */ }
      const selected = metadataRole === "shop_owner" || metadataRole === "customer"
        ? metadataRole
        : storedRole === "shop_owner" || storedRole === "customer" ? storedRole : "customer";
      setRole(selected);
    })().catch((loadError: unknown) => {
      if (active) setError(loadError instanceof Error ? loadError.message : String(loadError));
    });
    return () => { active = false; };
  }, [router]);

  if (error) return <main className="p-6"><p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">{language === "hi" ? "पंजीकरण लोड नहीं हुआ" : "Could not load registration"}: {error}</p></main>;
  if (!role) return <div className="p-6">{language === "hi" ? "लोड हो रहा है…" : "Loading…"}</div>;

  return (
    <main className="px-5 py-6">
      <h1 className="lm-display-heading text-xl font-extrabold">
        {language === "hi" ? (role === "customer" ? "ग्राहक पंजीकरण" : "दुकानदार और मिस्त्री पंजीकरण") : (role === "customer" ? "Customer Registration" : "Shop Owner & Mistri Registration")}
      </h1>
      <div className="mt-5">
        {role === "customer" ? (
          <CustomerForm role="customer" email={email} userId={uid} submitLabel={bi("Submit / दर्ज करें")} onDone={() => router.replace("/customer")} />
        ) : (
          <ShopForm userId={uid} email={email} submitLabel={bi("Submit / दर्ज करें")}
            onDone={(shop) => router.replace(shop.categories.some((category) => !isServiceCategory(category)) ? "/shop/items" : "/shop")} />
        )}
      </div>
      <button type="button" onClick={async () => { await getSupabase().auth.signOut(); router.replace("/"); }} className="mt-6 w-full text-center text-xs text-gray-500 underline">{language === "hi" ? "दूसरा ईमेल इस्तेमाल करें" : "Use different email"}</button>
    </main>
  );
}
