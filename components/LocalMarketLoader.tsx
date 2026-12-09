"use client";

import { useEffect, useState } from "react";

type LoaderGroup = "transport" | "education" | "repair" | "laundry" | "food" | "grocery";
const groups: LoaderGroup[] = ["transport", "education", "repair", "laundry", "food", "grocery"];

function GroupPaths({ group }: { group: LoaderGroup }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 2.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (group === "transport") return <><path {...common} d="M5 14h14l-1.2-5.2A2 2 0 0 0 15.8 7H8.2a2 2 0 0 0-2 1.8L5 14Z" /><path {...common} d="M7 14v3m10-3v3M7 11h10" /><circle {...common} cx="8" cy="17" r="1.5" /><circle {...common} cx="16" cy="17" r="1.5" /></>;
  if (group === "education") return <><path {...common} d="m3 9 9-4 9 4-9 4-9-4Z" /><path {...common} d="M7 11v4c2.7 2 7.3 2 10 0v-4M21 10v5" /></>;
  if (group === "repair") return <><path {...common} d="m14 5 5 5M17 4l3 3-8 8-3-3 8-8ZM5 19l4-4M4 20l2-1" /></>;
  if (group === "laundry") return <><path {...common} d="M6 5h12l1 14H5L6 5Zm2-2h8M8 10c2-2 3 .1 5-1.5 2-1.5 2 1.2 3 1.5M8 16h8" /></>;
  if (group === "food") return <><path {...common} d="M4 12h16M6 12c0 5 2 7 6 7s6-2 6-7M8 9c1-3 3-4 4-4s3 1 4 4M10 3v2m4-2v2" /></>;
  return <><path {...common} d="M5 9h14l-1 10H6L5 9Z" /><path {...common} d="M8 9V6h8v3M4 9h16M9 13h6" /></>;
}

function PinIcon() {
  return <svg className="lm-circular-loader-pin" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12Z" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="9" r="2.5" fill="currentColor" /></svg>;
}

function GroupIcon({ group }: { group: LoaderGroup }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><GroupPaths group={group} /></svg>;
}

export default function LocalMarketLoader({ label = "Loading" }: { label?: string }) {
  const [active, setActive] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setActive((value) => (value + 1) % groups.length), 1900);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <div className="lm-circular-loader" role="status" aria-live="polite" aria-label={label}>
      <div className="lm-circular-loader-orbit" aria-hidden="true">
        {Array.from({ length: 8 }, (_, index) => <span key={index} className="lm-circular-loader-dot" style={{ transform: `rotate(${index * 45}deg) translateY(-58px)` }} />)}
      </div>
      <div className="lm-circular-loader-center"><PinIcon /></div>
      <div className="lm-circular-loader-badge lm-circular-loader-badge-top"><GroupIcon group={groups[active]} /></div>
      <div className="lm-circular-loader-badge lm-circular-loader-badge-right"><GroupIcon group={groups[(active + 1) % groups.length]} /></div>
      <div className="lm-circular-loader-badge lm-circular-loader-badge-bottom"><GroupIcon group={groups[(active + 2) % groups.length]} /></div>
      <div className="lm-circular-loader-badge lm-circular-loader-badge-left"><GroupIcon group={groups[(active + 3) % groups.length]} /></div>
    </div>
  );
}
