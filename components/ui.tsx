"use client";

import { useLanguage } from "./LanguageProvider";
export function Stars({ value, count }: { value: number; count?: number }) {
  const { language, bi } = useLanguage();
  const full = Math.round(value);
  return (
    <span className="inline-flex items-center gap-1 text-sm" aria-label={`${value} stars`}>
      <span className="text-amber-500">
        {"★".repeat(full)}
        <span className="text-gray-300">{"★".repeat(5 - full)}</span>
      </span>
      <span className="text-xs text-gray-600">
        {value > 0 ? value.toFixed(1) : <Badge color="gray">{bi("New / नया")}</Badge>}
        {count ? ` (${count})` : ""}
      </span>
    </span>
  );
}

export function Skeleton({ className = "h-16" }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-gray-200 ${className}`} />;
}

export function SkeletonList({ n = 3 }: { n?: number }) {
  return (
    <div className="space-y-3 p-4">
      {Array.from({ length: n }).map((_, i) => (
        <Skeleton key={i} className="h-24" />
      ))}
    </div>
  );
}

export function Badge({ children, color = "gray", fontStyle = "promo" }: { children: React.ReactNode; color?: "gray" | "green" | "blue" | "red" | "amber"; fontStyle?: "promo" | "classic" }) {
  const map = {
    gray: "bg-gray-100 text-gray-700",
    green: "bg-green-100 text-green-800",
    blue: "bg-blue-100 text-blue-800",
    red: "bg-red-100 text-red-800",
    amber: "bg-amber-100 text-amber-800",
  } as const;
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${fontStyle === "classic" ? "lm-classic-serif" : "lm-promo-badge"} ${map[color]}`}>{children}</span>;
}
