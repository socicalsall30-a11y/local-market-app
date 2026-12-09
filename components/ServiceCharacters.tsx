"use client";

// Decorative animated background: simple flat-style service characters drawn as inline SVG.
// Every character sits in its own absolutely positioned layer and is animated with CSS transforms
// only (cheap for the GPU). Motion is switched off by `prefers-reduced-motion` in globals.css.
import type { ReactNode } from "react";

const SKIN = "#f1c27d";

function Head({ skin = SKIN, hair = "#222" }: { skin?: string; hair?: string }) {
  return (<><circle cx="40" cy="22" r="13" fill={skin} /><path d="M27 20a13 13 0 0 1 26 0c-6-5-20-5-26 0z" fill={hair} /><circle cx="35" cy="24" r="1.4" fill="#222" /><circle cx="45" cy="24" r="1.4" fill="#222" /></>);
}
function Body({ shirt, pants = "#334155" }: { shirt: string; pants?: string }) {
  return (<><rect x="27" y="36" width="26" height="30" rx="8" fill={shirt} /><rect x="29" y="64" width="9" height="26" rx="4" fill={pants} /><rect x="42" y="64" width="9" height="26" rx="4" fill={pants} /></>);
}
function Svg({ children, w = 90, h = 100 }: { children: ReactNode; w?: number; h?: number }) {
  return <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true" focusable="false">{children}</svg>;
}

const delivery = (<Svg w={130} h={100}>
  <circle cx="30" cy="84" r="12" fill="#1f2937" /><circle cx="30" cy="84" r="5" fill="#9ca3af" /><circle cx="100" cy="84" r="12" fill="#1f2937" /><circle cx="100" cy="84" r="5" fill="#9ca3af" />
  <path d="M30 84h42l12-26h14l10 26" fill="none" stroke="#2563eb" strokeWidth="6" strokeLinejoin="round" />
  <g transform="translate(18 -4) scale(.75)"><Head /><rect x="27" y="36" width="26" height="28" rx="8" fill="#f97316" /></g>
  <rect x="6" y="36" width="28" height="26" rx="4" fill="#ef4444" /><text x="20" y="54" fontSize="10" textAnchor="middle" fill="#fff" fontWeight="700">LM</text>
</Svg>);
const sabji = (<Svg w={130} h={100}>
  <rect x="55" y="52" width="68" height="26" rx="5" fill="#92400e" /><circle cx="70" cy="86" r="9" fill="#1f2937" /><circle cx="108" cy="86" r="9" fill="#1f2937" />
  <circle cx="68" cy="46" r="8" fill="#ef4444" /><circle cx="84" cy="44" r="8" fill="#22c55e" /><circle cx="100" cy="46" r="8" fill="#f97316" /><circle cx="114" cy="47" r="7" fill="#a855f7" />
  <g transform="translate(-6 8) scale(.9)"><Head hair="#111" /><Body shirt="#16a34a" /></g>
</Svg>);
const mechanic = (<Svg><Head hair="#111" /><path d="M27 15h26v5H27z" fill="#facc15" /><Body shirt="#2563eb" pants="#1e3a8a" /><g transform="rotate(35 66 52)"><rect x="62" y="30" width="6" height="40" rx="3" fill="#9ca3af" /><circle cx="65" cy="30" r="7" fill="#9ca3af" /></g></Svg>);
const chef = (<Svg><Head /><path d="M27 12a8 8 0 0 1 8-9 9 9 0 0 1 10 0 8 8 0 0 1 8 9z" fill="#fff" stroke="#e5e7eb" /><Body shirt="#f8fafc" pants="#1f2937" /><ellipse cx="66" cy="58" rx="12" ry="5" fill="#374151" /><circle cx="66" cy="54" r="4" fill="#f59e0b" /></Svg>);
const fish = (<Svg w={110} h={80}><rect x="8" y="48" width="94" height="26" rx="6" fill="#0ea5e9" /><g><ellipse cx="34" cy="42" rx="18" ry="9" fill="#94a3b8" /><path d="M52 42l12-8v16z" fill="#94a3b8" /><circle cx="26" cy="40" r="2" fill="#111" /></g><g><ellipse cx="76" cy="38" rx="16" ry="8" fill="#fb923c" /><path d="M92 38l11-7v14z" fill="#fb923c" /><circle cx="68" cy="36" r="2" fill="#111" /></g></Svg>);
const cloth = (<Svg w={110} h={100}><rect x="6" y="14" width="98" height="5" rx="2" fill="#64748b" /><rect x="10" y="19" width="3" height="70" fill="#64748b" /><rect x="97" y="19" width="3" height="70" fill="#64748b" />{[22, 44, 66].map((x, i) => (<g key={x} transform={`translate(${x} 22)`}><path d="M0 4l8-4 8 4 6 8-6 4v22H2V16L-4 12z" fill={["#ec4899", "#6366f1", "#14b8a6"][i]} /></g>))}</Svg>);
const teacher = (<Svg><Head hair="#444" /><Body shirt="#7c3aed" /><rect x="58" y="40" width="26" height="20" rx="2" fill="#166534" stroke="#a16207" strokeWidth="2" /><path d="M62 48h10M62 54h16" stroke="#fff" strokeWidth="1.5" /></Svg>);
const chai = (<Svg w={90} h={90}><rect x="22" y="38" width="36" height="34" rx="6" fill="#fde68a" /><path d="M58 46h8a7 7 0 0 1 0 14h-8" fill="none" stroke="#fde68a" strokeWidth="5" /><rect x="22" y="38" width="36" height="8" rx="4" fill="#92400e" /><path d="M32 30c-4-6 4-8 0-14M44 30c-4-6 4-8 0-14" fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" className="lm-steam" /></Svg>);

// [component, left %, bottom %, motion class, delay, scale]
const CHARS: Array<[ReactNode, string, string, string, string, number]> = [
  [delivery, "-2%", "7%", "lm-char-drive", "0s", 1],
  [sabji, "70%", "3%", "lm-char-roll", "-6s", .95],
  [mechanic, "6%", "26%", "lm-char-bob", "-1s", .85],
  [chef, "84%", "34%", "lm-char-bob", "-2s", .8],
  [fish, "40%", "2%", "lm-char-sway", "-3s", .8],
  [cloth, "58%", "58%", "lm-char-sway", "-1.5s", .75],
  [teacher, "20%", "60%", "lm-char-bob", "-.5s", .75],
  [chai, "88%", "66%", "lm-char-float", "-2.5s", .8],
];

export default function ServiceCharacters() {
  return (
    <div className="lm-chars" aria-hidden="true">
      <div className="lm-chars-glow" />
      {CHARS.map(([node, left, bottom, motion, delay, scale], i) => (
        <div key={i} className={`lm-char ${motion}`} style={{ left, bottom, animationDelay: delay, ["--s" as string]: scale }}>
          {node}
        </div>
      ))}
    </div>
  );
}
