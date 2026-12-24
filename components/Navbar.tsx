"use client";

import { useState } from "react";
import Link from "next/link";
import { GaryLogo } from "@/components/GaryLogo";
import { GITHUB_URL, GARY_VERSION } from "@/lib/site";

const LINKS: [string, string][] = [
  ["Why Gary", "/#why"],
  ["Try it", "/#try"],
  ["Learn", "/learn"],
  ["Download", "/#install"],
  ["For developers", "/#developers"],
];

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ink/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <GaryLogo size={26} />
          <span className="text-lg font-bold tracking-tight">Gary</span>
          <span className="rounded-full border border-gary-500/30 bg-gary-500/10 px-2 py-0.5 font-mono text-[11px] text-gary-300">
            v{GARY_VERSION}
          </span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm text-mist lg:flex">
          {LINKS.map(([label, href]) => (
            <Link key={href} href={href} className="transition-colors hover:text-paper">
              {label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto hidden items-center gap-2.5 md:flex">
          <a
            href={GITHUB_URL}
            className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm text-mist transition-colors hover:border-gary-500/50 hover:text-paper"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0016 8c0-4.42-3.58-8-8-8z" />
            </svg>
            GitHub
          </a>
          <Link
            href="/#try"
            className="rounded-lg bg-gary-500 px-4 py-2 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-gary-400"
          >
            Try it free
          </Link>
        </div>
        {/* mobile menu toggle */}
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
          className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line text-mist transition-colors hover:text-paper md:hidden"
        >
          {open ? (
            <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M3 3l10 10M13 3L3 13" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M2 4h12M2 8h12M2 12h12" />
            </svg>
          )}
        </button>
      </div>
      {open && (
        <nav className="border-t border-line bg-ink px-6 py-4 md:hidden">
          <div className="flex flex-col gap-1 text-sm text-mist">
            {LINKS.map(([label, href]) => (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 transition-colors hover:bg-white/[0.04] hover:text-paper"
              >
                {label}
              </Link>
            ))}
            <div className="mt-2 flex items-center gap-2">
              <a
                href={GITHUB_URL}
                className="flex-1 rounded-lg border border-line px-3 py-2.5 text-center text-sm text-mist transition-colors hover:text-paper"
              >
                GitHub
              </a>
              <Link
                href="/#try"
                onClick={() => setOpen(false)}
                className="flex-1 rounded-lg bg-gary-500 px-3 py-2.5 text-center text-sm font-semibold text-white"
              >
                Try it free
              </Link>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
