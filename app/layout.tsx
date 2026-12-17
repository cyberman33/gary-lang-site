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
  title: "Gary — Python ergonomics, native speed, zero GC pauses",
  description:
    "Gary is a natively compiled, general-purpose programming language for apps, tools, and games. Python-level ergonomics, memory safety without borrow-checker lifetimes, and zero garbage-collection pauses — a self-hosted compiler that emits C99 for native machine code.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Gary — the language that gets out of your way",
    description:
      "Natively compiled. Python-clean syntax. Memory safety without lifetimes, zero GC pauses, 128-bit SIMD, multi-core tasks, and built-in GPU compute & windowing.",
    type: "website",
    url: "/",
    siteName: "Gary",
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "Gary — a natively compiled language with Python-level ergonomics",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Gary — the language that gets out of your way",
    description:
      "Natively compiled. Python-clean syntax. Memory safety without lifetimes, zero GC pauses, SIMD, multi-core tasks, GPU compute & windowing.",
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
