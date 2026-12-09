// Helpers for the "English / हिंदी" strings used across the app.
// A string such as "Orders / ऑर्डर" or "General Store (किराना दुकान)" is split into its two
// languages so the screen can show pure English or pure Hindi, depending on the toggle.
const DEVANAGARI = /[ऀ-ॿ]/;

export type Language = "en" | "hi";

export function splitBi(s: string): { en: string; hi: string } | null {
  if (!DEVANAGARI.test(s)) return null;

  // "English / हिंदी"
  let from = 0;
  for (;;) {
    const i = s.indexOf(" / ", from);
    if (i < 0) break;
    const left = s.slice(0, i);
    const right = s.slice(i + 3);
    if (!DEVANAGARI.test(left) && DEVANAGARI.test(right)) return { en: left.trim(), hi: right.trim() };
    from = i + 3;
  }

  // "English (हिंदी)"
  const m = s.match(/^([^()ऀ-ॿ]*?)\s*\(([^()]*[ऀ-ॿ][^()]*)\)\s*$/);
  if (m && m[1].trim()) return { en: m[1].trim(), hi: m[2].trim() };

  // "हिंदी (English)" – used for order lines saved by older versions
  const r = s.match(/^([^()]*[ऀ-ॿ][^()]*?)\s*\(([^()ऀ-ॿ]+)\)\s*$/);
  if (r && r[2].trim()) return { en: r[2].trim(), hi: r[1].trim() };

  return null;
}

// Returns the string in the chosen language; strings that are not bilingual come back unchanged.
export function pickLang(s: string, language: Language): string {
  const parts = splitBi(s);
  if (!parts) return s;
  return language === "hi" ? parts.hi : parts.en;
}
