"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import OtpInput from "./OtpInput";
import LocalMarketLoader from "./LocalMarketLoader";
import ServiceBackdrop from "./ServiceBackdrop";
import { DeveloperCredit, LanguageSwitcher, useLanguage } from "./LanguageProvider";
import { useCountdown } from "@/hooks/useCountdown";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { authErrorMessage, otpErrorMessage, type AuthLikeError } from "@/lib/errors";
import { ROLE_KEY, routeAfterLogin } from "@/lib/nav";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const REQUEST_TIMEOUT_MS = 15000;
type Flow = "signup" | "signin" | "forgot";
type Step = "email" | "otp";

function withTimeout<T>(promise: Promise<T>, ms = REQUEST_TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error("Supabase request timed out after 15 seconds. Check your Supabase URL, email provider, and internet connection.")), ms);
    promise.then(resolve, reject).finally(() => window.clearTimeout(timer));
  });
}
function selectedRole(): "customer" | "shop_owner" {
  try { return localStorage.getItem(ROLE_KEY) === "shop_owner" ? "shop_owner" : "customer"; } catch { return "customer"; }
}
function looksLikeMissingUser(error: AuthLikeError) {
  const text = `${error.code ?? ""} ${error.message ?? ""}`.toLowerCase();
  return text.includes("not found") || text.includes("does not exist") || text.includes("user not found") || text.includes("signup is disabled");
}

export default function LoginForm() {
  const router = useRouter();
  const { t } = useLanguage();
  const [flow, setFlow] = useState<Flow>("signup");
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [createPassword, setCreatePassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { left, start, running } = useCountdown(30);
  const cleanEmail = email.trim().toLowerCase();
  const emailValid = EMAIL_RE.test(cleanEmail);
  const passwordValid = password.length >= 6;
  const createPasswordValid = createPassword.length === 0 || createPassword.length >= 6;
  const newPasswordValid = newPassword.length >= 6;

  useEffect(() => { if (isSupabaseConfigured) routeAfterLogin(router); }, [router]);
  function resetMessages() { setError(null); setNotice(null); }
  function chooseFlow(next: Flow) {
    setFlow(next); setStep("email"); setOtp(""); setPassword(""); setNewPassword(""); resetMessages();
  }
  function handleError(err: unknown) { setError(authErrorMessage(err as AuthLikeError)); }

  async function sendSignupCode() {
    resetMessages();
    if (!isSupabaseConfigured) return setError(t("Supabase is not configured.", "Supabase सेट नहीं है।"));
    if (!emailValid) return setError(t("Enter a valid email address.", "सही ईमेल ID डालें।"));
    setLoading(true);
    try {
      const sb = getSupabase();
      // A successful no-create request proves the address already has an auth user.
      const existing = await withTimeout(sb.auth.signInWithOtp({ email: cleanEmail, options: { shouldCreateUser: false } }));
      if (!existing.error) {
        setError(t("This email is already registered. Please switch to Sign In.", "यह ईमेल पहले से पंजीकृत है। कृपया Sign In चुनें।"));
        return;
      }
      if (!looksLikeMissingUser(existing.error as AuthLikeError)) {
        const m = otpErrorMessage(existing.error); setError(m.text); return;
      }
      const result = await withTimeout(sb.auth.signInWithOtp({ email: cleanEmail, options: { shouldCreateUser: true, data: { role: selectedRole() } } }));
      if (result.error) { setError(otpErrorMessage(result.error).text); return; }
      setOtp(""); setStep("otp"); start(30); setNotice(t("OTP sent. Check your inbox and Spam folder.", "OTP भेज दिया गया है। Inbox और Spam folder देखें।"));
    } catch (err) { handleError(err); }
    finally { setLoading(false); }
  }

  async function sendForgotCode() {
    resetMessages();
    if (!emailValid) return setError(t("Enter the registered email address.", "पंजीकृत ईमेल ID डालें।"));
    setLoading(true);
    try {
      const result = await withTimeout(getSupabase().auth.signInWithOtp({ email: cleanEmail, options: { shouldCreateUser: false } }));
      if (result.error) { setError(otpErrorMessage(result.error).text); return; }
      setOtp(""); setStep("otp"); start(30); setNotice(t("Reset OTP sent. Check your inbox and Spam folder.", "पासवर्ड बदलने का OTP भेज दिया गया है। Inbox और Spam folder देखें।"));
    } catch (err) { handleError(err); }
    finally { setLoading(false); }
  }

  async function verify(code: string) {
    if (code.length !== 6 || loading) return;
    resetMessages();
    if (flow === "forgot" && !newPasswordValid) return setError(t("New password must be at least 6 characters.", "नया पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।"));
    setLoading(true);
    try {
      const result = await withTimeout(getSupabase().auth.verifyOtp({ email: cleanEmail, token: code, type: "email" }));
      if (result.error) { setOtp(""); setError(otpErrorMessage(result.error).text); return; }
      if (flow === "forgot") {
        const updated = await withTimeout(getSupabase().auth.updateUser({ password: newPassword }));
        if (updated.error) { setError(authErrorMessage(updated.error)); return; }
        setNotice(t("Password reset successfully. Signing you in…", "पासवर्ड सफलतापूर्वक बदल गया। Sign In किया जा रहा है…"));
      } else if (createPasswordValid && createPassword.length > 0) {
        const updated = await withTimeout(getSupabase().auth.updateUser({ password: createPassword }));
        if (updated.error) { setError(authErrorMessage(updated.error)); return; }
      }
      await routeAfterLogin(router);
    } catch (err) { setOtp(""); handleError(err); }
    finally { setLoading(false); }
  }

  async function submitSignin() {
    resetMessages();
    if (!emailValid) return setError(t("Enter a valid email address.", "सही ईमेल ID डालें।"));
    if (!passwordValid) return setError(t("Password must be at least 6 characters.", "पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।"));
    setLoading(true);
    try {
      const result = await withTimeout(getSupabase().auth.signInWithPassword({ email: cleanEmail, password }));
      if (result.error) { setError(authErrorMessage(result.error)); return; }
      await routeAfterLogin(router);
    } catch (err) { handleError(err); }
    finally { setLoading(false); }
  }

  async function continueWithGoogle() {
    resetMessages(); setLoading(true);
    try {
      const { error: oauthError } = await withTimeout(getSupabase().auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin } }));
      if (oauthError) setError(authErrorMessage(oauthError));
    } catch (err) { handleError(err); }
    finally { setLoading(false); }
  }

  useEffect(() => { if (step === "otp" && otp.length === 6) verify(otp); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [otp]);

  const title = step === "otp"
    ? flow === "forgot" ? t("Reset Password", "पासवर्ड बदलें") : t("Enter OTP", "OTP दर्ज करें")
    : flow === "signup" ? t("Sign Up / New User", "Sign Up / नया उपयोगकर्ता") : flow === "forgot" ? t("Forgot Password", "पासवर्ड भूल गए") : t("Sign In / Existing User", "Sign In / पुराने उपयोगकर्ता");

  return (
    <main className="lm-login-shell">
      <ServiceBackdrop />
      <section className="lm-login-card bg-white/90 backdrop-blur-md shadow-xl rounded-2xl" aria-labelledby="login-title">
        <div className="flex items-center justify-between gap-3">
          <button onClick={step === "otp" ? () => { setStep("email"); resetMessages(); setOtp(""); } : () => router.push("/")} className="lm-back-link">← {t("Back", "वापस")}</button>
          <LanguageSwitcher />
        </div>
        <div className="mt-3 flex items-center justify-between"><span className="lm-login-kicker">LOCAL MARKET</span><span className="text-xs font-semibold text-slate-500">{t("Secure email authentication", "सुरक्षित ईमेल प्रमाणीकरण")}</span></div>
        <h1 id="login-title" className="mt-4 text-3xl font-black tracking-tight text-slate-950">{title}</h1>

        {step === "email" && (
          <div className="lm-auth-tabs mt-5" role="tablist" aria-label={t("Authentication mode", "प्रमाणीकरण मोड")}>
            <button type="button" role="tab" aria-selected={flow === "signup"} onClick={() => chooseFlow("signup")} className={flow === "signup" ? "lm-auth-tab lm-auth-tab-active" : "lm-auth-tab"}>{t("Sign Up / New User", "Sign Up / नया उपयोगकर्ता")}</button>
            <button type="button" role="tab" aria-selected={flow === "signin"} onClick={() => chooseFlow("signin")} className={flow === "signin" ? "lm-auth-tab lm-auth-tab-active" : "lm-auth-tab"}>{t("Sign In / Existing User", "Sign In / पुराने उपयोगकर्ता")}</button>
          </div>
        )}

        {step === "email" ? (
          <div className="mt-6 space-y-4">
            {flow === "forgot" && <p className="text-sm text-slate-600">{t("Enter your registered email to receive a six-digit OTP.", "छह अंकों का OTP पाने के लिए अपनी पंजीकृत ईमेल ID डालें।")}</p>}
            <label className="lm-field"><span>{t("Email ID", "ईमेल ID")}</span><input type="email" inputMode="email" autoComplete="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (flow === "signup" ? sendSignupCode() : flow === "forgot" ? sendForgotCode() : submitSignin())} placeholder="example@gmail.com" /></label>
            {flow === "signup" && <label className="lm-field"><span>{t("Create Password", "पासवर्ड बनाएं")} <em className="font-normal text-slate-500">({t("optional, 6+ chars", "वैकल्पिक, 6+ अक्षर")})</em></span><input type="password" autoComplete="new-password" value={createPassword} onChange={(e) => setCreatePassword(e.target.value)} placeholder={t("Optional; at least 6 characters", "वैकल्पिक; कम से कम 6 अक्षर")} /></label>}
            {flow === "signin" && <label className="lm-field"><span>{t("Password", "पासवर्ड")}</span><input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t("At least 6 characters", "कम से कम 6 अक्षर")} /></label>}
            {flow === "forgot" && <label className="lm-field"><span>{t("New Password", "नया पासवर्ड")}</span><input type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder={t("At least 6 characters", "कम से कम 6 अक्षर")} /></label>}
            {error && <p role="alert" className="lm-alert lm-alert-error">{error}</p>}
            {notice && <p role="status" className="lm-alert lm-alert-success">{notice}</p>}
            <button onClick={flow === "signup" ? sendSignupCode : flow === "forgot" ? sendForgotCode : submitSignin} disabled={!emailValid || loading || (flow === "signin" && !passwordValid) || (flow === "forgot" && !newPasswordValid)} className="lm-primary-button">{loading ? t("Please wait…", "कृपया प्रतीक्षा करें…") : flow === "signup" ? t("Send OTP", "OTP भेजें") : flow === "forgot" ? t("Send Reset OTP", "Reset OTP भेजें") : t("Sign In", "Sign In करें")}</button>
            {flow === "signin" && <button type="button" onClick={() => chooseFlow("forgot")} className="w-full text-center text-sm font-semibold text-slate-700 underline">{t("Forgot Password?", "पासवर्ड भूल गए?")}</button>}
            <div className="flex items-center gap-3 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-slate-400"><span className="h-px flex-1 bg-slate-200" />{t("or", "या")}<span className="h-px flex-1 bg-slate-200" /></div>
            <button type="button" onClick={continueWithGoogle} disabled={loading} className="w-full rounded-xl border border-slate-300 bg-white py-3 text-sm font-extrabold text-slate-900 transition hover:border-slate-900 disabled:cursor-not-allowed disabled:opacity-50">{t("Continue with Google", "Google से जारी रखें")}</button>
            <p className="lm-helper">{flow === "signup" ? t("New users receive a six-digit email OTP.", "नए उपयोगकर्ता को छह अंकों का ईमेल OTP मिलेगा।") : flow === "forgot" ? t("Only an existing account can receive a reset OTP.", "Reset OTP केवल मौजूदा खाते को मिलेगा।") : t("Use your registered email and password.", "अपनी पंजीकृत ईमेल और पासवर्ड डालें।")}</p>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            <p className="text-sm text-slate-600">{t("Six-digit code sent to", "छह अंकों का कोड भेजा गया")}<br /><b className="break-all text-slate-950">{cleanEmail}</b></p>
            {flow === "forgot" && <label className="lm-field"><span>{t("New Password", "नया पासवर्ड")}</span><input type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder={t("At least 6 characters", "कम से कम 6 अक्षर")} /></label>}
            <OtpInput value={otp} onChange={setOtp} disabled={loading} hasError={!!error} />
            {error && <p role="alert" className="lm-alert lm-alert-error text-center">{error}</p>}
            {notice && <p role="status" className="lm-alert lm-alert-success text-center">{notice}</p>}
            <button onClick={() => verify(otp)} disabled={otp.length !== 6 || loading || (flow === "forgot" && !newPasswordValid)} className="lm-primary-button">{loading ? t("Checking…", "जाँच हो रही है…") : flow === "forgot" ? t("Verify & Reset Password", "Verify करके पासवर्ड बदलें") : t("Verify & Continue", "Verify करके जारी रखें")}</button>
            <div className="text-center text-sm">{running ? <span className="text-slate-500">{t("Resend OTP in", "दोबारा OTP भेजें")} 00:{String(left).padStart(2, "0")}</span> : <button onClick={flow === "forgot" ? sendForgotCode : sendSignupCode} disabled={loading} className="font-semibold text-slate-950 underline">{t("Resend OTP", "OTP दोबारा भेजें")}</button>}</div>
            <button onClick={() => { setStep("email"); resetMessages(); setOtp(""); }} className="w-full text-center text-sm text-slate-500 underline">{t("Change email", "ईमेल बदलें")}</button>
          </div>
        )}
        {loading && <div className="lm-loader-overlay"><LocalMarketLoader label={t("Local Market is loading", "Local Market लोड हो रहा है")} /><span>{t("Working securely…", "सुरक्षित रूप से काम हो रहा है…")}</span></div>}
        <DeveloperCredit className="mt-6 text-center" />
      </section>
    </main>
  );
}
