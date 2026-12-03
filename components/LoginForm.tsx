"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import OtpInput from "./OtpInput";
import LocalMarketLoader from "./LocalMarketLoader";
import ServiceBackdrop from "./ServiceBackdrop";
import { useCountdown } from "@/hooks/useCountdown";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { authErrorMessage, otpErrorMessage, type AuthLikeError } from "@/lib/errors";
import { ROLE_KEY, routeAfterLogin } from "@/lib/nav";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const REQUEST_TIMEOUT_MS = 15000;
type Method = "otp" | "password";
type PasswordMode = "login" | "signup";

function withTimeout<T>(promise: Promise<T>, ms = REQUEST_TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error("Supabase request timed out after 15 seconds. Check your Supabase URL, email provider, and internet connection.")), ms);
    promise.then(resolve, reject).finally(() => window.clearTimeout(timer));
  });
}
function selectedRole(): "customer" | "shop_owner" {
  try { return localStorage.getItem(ROLE_KEY) === "shop_owner" ? "shop_owner" : "customer"; } catch { return "customer"; }
}

export default function LoginForm() {
  const router = useRouter();
  const [method, setMethod] = useState<Method>("otp");
  const [passwordMode, setPasswordMode] = useState<PasswordMode>("login");
  const [step, setStep] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [createPassword, setCreatePassword] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { left, start, running } = useCountdown(30);
  const cleanEmail = email.trim().toLowerCase();
  const emailValid = EMAIL_RE.test(cleanEmail);
  const passwordValid = password.length >= 6;
  const createPasswordValid = createPassword.length >= 6;

  useEffect(() => { if (isSupabaseConfigured) routeAfterLogin(router); }, [router]);
  function resetMessages() { setError(null); setNotice(null); }

  async function sendCode() {
    resetMessages();
    if (!isSupabaseConfigured) return setError("Supabase is not configured. Add the public URL and anon key first. / Supabase सेट नहीं है।");
    if (!emailValid) return setError("Invalid email ID / ईमेल ID सही नहीं है");
    setLoading(true);
    try {
      const { error: err } = await withTimeout(getSupabase().auth.signInWithOtp({ email: cleanEmail, options: { shouldCreateUser: true } }));
      if (err) {
        const m = otpErrorMessage(err); setError(m.text);
        if (m.kind === "rate") { setStep("otp"); start(m.retryAfter ?? 60); }
        return;
      }
      setOtp(""); setStep("otp"); start(30); setNotice("OTP sent. Check your inbox and Spam folder. / OTP भेज दिया गया है।");
    } catch (err) { setError(authErrorMessage(err as AuthLikeError)); }
    finally { setLoading(false); }
  }

  async function verify(code: string) {
    if (code.length !== 6 || loading) return;
    resetMessages(); setLoading(true);
    try {
      const result = await withTimeout(getSupabase().auth.verifyOtp({ email: cleanEmail, token: code, type: "email" }));
      if (result.error) { setOtp(""); setError(otpErrorMessage(result.error).text); return; }
      if (createPasswordValid) {
        const { error: passwordError } = await withTimeout(getSupabase().auth.updateUser({ password: createPassword }));
        if (passwordError) { setError(authErrorMessage(passwordError)); return; }
      }
      await routeAfterLogin(router);
    } catch (err) { setOtp(""); setError(authErrorMessage(err as AuthLikeError)); }
    finally { setLoading(false); }
  }

  async function submitPassword() {
    resetMessages();
    if (!isSupabaseConfigured) return setError("Supabase is not configured. Add the public URL and anon key first. / Supabase सेट नहीं है।");
    if (!emailValid) return setError("Invalid email ID / ईमेल ID सही नहीं है");
    if (!passwordValid) return setError("Password must be at least 6 characters. / पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।");
    setLoading(true);
    try {
      const supabase = getSupabase();
      const result = passwordMode === "login"
        ? await withTimeout(supabase.auth.signInWithPassword({ email: cleanEmail, password }))
        : await withTimeout(supabase.auth.signUp({ email: cleanEmail, password, options: { data: { role: selectedRole() } } }));
      if (result.error) { setError(authErrorMessage(result.error)); return; }
      if (passwordMode === "signup" && !result.data.session) {
        setPasswordMode("login"); setNotice("Account created. Check your email to confirm it, then sign in. / अकाउंट बन गया है। ईमेल confirm करके sign in करें।"); return;
      }
      await routeAfterLogin(router);
    } catch (err) { setError(authErrorMessage(err as AuthLikeError)); }
    finally { setLoading(false); }
  }

  async function continueWithGoogle() {
    resetMessages();
    if (!isSupabaseConfigured) return setError("Supabase is not configured. / Supabase सेट नहीं है।");
    setLoading(true);
    try {
      const { error: oauthError } = await withTimeout(getSupabase().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin },
      }));
      if (oauthError) setError(authErrorMessage(oauthError));
    } catch (err) { setError(authErrorMessage(err as AuthLikeError)); }
    finally { setLoading(false); }
  }

  useEffect(() => { if (step === "otp" && otp.length === 6) verify(otp); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [otp]);
  const switchMethod = (next: Method) => { setMethod(next); setStep("email"); setOtp(""); setPassword(""); resetMessages(); };

  return (
    <main className="lm-login-shell">
      <ServiceBackdrop />
      <section className="lm-login-card bg-white/90 backdrop-blur-md shadow-xl rounded-2xl" aria-labelledby="login-title">
        <div className="flex items-center justify-between gap-4">
          <button onClick={step === "otp" ? () => { setStep("email"); resetMessages(); setOtp(""); } : () => router.push("/")} className="lm-back-link">← Back / वापस</button>
          <span className="lm-login-kicker">LOCAL MARKET</span>
        </div>
        <h1 id="login-title" className="mt-4 text-3xl font-black tracking-tight text-slate-950">
          {step === "otp" ? "Enter OTP" : "Login / Sign Up"}
          <span className="mt-1 block text-base font-semibold text-slate-500">{step === "otp" ? "OTP दर्ज करें" : "लॉगिन / साइन अप"}</span>
        </h1>
        {step === "email" && (
          <div className="lm-auth-tabs" role="tablist" aria-label="Authentication method">
            <button type="button" role="tab" aria-selected={method === "otp"} onClick={() => switchMethod("otp")} className={method === "otp" ? "lm-auth-tab lm-auth-tab-active" : "lm-auth-tab"}>New Register / Sign Up</button>
            <button type="button" role="tab" aria-selected={method === "password"} onClick={() => switchMethod("password")} className={method === "password" ? "lm-auth-tab lm-auth-tab-active" : "lm-auth-tab"}>Old Register / Sign In</button>
          </div>
        )}
        {!isSupabaseConfigured && <p className="lm-alert lm-alert-warning">Supabase keys not set. / Supabase की सेट नहीं है।</p>}
        {step === "email" ? (
          <div className="mt-6 space-y-4">
            {method === "password" && <div className="lm-mode-switch"><button type="button" onClick={() => { setPasswordMode("login"); resetMessages(); }} className={passwordMode === "login" ? "lm-mode-active" : ""}>Sign In</button><button type="button" onClick={() => { setPasswordMode("signup"); resetMessages(); }} className={passwordMode === "signup" ? "lm-mode-active" : ""}>Register</button></div>}
            <label className="lm-field"><span>Email ID</span><input type="email" inputMode="email" autoComplete="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (method === "otp" ? sendCode() : submitPassword())} placeholder="example@gmail.com" /></label>
            {method === "otp" ? (
              <label className="lm-field"><span>Create Password <em className="font-normal text-slate-500">(optional)</em></span><input type="password" autoComplete="new-password" value={createPassword} onChange={(e) => setCreatePassword(e.target.value)} placeholder="Optional; 6+ characters to set one" /></label>
            ) : (
              <label className="lm-field"><span>Password</span><input type="password" autoComplete={passwordMode === "login" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" /></label>
            )}
            <button onClick={method === "otp" ? sendCode : submitPassword} disabled={!emailValid || loading || (method === "password" && !passwordValid)} className="lm-primary-button">
              {loading ? <span className="lm-button-loading"><span className="lm-mini-loader" /> {method === "otp" ? "Sending…" : "Please wait…"}</span> : method === "otp" ? "Send OTP" : passwordMode === "login" ? "Sign In" : "Create Account"}
            </button>
            {error && <p role="alert" className="lm-alert lm-alert-error">{error}</p>}
            {notice && <p role="status" className="lm-alert lm-alert-success">{notice}</p>}
            <div className="flex items-center gap-3 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-slate-400"><span className="h-px flex-1 bg-slate-200" />or<span className="h-px flex-1 bg-slate-200" /></div>
            <button type="button" onClick={continueWithGoogle} disabled={loading} className="w-full rounded-xl border border-slate-300 bg-white py-3 text-sm font-extrabold text-slate-900 transition hover:border-slate-900 disabled:cursor-not-allowed disabled:opacity-50">Continue with Google</button>
            <p className="lm-helper">{method === "otp" ? "A six-digit OTP will be sent to your email. / 6 अंकों का OTP ईमेल पर आएगा।" : "Use at least 6 characters. / कम से कम 6 अक्षर रखें।"}</p>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            <p className="text-sm text-slate-600">6-digit code sent to / 6 अंकों का कोड भेजा गया:<br /><b className="break-all text-slate-950">{cleanEmail}</b></p>
            <OtpInput value={otp} onChange={setOtp} disabled={loading} hasError={!!error} />
            {error && <p role="alert" className="lm-alert lm-alert-error text-center">{error}</p>}
            {notice && <p role="status" className="lm-alert lm-alert-success text-center">{notice}</p>}
            <button onClick={() => verify(otp)} disabled={otp.length !== 6 || loading} className="lm-primary-button">{loading ? "Checking…" : "Verify & Login"}</button>
            <div className="text-center text-sm">{running ? <span className="text-slate-500">Resend OTP in / दोबारा भेजें: 00:{String(left).padStart(2, "0")}</span> : <button onClick={sendCode} disabled={loading} className="font-semibold text-slate-950 underline">Resend OTP</button>}</div>
            <button onClick={() => { setStep("email"); resetMessages(); setOtp(""); }} className="w-full text-center text-sm text-slate-500 underline">Change email / ईमेल बदलें</button>
          </div>
        )}
        {loading && <div className="lm-loader-overlay"><LocalMarketLoader label="Local Market is loading" /><span>Working securely…</span></div>}
      </section>
    </main>
  );
}
