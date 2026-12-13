import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Jost } from "next/font/google";
import { currentSeason } from "@/lib/season";
import { getLang } from "@/lib/i18n";
import "./globals.css";

const serif = Bodoni_Moda({ subsets: ["latin", "latin-ext"], variable: "--serif", display: "swap", style: ["normal", "italic"] });
const sans = Jost({ subsets: ["latin", "latin-ext"], variable: "--sans", display: "swap" });

export const metadata: Metadata = {
  title: "Naš drugi dom",
  description: "Rezervacije družinskih hiš v Bohinju in na Krasu",
  appleWebApp: { capable: true, title: "Drugi dom", statusBarStyle: "default" },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1b2228" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={lang} data-season={currentSeason()} className={`${serif.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
