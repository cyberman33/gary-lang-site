import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { SITE_ORIGIN } from "@/lib/site";
import "./globals.css";

// Self-hosted via next/font — no runtime requests to Google Fonts.
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});
const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

const OG_IMAGE = `${SITE_ORIGIN}/og-image.png`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: "Gary — a friendly programming language you can try in your browser",
  description:
    "Learn to code by making real things. Gary is an easy-to-read programming language for games, tools and apps — try it free in your browser with no install, then download in one click for Windows or Linux.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Gary — write a few lines. Watch something happen.",
    description:
      "A friendly programming language for games, tools and apps. Try it free in your browser — no install or experience needed — with 100 free step-by-step lessons.",
    type: "website",
    url: "/",
    siteName: "Gary",
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "Gary — a friendly programming language you can try in your browser",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Gary — write a few lines. Watch something happen.",
    description:
      "A friendly programming language for games, tools and apps. Try it free in your browser — no install or experience needed.",
    images: [OG_IMAGE],
  },
  icons: {
    icon: [
      { url: `${SITE_ORIGIN}/icon.svg`, type: "image/svg+xml" },
      { url: `${SITE_ORIGIN}/icon-512.png`, sizes: "512x512", type: "image/png" },
    ],
    apple: `${SITE_ORIGIN}/apple-touch-icon.png`,
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrains.variable}`}>
      <body className="bg-ink font-sans text-paper">{children}</body>
    </html>
  );
}
