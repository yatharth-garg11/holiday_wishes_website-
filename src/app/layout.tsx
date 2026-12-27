import React, { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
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

export const metadata: Metadata = {
  title: "Midnight Wishes — New Year's Eve Firework Sky",
  description:
    "Create your own New Year's Eve sky. Share a private link with friends who send firework wishes sealed until midnight on January 1.",
  openGraph: {
    title: "Midnight Wishes",
    description:
      "Send a private firework wish into the New Year sky. Sealed until midnight.",
    type: "website",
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
      </body>
    </html>
  );
}
