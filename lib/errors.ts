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

// Turns Supabase auth errors into bilingual (English + Hindi) messages.
export function otpErrorMessage(err: AuthLikeError | null | undefined): OtpMessage {
  const msg = (err?.message ?? "").toLowerCase();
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

  return { kind: "other", text: "Something went wrong. Try again. / कुछ गड़बड़ हुई, फिर कोशिश करें" };
}
