"use client";
import { useLanguage } from "@/components/LanguageProvider";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShopNav } from "@/components/Nav";
import ShopForm from "@/components/ShopForm";
import { SkeletonList } from "@/components/ui";
import { useShop } from "@/lib/useShop";
import { getSupabase } from "@/lib/supabase";

export default function ShopProfile() {
  const { language, bi } = useLanguage();
  const router = useRouter();
  const { shop, setShop, loading } = useShop();
  const [email, setEmail] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getSupabase().auth.getSession().then(({ data }) => setEmail(data.session?.user.email ?? ""));
  }, []);

  if (loading || !shop || email === null) return <SkeletonList />;

  return (
    <div className="pb-24">
      <header className="bg-blue-700 px-4 py-3 font-bold text-white">{language === "hi" ? "प्रोफ़ाइल बदलें" : "Profile Edit"}</header>
      <div className="space-y-4 p-4">
        <ShopForm userId={shop.owner_id} email={email} initial={shop} submitLabel={bi("Save Changes / बदलाव सेव करें")}
          onDone={(s) => { setShop(s); setSaved(true); }} />
        {saved && <p className="text-sm text-green-700">{language === "hi" ? "सेव हो गया" : "Saved ✔"}</p>}
        <button onClick={async () => { await getSupabase().auth.signOut(); router.replace("/"); }}
          className="w-full rounded-xl border-2 border-red-500 py-3 font-semibold text-red-600">{language === "hi" ? "लॉग आउट" : "Logout"}</button>
      </div>
      <ShopNav />
    </div>
  );
}
