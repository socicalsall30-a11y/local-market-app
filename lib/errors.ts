export interface AuthLikeError {
  message?: string;
  code?: string;
  status?: number;
  name?: string;
}

export interface OtpMessage {
  text: string;
  retryAfter?: number;
  kind: "invalid" | "expired" | "rate" | "network" | "email" | "other";
}

// Keep the provider's message visible so configuration and email-provider errors
// can be diagnosed from the screen instead of leaving the button stuck.
export function authErrorMessage(err: AuthLikeError | null | undefined): string {
  const raw = (err?.message ?? "").trim();
  const msg = raw.toLowerCase();

  if (!raw) return "Supabase auth error: Unknown authentication error / अज्ञात authentication error";
  if (err?.name === "AuthRetryableFetchError" || msg.includes("failed to fetch") || msg.includes("network")) {
    return `Supabase auth error: ${raw} / इंटरनेट या Supabase connection की समस्या`;
  }
  if (msg.includes("invalid login credentials")) {
    return `Supabase auth error: ${raw} / Email या password गलत है`;
  }
  if (msg.includes("email not confirmed")) {
    return `Supabase auth error: ${raw} / पहले email confirm करें`;
  }
  if (msg.includes("user already registered")) {
    return `Supabase auth error: ${raw} / यह email पहले से registered है, Login चुनें`;
  }
  if (msg.includes("password") && (msg.includes("weak") || msg.includes("short"))) {
    return `Supabase auth error: ${raw} / मजबूत password चुनें`;
  }
  return `Supabase auth error: ${raw} / Supabase authentication में समस्या`;
}

// Turns Supabase auth errors into bilingual (English + Hindi) messages.
export function otpErrorMessage(err: AuthLikeError | null | undefined): OtpMessage {
  const raw = (err?.message ?? "").trim();
  const msg = raw.toLowerCase();
  const code = err?.code ?? "";

  if (
    err?.name === "AuthRetryableFetchError" ||
    msg.includes("failed to fetch") ||
    msg.includes("network") ||
    (typeof navigator !== "undefined" && navigator.onLine === false)
  ) {
    return { kind: "network", text: "No internet connection / इंटरनेट कनेक्शन नहीं है" };
  }

  if (err?.status === 429 || code.includes("rate_limit") || msg.includes("rate limit") || msg.includes("only request this after")) {
    const m = msg.match(/(\d+)\s*second/);
    const retryAfter = m ? parseInt(m[1], 10) : 60;
    return {
      kind: "rate",
      retryAfter,
      text: `Too many requests. Try again in ${retryAfter}s / बहुत अधिक अनुरोध, ${retryAfter} सेकंड बाद कोशिश करें`,
    };
  }

  if (code === "otp_expired" || (msg.includes("expired") && !msg.includes("invalid"))) {
    return { kind: "expired", text: "OTP expired. Tap Resend. / OTP की समय सीमा खत्म, दोबारा भेजें दबाएं" };
  }

  if (msg.includes("expired or is invalid") || msg.includes("invalid") && (msg.includes("token") || msg.includes("otp"))) {
    return { kind: "invalid", text: "Wrong or expired OTP / गलत या पुराना OTP" };
  }

  if (code === "email_address_invalid" || msg.includes("invalid email") || msg.includes("email address") && msg.includes("invalid")) {
    return { kind: "email", text: "Invalid email ID / ईमेल ID सही नहीं है" };
  }

  // Keep the provider's exact message visible. This is essential for SMTP,
  // email-template, redirect-URL, and API-key configuration failures.
  const detail = raw || "Unknown Supabase OTP error";
  return {
    kind: "other",
    text: `Supabase OTP error: ${detail} / OTP भेजने में Supabase configuration की समस्या`,
  };
}
