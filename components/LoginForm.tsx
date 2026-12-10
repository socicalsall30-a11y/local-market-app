"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import OtpInput from "./OtpInput";
import LocalMarketLoader from "./LocalMarketLoader";
import ServiceCharacters from "./ServiceCharacters";
import PasswordField from "./PasswordField";
import { DeveloperCredit, LanguageSwitcher, useLanguage } from "./LanguageProvider";
import { useCountdown } from "@/hooks/useCountdown";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { authErrorMessage, otpErrorMessage, type AuthLikeError } from "@/lib/errors";
import { isStrongPassword } from "@/lib/password";
import { ROLE_KEY, routeAfterLogin } from "@/lib/nav";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const REQUEST_TIMEOUT_MS = 15000;
type Flow = "signup" | "signin" | "forgot";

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
  // GoTrue answers a shouldCreateUser:false request for an unknown email with
  // code "otp_disabled" / "Signups not allowed for otp". A project-wide
  // "signups disabled" error is deliberately NOT treated as "email is new".
  return (
    text.includes("otp_disabled") ||
    text.includes("signups not allowed for otp") ||
    text.includes("user not found") ||
    text.includes("user does not exist") ||
    text.includes("email not found")
  );
}

export default function LoginForm() {
  const router = useRouter();
  const { t } = useLanguage();
  const [flow, setFlow] = useState<Flow>("signup");
  const [otpSent, setOtpSent] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState(""); // Sign Up "Create Password" and Forgot "New Password"
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { left, start, running } = useCountdown(30);
  const cleanEmail = email.trim().toLowerCase();
  const emailValid = EMAIL_RE.test(cleanEmail);
  const passwordValid = password.length >= 6;
  const newPasswordStrong = isStrongPassword(newPassword);
  const otpFlow = flow !== "signin";

  useEffect(() => { if (isSupabaseConfigured) routeAfterLogin(router); }, [router]);
  function resetMessages() { setError(null); setNotice(null); }
  function chooseFlow(next: Flow) {
    setFlow(next); setOtpSent(false); setOtp(""); setPassword(""); setNewPassword(""); resetMessages();
  }
  function handleError(err: unknown) { setError(authErrorMessage(err as AuthLikeError)); }
  // Shows the OTP error and, on a rate limit, marks the code as sent with a running countdown.
  function showOtpError(err: AuthLikeError) {
    const m = otpErrorMessage(err);
    if (m.kind === "rate") { setOtpSent(true); start(m.retryAfter ?? 60); }
    setError(m.text);
  }
  function afterSend(msg: string) { setOtp(""); setOtpSent(true); start(30); setNotice(msg); }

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
      if (!looksLikeMissingUser(existing.error as AuthLikeError)) { showOtpError(existing.error as AuthLikeError); return; }
      const result = await withTimeout(sb.auth.signInWithOtp({ email: cleanEmail, options: { shouldCreateUser: true, data: { role: selectedRole() } } }));
      if (result.error) { showOtpError(result.error as AuthLikeError); return; }
      afterSend(t("OTP sent. Check your inbox and Spam folder.", "OTP भेज दिया गया है। Inbox और Spam folder देखें।"));
    } catch (err) { handleError(err); }
    finally { setLoading(false); }
  }

  // Resend for the signup flow: the first send already created the (unconfirmed) user,
  // so re-running the existence probe would wrongly say "already registered".
  async function resendSignupCode() {
    resetMessages();
    setLoading(true);
    try {
      const result = await withTimeout(getSupabase().auth.signInWithOtp({ email: cleanEmail, options: { shouldCreateUser: true, data: { role: selectedRole() } } }));
      if (result.error) { showOtpError(result.error as AuthLikeError); return; }
      afterSend(t("OTP sent again. Check your inbox and Spam folder.", "OTP दोबारा भेज दिया गया है। Inbox और Spam folder देखें।"));
    } catch (err) { handleError(err); }
    finally { setLoading(false); }
  }

  async function sendForgotCode() {
    resetMessages();
    if (!emailValid) return setError(t("Enter the registered email address.", "पंजीकृत ईमेल ID डालें।"));
    setLoading(true);
    try {
      const result = await withTimeout(getSupabase().auth.signInWithOtp({ email: cleanEmail, options: { shouldCreateUser: false } }));
      if (result.error) { showOtpError(result.error as AuthLikeError); return; }
      afterSend(t("Reset OTP sent. Check your inbox and Spam folder.", "पासवर्ड बदलने का OTP भेज दिया गया है। Inbox और Spam folder देखें।"));
    } catch (err) { handleError(err); }
    finally { setLoading(false); }
  }

  const sendCode = flow === "forgot" ? sendForgotCode : otpSent ? resendSignupCode : sendSignupCode;

  async function verify(code: string) {
    if (code.length !== 6 || loading) return;
    resetMessages();
    if (!otpSent) return setError(t("Tap Send OTP first.", "पहले Send OTP दबाएं।"));
    if (!newPasswordStrong) return setError(t("Password needs 8+ characters with uppercase, lowercase, number and special character.", "पासवर्ड में 8+ अक्षर, बड़ा-छोटा अक्षर, अंक और विशेष चिह्न होना चाहिए।"));
    setLoading(true);
    try {
      const result = await withTimeout(getSupabase().auth.verifyOtp({ email: cleanEmail, token: code, type: "email" }));
      if (result.error) { setOtp(""); showOtpError(result.error as AuthLikeError); return; }
      const updated = await withTimeout(getSupabase().auth.updateUser({ password: newPassword }));
      if (updated.error) { setError(authErrorMessage(updated.error)); return; }
      if (flow === "forgot") setNotice(t("Password reset successfully. Signing you in…", "पासवर्ड सफलतापूर्वक बदल गया। Sign In किया जा रहा है…"));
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
      const { error: oauthError } = await withTimeout(getSupabase().auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/login` } }));
      if (oauthError) setError(authErrorMessage(oauthError));
    } catch (err) { handleError(err); }
    finally { setLoading(false); }
  }

  // Auto-verify once all six digits are in (only after a code was sent; weak passwords get an inline error).
  useEffect(() => { if (otpFlow && otpSent && otp.length === 6) verify(otp); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [otp]);

  const sendLabel = running
    ? `${t("Resend in", "दोबारा भेजें")} 00:${String(left).padStart(2, "0")}`
    : otpSent ? t("Resend OTP", "OTP दोबारा भेजें") : t("Send OTP", "OTP भेजें");

  const alerts = (
    <>
      {error && <p role="alert" className="lm-alert lm-alert-error">{error}</p>}
      {notice && <p role="status" className="lm-alert lm-alert-success">{notice}</p>}
    </>
  );

  return (
    <main className="lm-login-shell">
      <ServiceCharacters />
      <section className="lm-login-card" aria-labelledby="login-title">
        <div className="flex items-center justify-between gap-3">
          <button type="button" onClick={() => (flow === "forgot" ? chooseFlow("signin") : router.push("/"))} className="lm-back-link">← {t("Back", "वापस")}</button>
          <LanguageSwitcher />
        </div>

        <header className="lm-brand mt-3">
          <h1 id="login-title" className="lm-brand-title">LOCAL MARKET</h1>
          <p className="lm-brand-sub">{t("Buy • Sell • Get Services", "खरीदें • बेचें • सेवाएँ पाएं")}</p>
          <p className="lm-brand-tag">{t("Apke Shehar ka Apna Online Bazaar", "आपके शहर का अपना ऑनलाइन बाज़ार")}</p>
        </header>

        {flow !== "forgot" ? (
          <div className="lm-auth-tabs" role="tablist" aria-label={t("Authentication mode", "प्रमाणीकरण मोड")}>
            <button type="button" role="tab" aria-selected={flow === "signup"} onClick={() => chooseFlow("signup")} className={flow === "signup" ? "lm-auth-tab lm-auth-tab-active" : "lm-auth-tab"}>{t("Sign Up (New User)", "Sign Up (नया उपयोगकर्ता)")}</button>
            <button type="button" role="tab" aria-selected={flow === "signin"} onClick={() => chooseFlow("signin")} className={flow === "signin" ? "lm-auth-tab lm-auth-tab-active" : "lm-auth-tab"}>{t("Sign In (Existing User)", "Sign In (पुराने उपयोगकर्ता)")}</button>
          </div>
        ) : (
          <h2 className="lm-display-heading mt-4 text-center text-lg font-extrabold text-slate-900">{t("Forgot Password", "पासवर्ड भूल गए")}</h2>
        )}

        <div className="mt-5 space-y-4">
          {flow === "forgot" && <p className="text-sm text-slate-600">{t("Enter your registered email, get a 6-digit OTP and set a new password.", "पंजीकृत ईमेल डालें, 6 अंकों का OTP पाएं और नया पासवर्ड सेट करें।")}</p>}

          {/* Email ID + Send OTP button stay together */}
          <div className="lm-email-row">
            <label className="lm-field">
              <span>{t("Email ID", "ईमेल ID")}</span>
              <input type="email" inputMode="email" autoComplete="email" autoFocus value={email} onChange={(e) => { setEmail(e.target.value); if (otpSent) { setOtpSent(false); setOtp(""); } }} onKeyDown={(e) => e.key === "Enter" && (otpFlow ? sendCode() : submitSignin())} placeholder="example@gmail.com" />
            </label>
            {otpFlow && (
              <button type="button" onClick={sendCode} disabled={!emailValid || loading || running} className="lm-small-button">{sendLabel}</button>
            )}
          </div>

          {flow === "signin" && (
            <>
              <PasswordField label={t("Password", "पासवर्ड")} value={password} onChange={setPassword} autoComplete="current-password" placeholder={t("Your password", "आपका पासवर्ड")} showRules={false} />
              {alerts}
              <button type="button" onClick={submitSignin} disabled={!emailValid || !passwordValid || loading} className="lm-primary-button">{loading ? t("Please wait…", "कृपया प्रतीक्षा करें…") : t("Sign In", "Sign In करें")}</button>
              <button type="button" onClick={() => chooseFlow("forgot")} className="w-full text-center text-sm font-semibold text-violet-700 underline">{t("Forgot Password?", "पासवर्ड भूल गए?")}</button>
            </>
          )}

          {otpFlow && (
            <>
              <PasswordField label={flow === "forgot" ? t("New Password", "नया पासवर्ड") : t("Create Password", "पासवर्ड बनाएं")} value={newPassword} onChange={setNewPassword} placeholder={t("8+ chars, A-z, 0-9, @#$", "8+ अक्षर, A-z, 0-9, @#$")} />

              {/* OTP boxes + Verify button are ALWAYS shown right below the password */}
              <div className="lm-otp-block">
                <p className="mb-2 text-center text-xs font-bold text-slate-600">{t("Enter 6-digit OTP", "6 अंकों का OTP डालें")}</p>
                <OtpInput value={otp} onChange={setOtp} disabled={loading} hasError={!!error} autoFocus={false} />
              </div>
              {alerts}
              <button type="button" onClick={() => verify(otp)} disabled={otp.length !== 6 || loading} className="lm-primary-button">{loading ? t("Checking…", "जाँच हो रही है…") : flow === "forgot" ? t("Verify & Reset Password", "Verify करके पासवर्ड बदलें") : t("Verify & Continue", "Verify करके जारी रखें")}</button>
            </>
          )}

          <div className="flex items-center gap-3 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-slate-400"><span className="h-px flex-1 bg-slate-200" />{t("or", "या")}<span className="h-px flex-1 bg-slate-200" /></div>
          <button type="button" onClick={continueWithGoogle} disabled={loading} className="w-full rounded-xl border border-slate-300 bg-white py-3 text-sm font-extrabold text-slate-900 transition hover:border-violet-500 disabled:cursor-not-allowed disabled:opacity-50">{t("Continue with Google", "Google से जारी रखें")}</button>
        </div>

        {loading && <div className="lm-loader-overlay"><LocalMarketLoader label={t("Local Market is loading", "Local Market लोड हो रहा है")} /><span>{t("Working securely…", "सुरक्षित रूप से काम हो रहा है…")}</span></div>}

        <footer className="lm-footer">
          <p className="lm-footer-line">{t("Local Market – Sabke Liye, Har Zarurat Ke Liye", "लोकल मार्केट – सबके लिए, हर ज़रूरत के लिए")}</p>
          <DeveloperCredit className="mt-1" />
        </footer>
      </section>
    </main>
  );
}
