"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import OtpInput from "./OtpInput";
import { useCountdown } from "@/hooks/useCountdown";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { otpErrorMessage } from "@/lib/errors";
import { routeAfterLogin } from "@/lib/nav";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Email OTP only (Supabase built-in, 6 digits). 100% free.
export default function LoginForm() {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { left, start, running } = useCountdown(30);

  const cleanEmail = email.trim().toLowerCase();
  const emailValid = EMAIL_RE.test(cleanEmail);

  // Already logged in? Skip the form.
  useEffect(() => {
    if (isSupabaseConfigured) routeAfterLogin(router);
  }, [router]);

  async function sendCode() {
    if (!emailValid) return setError("Invalid email ID / ईमेल ID सही नहीं है");
    setLoading(true);
    setError(null);
    const { error: err } = await getSupabase().auth.signInWithOtp({
      email: cleanEmail,
      options: { shouldCreateUser: true },
    });
    setLoading(false);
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
  }

  async function verify(code: string) {
    if (code.length !== 6 || loading) return;
    setLoading(true);
    setError(null);
    const { error: err } = await getSupabase().auth.verifyOtp({ email: cleanEmail, token: code, type: "email" });
    if (err) {
      setLoading(false);
      setOtp("");
      setError(otpErrorMessage(err).text);
      return;
    }
    await routeAfterLogin(router);
  }

  // Auto-verify on the 6th digit
  useEffect(() => {
    if (step === "otp" && otp.length === 6) verify(otp);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otp]);

  return (
    <div className="mx-auto w-full max-w-md px-5 py-8">
      <button
        onClick={step === "otp" ? () => { setStep("email"); setError(null); setOtp(""); } : () => router.push("/")}
        className="mb-4 text-sm font-medium text-blue-700"
      >
        ← Back / वापस
      </button>

      <h1 className="text-2xl font-bold">
        {step === "email" ? "Login / Sign Up" : "Enter OTP"}
        <span className="block text-lg font-semibold text-gray-700">
          {step === "email" ? "लॉगिन / साइन अप" : "OTP दर्ज करें"}
        </span>
      </h1>

      {!isSupabaseConfigured && (
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          Supabase keys not set. Add them in .env.local / सेटिंग्स में Supabase की जोड़ें।
        </p>
      )}

      {step === "email" ? (
        <div className="mt-6 space-y-4">
          <label className="block">
            <span className="text-sm font-semibold">Email ID (ईमेल)</span>
            <input
              type="email"
              inputMode="email"
              autoComplete="email"
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendCode()}
              placeholder="example@gmail.com"
              className="mt-1 w-full rounded-xl border-2 border-gray-300 px-4 py-3 text-base outline-none focus:border-blue-600"
            />
          </label>
          <button
            onClick={sendCode}
            disabled={!emailValid || loading}
            className="w-full rounded-xl bg-blue-700 py-3.5 text-base font-semibold text-white transition disabled:bg-blue-300"
          >
            {loading ? "Sending… / भेज रहे हैं…" : "Send OTP / OTP भेजें"}
          </button>
          {error && <p role="alert" className="text-sm font-medium text-red-600">{error}</p>}
          <p className="text-xs text-gray-500">
            We will email you a 6-digit code. / हम आपको 6 अंकों का कोड ईमेल करेंगे।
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

          {error && <p role="alert" className="text-center text-sm font-medium text-red-600">{error}</p>}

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
            onClick={() => { setStep("email"); setError(null); setOtp(""); }}
            className="w-full text-center text-sm text-gray-500 underline"
          >
            Change email / ईमेल बदलें
          </button>
        </div>
      )}
    </div>
  );
}
