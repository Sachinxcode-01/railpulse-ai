import type { Metadata, Viewport } from "next";
import { Geist_Mono, Inter, Noto_Sans_Devanagari, Space_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import { AppProviders } from "@/providers/app-providers";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  variable: "--font-noto-devanagari",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "RailPulse AI — See the Crowd Before You Board",
    template: "%s | RailPulse AI",
  },
  description:
  "AI-powered crowd intelligence for smarter, safer, and more informed Mumbai suburban railway journeys. Privacy-first visible doorway estimation and 12-coach comparative radar.",
  keywords: [
    "RailPulse AI",
    "Mumbai local train crowd",
    "12-coach radar",
    "railway crowd intelligence",
    "Mumbai suburban rail",
    "privacy-first computer vision",
  ],
  openGraph: {
    title: "RailPulse AI — See the Crowd Before You Board",
    description:
      "AI-powered crowd intelligence for smarter, safer, and more informed railway journeys.",
    type: "website",
    locale: "en_IN",
  },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icons/railpulse-mark.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#070B14",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`dark ${spaceGrotesk.variable} ${inter.variable} ${geistMono.variable} ${notoDevanagari.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
