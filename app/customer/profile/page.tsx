"use client";
import { useLanguage } from "@/components/LanguageProvider";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CustomerNav } from "@/components/Nav";
import CustomerForm from "@/components/CustomerForm";
import { SkeletonList } from "@/components/ui";
import { getSupabase } from "@/lib/supabase";
import type { Profile } from "@/lib/types";

export default function CustomerProfile() {
  const { language, bi } = useLanguage();
  const router = useRouter();
  const [p, setP] = useState<Profile | null>(null);
  const [email, setEmail] = useState("");
  const [uid, setUid] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    (async () => {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) { router.replace("/"); return; }
      setUid(session.user.id); setEmail(session.user.email ?? "");
      const { data } = await sb.from("profiles").select("*").eq("id", session.user.id).maybeSingle();
      setP((data as Profile) ?? null);
    })();
  }, [router]);

  async function logout() {
    await getSupabase().auth.signOut();
    router.replace("/");
  }

  return (
    <div className="pb-24">
      <header className="bg-blue-700 px-4 py-3 font-bold text-white">{language === "hi" ? "प्रोफ़ाइल" : "Profile"}</header>
      {!p ? <SkeletonList /> : (
        <div className="space-y-4 p-4">
          <CustomerForm role={p.role === "shop_owner" ? "shop_owner" : "customer"} initial={p} email={email} userId={uid}
            submitLabel={bi("Save Changes / बदलाव सेव करें")} onDone={() => setSaved(true)} />
          {saved && <p className="text-sm text-green-700">{language === "hi" ? "सेव हो गया" : "Saved ✔"}</p>}
          <button onClick={logout} className="w-full rounded-xl border-2 border-red-500 py-3 font-semibold text-red-600">{language === "hi" ? "लॉग आउट" : "Logout"}</button>
        </div>
      )}
      <CustomerNav />
    </div>
  );
}
