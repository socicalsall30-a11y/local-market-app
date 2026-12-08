"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import OtpInput from "./OtpInput";
import LocalMarketLoader from "./LocalMarketLoader";
import ServiceBackdrop from "./ServiceBackdrop";
import MoreMenu from "./MoreMenu";
import { DeveloperCredit, LanguageSwitcher, useLanguage } from "./LanguageProvider";
import { useCountdown } from "@/hooks/useCountdown";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { authErrorMessage, otpErrorMessage, type AuthLikeError } from "@/lib/errors";
import { ROLE_KEY, routeAfterLogin } from "@/lib/nav";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const REQUEST_TIMEOUT_MS = 15000;
const OTP_RESEND_SECONDS = 30;
type Flow = "signup" | "signin" | "forgot";

function withTimeout<T>(promise: Promise<T>, ms = REQUEST_TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error("Authentication request timed out. Check your connection and try again.")), ms);
    promise.then(
      (value) => { window.clearTimeout(timer); resolve(value); },
      (error) => { window.clearTimeout(timer); reject(error); }
    );
  });
}

function storedRole(): "customer" | "shop_owner" {
  try { return localStorage.getItem(ROLE_KEY) === "shop_owner" ? "shop_owner" : "customer"; }
  catch { return "customer"; }
}

const quickLinks = [
  { id: "fast_food", icon: "🍔", en: "Fast Food", hi: "फास्ट फूड" },
  { id: "general_store", icon: "🛒", en: "General Store", hi: "किराना दुकान" },
  { id: "shop", icon: "🏪", en: "Shop", hi: "दुकान" },
  { id: "car_driver", icon: "🚲", en: "Bike / Car Ride", hi: "बाइक / कार यात्रा" },
  { id: "teacher", icon: "🧰", en: "Services", hi: "सेवाएं" },
  { id: "all", icon: "⋯", en: "More…", hi: "और…" },
];

export default function LoginForm() {
  const router = useRouter();
  const { language, t } = useLanguage();
  const [flow, setFlow] = useState<Flow>("signup");
  const [role, setRole] = useState<"customer" | "shop_owner">("customer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [createPassword, setCreatePassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpSentForEmail, setOtpSentForEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { left, start, running } = useCountdown(OTP_RESEND_SECONDS);

  const cleanEmail = email.trim().toLowerCase();
  const emailValid = EMAIL_RE.test(cleanEmail);
  const otpReady = otpSentForEmail === cleanEmail;
  const passwordValid = password.length >= 6;
  const createPasswordValid = createPassword.length >= 6;
  const newPasswordValid = newPassword.length >= 6;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedRole = params.get("role");
    const selected = requestedRole === "shop_owner" || requestedRole === "customer" ? requestedRole : storedRole();
    setRole(selected);
    try {
      localStorage.setItem(ROLE_KEY, selected);
      const category = params.get("category");
      if (category) localStorage.setItem(selected === "shop_owner" ? "lm_provider_category" : "lm_customer_category", category);
    } catch { /* local storage is an optional redirect aid */ }
    if (isSupabaseConfigured) void routeAfterLogin(router);
  }, [router]);

  function resetMessages() { setError(null); setNotice(null); }

  function chooseFlow(next: Flow) {
    setFlow(next);
    setOtp("");
    setOtpSentForEmail(null);
    setPassword("");
    setCreatePassword("");
    setNewPassword("");
    setShowPassword(false);
    resetMessages();
  }

  function changeEmail(value: string) {
    setEmail(value);
    if (value.trim().toLowerCase() !== otpSentForEmail) {
      setOtp("");
      setOtpSentForEmail(null);
    }
    resetMessages();
  }

  function handleError(err: unknown) {
    setError(language === "hi" ? "प्रमाणीकरण पूरा नहीं हो सका। अपना इंटरनेट जाँचें और फिर कोशिश करें।" : authErrorMessage(err as AuthLikeError));
  }

  async function sendSignupCode() {
    resetMessages();
    if (!isSupabaseConfigured) return setError(t("Email authentication is not configured.", "ईमेल प्रमाणीकरण सेट नहीं है।"));
    if (!emailValid) return setError(t("Enter a valid email address.", "सही ईमेल पता लिखें।"));
    if (!createPasswordValid) return setError(t("Create a password with at least 6 characters first.", "पहले कम से कम 6 अक्षरों का पासवर्ड बनाएं।"));

    setLoading(true);
    try {
      const result = await withTimeout(getSupabase().auth.signInWithOtp({
        email: cleanEmail,
        options: { shouldCreateUser: true, data: { role } },
      }));
      if (result.error) { setError(language === "hi" ? "ईमेल कोड नहीं भेजा जा सका। ईमेल जाँचकर फिर कोशिश करें।" : otpErrorMessage(result.error).text); return; }
      setOtp("");
      setOtpSentForEmail(cleanEmail);
      start(OTP_RESEND_SECONDS);
      setNotice(t("A six-digit code was sent. Check your inbox and Spam folder.", "छह अंकों का कोड भेजा गया है। इनबॉक्स और स्पैम फ़ोल्डर देखें।"));
    } catch (err) { handleError(err); }
    finally { setLoading(false); }
  }

  async function sendForgotCode() {
    resetMessages();
    if (!isSupabaseConfigured) return setError(t("Email authentication is not configured.", "ईमेल प्रमाणीकरण सेट नहीं है।"));
    if (!emailValid) return setError(t("Enter the registered email address.", "पंजीकृत ईमेल पता लिखें।"));

    setLoading(true);
    try {
      const result = await withTimeout(getSupabase().auth.signInWithOtp({ email: cleanEmail, options: { shouldCreateUser: false } }));
      if (result.error) { setError(language === "hi" ? "पासवर्ड बदलने का कोड नहीं भेजा जा सका।" : otpErrorMessage(result.error).text); return; }
      setOtp("");
      setOtpSentForEmail(cleanEmail);
      start(OTP_RESEND_SECONDS);
      setNotice(t("Password reset code sent. Check your inbox.", "पासवर्ड बदलने का कोड भेजा गया है। इनबॉक्स देखें।"));
    } catch (err) { handleError(err); }
    finally { setLoading(false); }
  }

  async function resendCode() {
    if (!otpReady || running || loading) return;
    if (flow === "forgot") return sendForgotCode();

    resetMessages();
    setLoading(true);
    try {
      const sb = getSupabase();
      const resent = await withTimeout(sb.auth.resend({ type: "signup", email: cleanEmail }));
      if (resent.error) {
        const message = (resent.error.message || "").toLowerCase();
        if (message.includes("rate limit") || message.includes("too many") || message.includes("captcha")) {
          setError(language === "hi" ? "बहुत जल्दी अनुरोध हुआ। कुछ देर बाद फिर कोशिश करें।" : otpErrorMessage(resent.error).text);
          return;
        }
        const fallback = await withTimeout(sb.auth.signInWithOtp({ email: cleanEmail, options: { shouldCreateUser: true, data: { role } } }));
        if (fallback.error) { setError(language === "hi" ? "नया कोड नहीं भेजा जा सका।" : otpErrorMessage(fallback.error).text); return; }
      }
      setOtp("");
      start(OTP_RESEND_SECONDS);
      setNotice(t("A new code was sent to your email.", "आपके ईमेल पर नया कोड भेजा गया है।"));
    } catch (err) { handleError(err); }
    finally { setLoading(false); }
  }

  async function verify() {
    if (!otpReady || otp.length !== 6 || loading) return;
    resetMessages();
    if (flow === "signup" && !createPasswordValid) return setError(t("Create a password with at least 6 characters first.", "पहले कम से कम 6 अक्षरों का पासवर्ड बनाएं।"));
    if (flow === "forgot" && !newPasswordValid) return setError(t("New password must be at least 6 characters.", "नया पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।"));

    setLoading(true);
    try {
      const result = await withTimeout(getSupabase().auth.verifyOtp({ email: cleanEmail, token: otp, type: "email" }));
      if (result.error) {
        setOtp("");
        setError(language === "hi" ? "कोड सही नहीं है या उसकी समय-सीमा समाप्त हो गई है।" : otpErrorMessage(result.error).text);
        return;
      }
      if (flow === "forgot") {
        const updated = await withTimeout(getSupabase().auth.updateUser({ password: newPassword }));
        if (updated.error) { setError(language === "hi" ? "पासवर्ड बदला नहीं जा सका।" : authErrorMessage(updated.error)); return; }
        setNotice(t("Password reset. Signing you in…", "पासवर्ड बदल गया। साइन इन किया जा रहा है…"));
      } else {
        const updated = await withTimeout(getSupabase().auth.updateUser({ password: createPassword, data: { role } }));
        if (updated.error) { setError(language === "hi" ? "खाता पूरा नहीं हो सका। पासवर्ड जाँचकर फिर कोशिश करें।" : authErrorMessage(updated.error)); return; }
      }
      await routeAfterLogin(router);
    } catch (err) { setOtp(""); handleError(err); }
    finally { setLoading(false); }
  }

  async function submitSignin() {
    resetMessages();
    if (!emailValid) return setError(t("Enter a valid email address.", "सही ईमेल पता लिखें।"));
    if (!passwordValid) return setError(t("Password must be at least 6 characters.", "पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।"));
    setLoading(true);
    try {
      const result = await withTimeout(getSupabase().auth.signInWithPassword({ email: cleanEmail, password }));
      if (result.error) { setError(language === "hi" ? "ईमेल या पासवर्ड सही नहीं है।" : authErrorMessage(result.error)); return; }
      await routeAfterLogin(router);
    } catch (err) { handleError(err); }
    finally { setLoading(false); }
  }

  async function continueWithGoogle() {
    resetMessages();
    if (!isSupabaseConfigured) return setError(t("Email authentication is not configured.", "ईमेल प्रमाणीकरण सेट नहीं है।"));
    setLoading(true);
    try {
      const redirect = new URL("/login", window.location.origin);
      redirect.searchParams.set("role", role);
      try {
        const category = localStorage.getItem("lm_provider_category");
        if (role === "shop_owner" && category) redirect.searchParams.set("category", category);
      } catch { /* provider category is an optional redirect hint */ }
      const { error: oauthError } = await withTimeout(getSupabase().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: redirect.toString() },
      }));
      if (oauthError) setError(language === "hi" ? "Google से साइन इन नहीं हो सका। फिर कोशिश करें।" : authErrorMessage(oauthError));
    } catch (err) { handleError(err); }
    finally { setLoading(false); }
  }

  function browseCategory(category: string) {
    try {
      localStorage.setItem(ROLE_KEY, "customer");
      localStorage.setItem("lm_customer_category", category);
    } catch { /* optional preference */ }
    router.push(category === "all" ? "/customer" : `/customer?category=${encodeURIComponent(category)}`);
  }

  const title = flow === "signup"
    ? role === "customer" ? t("Create Your Customer Account", "अपना ग्राहक खाता बनाएं") : t("Create Your Provider Account", "अपना सेवा प्रदाता खाता बनाएं")
    : flow === "forgot" ? t("Reset Password", "पासवर्ड बदलें")
      : t("Welcome Back", "वापसी पर स्वागत है");

  return (
    <main className="lm-login-shell lm-customer-auth-shell">
      <ServiceBackdrop />
      <section className="lm-login-card lm-customer-auth-card rounded-[1.75rem] bg-white/95 shadow-2xl backdrop-blur-md" aria-labelledby="login-title">
        <div className="flex items-center justify-between gap-3">
          <button type="button" onClick={() => router.push("/")} className="lm-back-link">← {t("Back", "वापस")}</button>
          <div className="flex items-center gap-2"><LanguageSwitcher /><MoreMenu triggerClassName="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-bold text-slate-700 shadow-sm" /></div>
        </div>

        <div className="lm-customer-auth-brand mt-4 flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-700 text-2xl text-white shadow" aria-hidden="true">🛍️</span>
          <div><p className="text-lg font-black leading-tight"><span className="text-blue-700">Local</span> <span className="text-orange-500">Market</span></p><p className="mt-0.5 text-[10px] font-semibold text-slate-500">{t("Buy • Sell • Get Services", "खरीदें • बेचें • सेवाएं पाएं")}</p></div>
        </div>

        <section className="lm-customer-hero lm-customer-auth-hero mt-4 overflow-hidden rounded-2xl border border-sky-100 bg-gradient-to-br from-sky-100 via-white to-orange-50 p-4" aria-label={t("Local marketplace introduction", "स्थानीय बाज़ार परिचय")}>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0"><p className="text-[9px] font-black uppercase tracking-[.18em] text-orange-600">{role === "customer" ? t("YOUR NEIGHBOURHOOD BAZAAR", "आपके पड़ोस का बाज़ार") : t("PROVIDER REGISTRATION", "सेवा प्रदाता पंजीकरण")}</p><h1 className="mt-1 text-lg font-black leading-tight text-blue-950 sm:text-xl">{role === "customer" ? t("Your City's Local Online Market", "आपके शहर का अपना ऑनलाइन बाज़ार") : t("List your shop, service, or skill", "अपनी दुकान, सेवा या कौशल सूचीबद्ध करें")}</h1></div>
            <div className="lm-customer-hero-art grid h-16 w-20 shrink-0 place-items-center rounded-2xl bg-white text-4xl shadow-sm" aria-hidden="true">{role === "customer" ? "🏪🛍️" : "🧰🏪"}</div>
          </div>
          {role === "customer" && <div className="lm-customer-hero-categories mt-3 flex flex-wrap gap-1.5" aria-label={t("Popular local categories", "लोकप्रिय स्थानीय श्रेणियां")}>
            {[{ icon: "👩‍🏫", label: t("Teacher", "शिक्षक") }, { icon: "🧹", label: t("Cleaner", "सफ़ाईकर्मी") }, { icon: "🪚", label: t("Carpenter", "बढ़ई") }, { icon: "🛵", label: t("Delivery Boy", "डिलीवरी कर्मी") }, { icon: "🍗", label: t("Chicken Shop", "चिकन दुकान") }, { icon: "🐟", label: t("Fish Shop", "मछली दुकान") }].map((item) => <span key={item.label} className="rounded-full border border-white bg-white/85 px-2 py-1 text-[9px] font-bold text-slate-700 shadow-sm"><span aria-hidden="true">{item.icon} </span>{item.label}</span>)}
          </div>}
        </section>

        <div className="lm-customer-auth-heading mt-5 flex items-center justify-between gap-2">
          <div><p className="text-[10px] font-black uppercase tracking-[.17em] text-blue-700">{role === "customer" ? t("CUSTOMER ACCESS", "ग्राहक प्रवेश") : t("PROVIDER ACCESS", "प्रदाता प्रवेश")}</p><h2 id="login-title" className="lm-customer-auth-title mt-1 text-xl font-black tracking-tight text-slate-950">{title}</h2></div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[9px] font-bold text-emerald-800">🔒 {t("Secure", "सुरक्षित")}</span>
        </div>

        {flow !== "forgot" ? (
          <div className="lm-auth-tabs mt-4" role="tablist" aria-label={t("Authentication mode", "प्रमाणीकरण विधि")}>
            <button type="button" role="tab" aria-selected={flow === "signup"} onClick={() => chooseFlow("signup")} className={flow === "signup" ? "lm-auth-tab lm-auth-tab-active" : "lm-auth-tab"}>{t("Sign Up", "खाता बनाएं")}</button>
            <button type="button" role="tab" aria-selected={flow === "signin"} onClick={() => chooseFlow("signin")} className={flow === "signin" ? "lm-auth-tab lm-auth-tab-active" : "lm-auth-tab"}>{t("Sign In", "साइन इन")}</button>
          </div>
        ) : <button type="button" onClick={() => chooseFlow("signin")} className="mt-3 text-sm font-bold text-blue-800 underline">{t("Back to Sign In", "साइन इन पर वापस जाएं")}</button>}

        <div className="lm-customer-auth-form mt-4 space-y-3.5">
          {flow === "forgot" && <p className="text-sm text-slate-600">{t("Enter your registered email and new password.", "अपना पंजीकृत ईमेल और नया पासवर्ड लिखें।")}</p>}
          <label className="lm-field">
            <span>{t("Email ID", "ईमेल पता")}</span>
            <input type="email" inputMode="email" autoComplete="email" autoFocus value={email} onChange={(event) => changeEmail(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") flow === "signup" ? sendSignupCode() : flow === "forgot" ? sendForgotCode() : submitSignin(); }} placeholder="example@gmail.com" />
          </label>

          {flow !== "signin" && (
            <div className="flex flex-wrap items-center gap-2" aria-live="polite">
              {!otpReady ? <button type="button" onClick={flow === "signup" ? sendSignupCode : sendForgotCode} disabled={!emailValid || loading || (flow === "signup" && !createPasswordValid)} className="lm-primary-button flex-1">{loading ? t("Please wait…", "कृपया प्रतीक्षा करें…") : flow === "signup" ? t("Get OTP", "कोड भेजें") : t("Send Reset Code", "बदलाव कोड भेजें")}</button>
                : running ? <button type="button" disabled className="lm-primary-button flex-1 opacity-70">{t("Resend in", "फिर भेजें")}: 00:{String(left).padStart(2, "0")}</button>
                  : <button type="button" onClick={() => void resendCode()} disabled={loading} className="lm-primary-button flex-1">{loading ? t("Please wait…", "कृपया प्रतीक्षा करें…") : t("Resend OTP", "कोड फिर भेजें")}</button>}
              {otpReady && <span className="text-[10px] font-semibold text-emerald-700">{t("Code sent", "कोड भेज दिया गया")}</span>}
            </div>
          )}

          {flow === "signup" && (
            <>
              <label className="lm-field">
                <span>{t("Create Password", "पासवर्ड बनाएं")} <em className="font-normal text-slate-500">{t("(at least 6 characters)", "(कम से कम 6 अक्षर)")}</em></span>
                <div className="relative"><input className="pr-20" type={showPassword ? "text" : "password"} autoComplete="new-password" value={createPassword} onChange={(event) => setCreatePassword(event.target.value)} placeholder={t("At least 6 characters", "कम से कम 6 अक्षर")} /><button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs font-bold text-blue-700">{showPassword ? t("Hide", "छिपाएं") : t("Show", "दिखाएं")}</button></div>
              </label>
              <div className="lm-customer-auth-otp rounded-2xl border border-blue-100 bg-blue-50/60 px-3 py-3">
                <p className="lm-customer-auth-otp-title mb-2 text-center text-xs font-extrabold text-blue-950">{t("Enter the 6-digit email code", "ईमेल पर आया 6 अंकों का कोड लिखें")}</p>
                <OtpInput value={otp} onChange={setOtp} disabled={loading || !otpReady} hasError={!!error} autoFocus={otpReady} />
              </div>
              <button type="button" onClick={() => void verify()} disabled={!otpReady || otp.length !== 6 || loading || !createPasswordValid} className="lm-primary-button lm-customer-auth-create flex items-center justify-center gap-2"><span aria-hidden="true">＋</span>{loading ? t("Checking…", "जाँच हो रही है…") : t("Create Account", "खाता बनाएं")}</button>
            </>
          )}

          {flow === "forgot" && (
            <>
              <label className="lm-field"><span>{t("New Password", "नया पासवर्ड")}</span><div className="relative"><input className="pr-20" type={showPassword ? "text" : "password"} autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder={t("At least 6 characters", "कम से कम 6 अक्षर")} /><button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs font-bold text-blue-700">{showPassword ? t("Hide", "छिपाएं") : t("Show", "दिखाएं")}</button></div></label>
              <div className="rounded-2xl border border-blue-100 bg-blue-50/60 px-3 py-3"><OtpInput value={otp} onChange={setOtp} disabled={loading || !otpReady} hasError={!!error} autoFocus={otpReady} /></div>
              <button type="button" onClick={() => void verify()} disabled={!otpReady || otp.length !== 6 || loading || !newPasswordValid} className="lm-primary-button">{loading ? t("Checking…", "जाँच हो रही है…") : t("Verify and Reset Password", "सत्यापित करके पासवर्ड बदलें")}</button>
            </>
          )}

          {flow === "signin" && (
            <>
              <label className="lm-field"><span>{t("Password", "पासवर्ड")}</span><div className="relative"><input className="pr-20" type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder={t("Enter your password", "अपना पासवर्ड लिखें")} /><button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs font-bold text-blue-700">{showPassword ? t("Hide", "छिपाएं") : t("Show", "दिखाएं")}</button></div></label>
              <button type="button" onClick={() => void submitSignin()} disabled={!emailValid || !passwordValid || loading} className="lm-primary-button">{loading ? t("Please wait…", "कृपया प्रतीक्षा करें…") : t("Sign In", "साइन इन")}</button>
              <button type="button" onClick={() => chooseFlow("forgot")} className="w-full text-center text-sm font-bold text-slate-700 underline">{t("Forgot Password?", "पासवर्ड भूल गए?")}</button>
            </>
          )}

          {error && <p role="alert" className="lm-alert lm-alert-error">{error}</p>}
          {notice && <p role="status" className="lm-alert lm-alert-success">{notice}</p>}

          {flow !== "forgot" && (
            <>
              <div className="flex items-center gap-3 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-slate-400"><span className="h-px flex-1 bg-slate-200" />{t("or", "या")}<span className="h-px flex-1 bg-slate-200" /></div>
              <button type="button" onClick={() => void continueWithGoogle()} disabled={loading} className="w-full rounded-xl border border-slate-300 bg-white py-3 text-sm font-extrabold text-slate-900 transition hover:border-blue-700 hover:text-blue-800 disabled:cursor-not-allowed disabled:opacity-50"><span className="mr-2" aria-hidden="true">G</span>{t("Continue with Google", "Google से जारी रखें")}</button>
              <p className="text-center text-xs font-semibold text-slate-500">{flow === "signup" ? t("New customers receive a six-digit email code.", "नए ग्राहकों को छह अंकों का ईमेल कोड मिलेगा।") : t("Sign in using your registered email and password.", "पंजीकृत ईमेल और पासवर्ड से साइन इन करें।")}</p>
            </>
          )}
        </div>

        {role === "customer" && flow !== "forgot" && <div className="mt-4 border-t border-slate-100 pt-3">
          <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[.12em] text-slate-500">{t("Browse local categories", "स्थानीय श्रेणियां देखें")}</p>
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">{quickLinks.map((item) => <button key={item.id} type="button" onClick={() => browseCategory(item.id)} className="flex min-h-12 flex-col items-center justify-center rounded-xl border border-slate-100 bg-slate-50 px-1 py-1 text-center text-[9px] font-bold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50"><span className="text-base" aria-hidden="true">{item.icon}</span>{language === "hi" ? item.hi : item.en}</button>)}</div>
        </div>}

        <p className="mt-4 text-center text-[11px] font-semibold text-slate-600">{flow === "signup" ? <>{t("Already have an account?", "पहले से खाता है?")} <button type="button" onClick={() => chooseFlow("signin")} className="font-extrabold text-blue-700 underline">{t("Sign In", "साइन इन")} →</button></> : flow === "signin" ? <>{t("New to Local Market?", "लोकल मार्केट पर नए हैं?")} <button type="button" onClick={() => chooseFlow("signup")} className="font-extrabold text-blue-700 underline">{t("Sign Up", "खाता बनाएं")} →</button></> : null}</p>
        <p className="mt-4 text-center text-[10px] font-bold text-slate-400">{t("— Local Market — For Everyone, For Every Need —", "— लोकल मार्केट — सबके लिए, हर ज़रूरत के लिए —")}</p>
        {loading && <div className="lm-loader-overlay"><LocalMarketLoader label={t("Local Market is loading", "लोकल मार्केट खुल रहा है")} /><span>{t("Working securely…", "सुरक्षित रूप से काम हो रहा है…")}</span></div>}
        <DeveloperCredit className="mt-4 text-center" />
      </section>
    </main>
  );
}
