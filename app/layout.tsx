import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gary — Python ergonomics, native speed, zero GC pauses",
  description:
    "Gary is a natively compiled, general-purpose programming language for apps, tools, and games. Python-level ergonomics, memory safety without borrow-checker lifetimes, and zero garbage-collection pauses — compiled straight to machine code with Cranelift.",
  openGraph: {
    title: "Gary — the language that gets out of your way",
    description:
      "Natively compiled. Python-clean syntax. Memory safety without lifetimes, zero GC pauses, 128-bit SIMD, multi-core tasks, and built-in GPU compute & windowing.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:ital,wght@0,400;0,500;0,600;1,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-ink font-sans text-paper">{children}</body>
    </html>
  );
}
