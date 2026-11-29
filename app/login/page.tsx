import type { Metadata } from "next";
import LoginForm from "@/components/LoginForm";

export const metadata: Metadata = {
  title: "Login / Sign Up with OTP or Password | लॉगिन",
  description: "Login to Local Market with Email OTP or a simple Email + Password account. OTP या password से लॉगिन करें।",
};

export default function LoginPage() {
  return <LoginForm />;
}
