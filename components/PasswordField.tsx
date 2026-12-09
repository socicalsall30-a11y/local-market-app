"use client";

import { useState } from "react";
import { useLanguage } from "./LanguageProvider";
import { checkPassword, passwordScore } from "@/lib/password";

interface Props {
  label: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
  placeholder?: string;
  showRules?: boolean;
}

export default function PasswordField({ label, value, onChange, autoComplete = "new-password", placeholder, showRules = true }: Props) {
  const { t } = useLanguage();
  const [show, setShow] = useState(false);
  const checks = checkPassword(value);
  const score = passwordScore(value);
  const strengthLabel = [t("", ""), t("Weak", "कमज़ोर"), t("Fair", "ठीक-ठाक"), t("Good", "अच्छा"), t("Strong", "मज़बूत")][score];
  const rules: Array<[boolean, string]> = [
    [checks.length, t("8+ characters", "8+ अक्षर")],
    [checks.upper, t("Uppercase (A-Z)", "बड़ा अक्षर (A-Z)")],
    [checks.lower, t("Lowercase (a-z)", "छोटा अक्षर (a-z)")],
    [checks.number, t("Number (0-9)", "अंक (0-9)")],
    [checks.special, t("Special (@#$!)", "विशेष चिह्न (@#$!)")],
  ];
  return (
    <div>
      <label className="lm-field">
        <span>{label}</span>
        <span className="lm-pass-wrap">
          <input type={show ? "text" : "password"} autoComplete={autoComplete} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
          <button type="button" className="lm-eye" onClick={() => setShow((s) => !s)} aria-label={show ? t("Hide password", "पासवर्ड छुपाएं") : t("Show password", "पासवर्ड दिखाएं")} aria-pressed={show}>
            {show ? "🙈" : "👁"}
          </button>
        </span>
      </label>
      {showRules && value.length > 0 && (
        <div className="mt-2" aria-live="polite">
          <div className="flex items-center gap-2">
            <div className="lm-strength" role="img" aria-label={strengthLabel}>
              {[1, 2, 3, 4].map((n) => <i key={n} className={n <= score ? `lm-strength-on lm-strength-${score}` : ""} />)}
            </div>
            <span className="text-[11px] font-bold text-slate-600">{strengthLabel}</span>
          </div>
          <ul className="mt-1 grid grid-cols-2 gap-x-2 text-[11px]">
            {rules.map(([ok, text]) => <li key={text} className={ok ? "text-emerald-600" : "text-slate-400"}>{ok ? "✓" : "○"} {text}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
