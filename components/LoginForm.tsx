"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import OtpInput from "./OtpInput";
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
    const timer = window.setTimeout(() => {
      reject(new Error("Supabase request timed out after 15 seconds. Check your Supabase URL, email provider, and internet connection."));
    }, ms);
    promise.then(resolve, reject).finally(() => window.clearTimeout(timer));
  });
}

function selectedRole(): "customer" | "shop_owner" {
  try {
    return localStorage.getItem(ROLE_KEY) === "shop_owner" ? "shop_owner" : "customer";
  } catch {
    return "customer";
  }
}

export default function LoginForm() {
  const router = useRouter();
  const [method, setMethod] = useState<Method>("otp");
  const [passwordMode, setPasswordMode] = useState<PasswordMode>("login");
  const [step, setStep] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { left, start, running } = useCountdown(30);

  const cleanEmail = email.trim().toLowerCase();
  const emailValid = EMAIL_RE.test(cleanEmail);
  const passwordValid = password.length >= 6;

  useEffect(() => {
    if (isSupabaseConfigured) routeAfterLogin(router);
  }, [router]);

  function resetMessages() {
    setError(null);
    setNotice(null);
  }

  async function sendCode() {
    resetMessages();
    if (!isSupabaseConfigured) return setError("Supabase is not configured. Add the public URL and anon key first. / Supabase सेट नहीं है।");
    if (!emailValid) return setError("Invalid email ID / ईमेल ID सही नहीं है");

    setLoading(true);
    try {
      const { error: err } = await withTimeout(getSupabase().auth.signInWithOtp({
        email: cleanEmail,
        options: { shouldCreateUser: true },
      }));
      if (err) {
        const m = otpErrorMessage(err);
        setError(m.text);
        if (m.kind === "rate") {
          setStep("otp");
          start(m.retryAfter ?? 60);
        }
        return;
      }
      setOtp("");
      setStep("otp");
      start(30);
      setNotice("OTP sent. Check your inbox and Spam folder. / OTP भेज दिया गया है।");
    } catch (err) {
      setError(authErrorMessage(err as AuthLikeError));
    } finally {
      setLoading(false);
    }
  }

  async function verify(code: string) {
    if (code.length !== 6 || loading) return;
    resetMessages();
    setLoading(true);
    try {
      const { error: err } = await withTimeout(
        getSupabase().auth.verifyOtp({ email: cleanEmail, token: code, type: "email" })
      );
      if (err) {
        setOtp("");
        setError(otpErrorMessage(err).text);
        return;
      }
      await routeAfterLogin(router);
    } catch (err) {
      setOtp("");
      setError(authErrorMessage(err as AuthLikeError));
    } finally {
      setLoading(false);
    }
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
        : await withTimeout(supabase.auth.signUp({
            email: cleanEmail,
            password,
            options: { data: { role: selectedRole() } },
          }));

      if (result.error) {
        setError(authErrorMessage(result.error));
        return;
      }

      if (passwordMode === "signup" && !result.data.session) {
        setPasswordMode("login");
        setNotice("Account created. Check your email to confirm it, then log in with your password. / अकाउंट बन गया है। ईमेल confirm करके password से login करें।");
        return;
      }

      await routeAfterLogin(router);
    } catch (err) {
      setError(authErrorMessage(err as AuthLikeError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (step === "otp" && otp.length === 6) verify(otp);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otp]);

  const switchMethod = (next: Method) => {
    setMethod(next);
    setStep("email");
    setOtp("");
    setPassword("");
    resetMessages();
  };

  return (
    <div className="mx-auto w-full max-w-md px-5 py-8">
      <button
        onClick={step === "otp" ? () => { setStep("email"); resetMessages(); setOtp(""); } : () => router.push("/")}
        className="mb-4 text-sm font-medium text-blue-700"
      >
        ← Back / वापस
      </button>

      <h1 className="text-2xl font-bold">
        {step === "otp" ? "Enter OTP" : "Login / Sign Up"}
        <span className="block text-lg font-semibold text-gray-700">
          {step === "otp" ? "OTP दर्ज करें" : "लॉगिन / साइन अप"}
        </span>
      </h1>

      {!isSupabaseConfigured && (
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          Supabase keys not set. Add them in .env.local / सेटिंग्स में Supabase की जोड़ें।
        </p>
      )}

      {step === "email" && (
        <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-gray-100 p-1">
          <button type="button" onClick={() => switchMethod("otp")} className={`rounded-lg py-2 text-sm font-semibold ${method === "otp" ? "bg-white text-blue-700 shadow" : "text-gray-600"}`}>
            Email OTP
          </button>
          <button type="button" onClick={() => switchMethod("password")} className={`rounded-lg py-2 text-sm font-semibold ${method === "password" ? "bg-white text-blue-700 shadow" : "text-gray-600"}`}>
            Email + Password
          </button>
        </div>
      )}

      {step === "email" ? (
        <div className="mt-6 space-y-4">
          {method === "password" && (
            <div className="grid grid-cols-2 gap-2 border-b border-gray-200">
              <button type="button" onClick={() => { setPasswordMode("login"); resetMessages(); }} className={`border-b-2 pb-2 text-sm font-semibold ${passwordMode === "login" ? "border-blue-700 text-blue-700" : "border-transparent text-gray-500"}`}>
                Login / लॉगिन
              </button>
              <button type="button" onClick={() => { setPasswordMode("signup"); resetMessages(); }} className={`border-b-2 pb-2 text-sm font-semibold ${passwordMode === "signup" ? "border-blue-700 text-blue-700" : "border-transparent text-gray-500"}`}>
                Sign Up / साइन अप
              </button>
            </div>
          )}

          <label className="block">
            <span className="text-sm font-semibold">Email ID (ईमेल)</span>
            <input
              type="email"
              inputMode="email"
              autoComplete="email"
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (method === "otp" ? sendCode() : submitPassword())}
              placeholder="example@gmail.com"
              className="mt-1 w-full rounded-xl border-2 border-gray-300 px-4 py-3 text-base outline-none focus:border-blue-600"
            />
          </label>

          {method === "password" && (
            <label className="block">
              <span className="text-sm font-semibold">Password (पासवर्ड)</span>
              <input
                type="password"
                autoComplete={passwordMode === "login" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="mt-1 w-full rounded-xl border-2 border-gray-300 px-4 py-3 text-base outline-none focus:border-blue-600"
              />
            </label>
          )}

          <button
            onClick={method === "otp" ? sendCode : submitPassword}
            disabled={!emailValid || loading || (method === "password" && !passwordValid)}
            className="w-full rounded-xl bg-blue-700 py-3.5 text-base font-semibold text-white transition disabled:bg-blue-300"
          >
            {loading
              ? (method === "otp" ? "Sending… / भेज रहे हैं…" : "Please wait… / कृपया प्रतीक्षा करें…")
              : method === "otp" ? "Send OTP / OTP भेजें" : passwordMode === "login" ? "Login / लॉगिन" : "Create Account / अकाउंट बनाएं"}
          </button>

          {error && <p role="alert" className="whitespace-pre-wrap rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700">{error}</p>}
          {notice && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm font-medium text-green-700">{notice}</p>}
          <p className="text-xs text-gray-500">
            {method === "otp" ? "We will email you a 6-digit code. / हम आपको 6 अंकों का कोड ईमेल करेंगे।" : "Use at least 6 characters. Supabase may ask you to confirm your email. / कम से कम 6 अक्षर रखें।"}
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          <p className="text-sm text-gray-600">
            6-digit code sent to / 6 अंकों का कोड भेजा गया:
            <br />
            <b className="break-all text-gray-900">{cleanEmail}</b>
          </p>
          <p className="text-xs text-gray-500">Check Spam folder too / स्पैम फ़ोल्डर भी देखें</p>

          <OtpInput value={otp} onChange={setOtp} disabled={loading} hasError={!!error} />

          {error && <p role="alert" className="whitespace-pre-wrap rounded-lg bg-red-50 p-3 text-center text-sm font-medium text-red-700">{error}</p>}
          {notice && <p role="status" className="rounded-lg bg-green-50 p-3 text-center text-sm font-medium text-green-700">{notice}</p>}

          <button
            onClick={() => verify(otp)}
            disabled={otp.length !== 6 || loading}
            className="w-full rounded-xl bg-blue-700 py-3.5 text-base font-semibold text-white disabled:bg-blue-300"
          >
            {loading ? "Checking… / जाँच रहे हैं…" : "Verify & Login / लॉगिन करें"}
          </button>

          <div className="text-center text-sm">
            {running ? (
              <span className="text-gray-500">
                Resend OTP in / दोबारा भेजें: 00:{String(left).padStart(2, "0")}
              </span>
            ) : (
              <button onClick={sendCode} disabled={loading} className="font-semibold text-blue-700">
                Resend OTP / OTP दोबारा भेजें
              </button>
            )}
          </div>

          <button
            onClick={() => { setStep("email"); resetMessages(); setOtp(""); }}
            className="w-full text-center text-sm text-gray-500 underline"
          >
            Change email / ईमेल बदलें
          </button>
        </div>
      )}
    </div>
  );
}
