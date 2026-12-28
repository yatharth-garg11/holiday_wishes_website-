import React, { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import { InAppBrowserBanner } from "@/components/InAppBrowserBanner";
import { NewYearArrivalExperience } from "@/components/NewYearArrivalExperience";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-playfair",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.startsWith("http") ? explicit : `https://${explicit}`;
  const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (prod) return `https://${prod}`;
  const vercel = process.env.VERCEL_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

const SITE_URL = getSiteUrl();
const SITE_TITLE = "Midnight Wishes — New Year's Eve 2027 Lantern Sky";
const SITE_DESCRIPTION =
  "Share your 4-digit sky code and collect private lantern wishes sealed until January 1, 2027, at 12:00 AM IST (UTC+5:30).";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Midnight Wishes",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#04030c",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${plusJakarta.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#04030c] font-sans text-[#f4f2ff] selection:bg-[#a855f7]/35 selection:text-[#e0f2fe]">
        {children}
        <Suspense fallback={null}>
          <NewYearArrivalExperience />
        </Suspense>
        <InAppBrowserBanner />
      </body>
    </html>
  );
}
