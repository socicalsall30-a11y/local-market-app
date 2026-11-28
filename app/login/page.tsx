import type { Metadata } from "next";
import LoginForm from "@/components/LoginForm";

export const metadata: Metadata = {
  title: "Login / Sign Up with Email OTP | लॉगिन",
  description: "Login to Local Market with a free 6-digit email OTP. ईमेल OTP से लॉगिन करें।",
};

export default function LoginPage() {
  return <LoginForm />;
}
