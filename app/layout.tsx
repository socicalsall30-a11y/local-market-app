import type { Metadata, Viewport } from "next";
import { Fredoka, Libre_Baskerville, Playfair_Display } from "next/font/google";
import "./globals.css";
import { SITE_NAME, SITE_NAME_HI, SITE_URL } from "@/lib/config";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import { LanguageProvider } from "@/components/LanguageProvider";
import GlobalChrome from "@/components/GlobalChrome";
import "leaflet/dist/leaflet.css";

const playfair = Playfair_Display({ subsets: ["latin"], weight: ["800", "900"], variable: "--font-playfair-display", display: "swap" });
const libreBaskerville = Libre_Baskerville({ subsets: ["latin"], weight: ["700"], variable: "--font-libre-baskerville", display: "swap" });
const fredoka = Fredoka({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-fredoka", display: "swap" });

const title = `${SITE_NAME} (${SITE_NAME_HI}) – Nearby Shops, Cheapest Rates & Mistri in 2 km | आस-पास की दुकान और मिस्त्री`;
const description =
  "Find nearby kirana shops, sabzi, chicken, mutton and fast food with live prices, compare today's lowest rates, and call local mistri, electricians, carpenters and teachers within 2 km. पास की दुकानें, आज का सस्ता भाव और मिस्त्री – Darbhanga, Bihar.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: `%s | ${SITE_NAME}` },
  description,
  keywords: [
    "local market", "nearby shops", "kirana store", "price comparison", "mistri near me",
    "electrician", "carpenter", "tutor", "Darbhanga", "Bihar",
    "पास की दुकान", "आज का सस्ता भाव", "मिस्त्री", "लोकल मार्केट",
  ],
  alternates: { canonical: "/" },
  manifest: "/manifest.json",
  openGraph: { title, description, url: SITE_URL, siteName: SITE_NAME, locale: "en_IN", type: "website" },
  twitter: { card: "summary", title, description },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1d4ed8",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${playfair.variable} ${libreBaskerville.variable} ${fredoka.variable}`}>
        <ServiceWorkerRegister />
        <LanguageProvider>
          <div className="min-h-screen w-full bg-white">{children}</div>
          <GlobalChrome />
        </LanguageProvider>
      </body>
    </html>
  );
}
