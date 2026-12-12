import Link from "next/link";
import { GaryLogo } from "@/components/GaryLogo";
import { COPYRIGHT_YEAR, GITHUB_URL } from "@/lib/site";

export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <GaryLogo size={24} />
              <span className="text-lg font-bold tracking-tight">Gary</span>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-mist">
              A natively compiled, general-purpose language with Python-level
              ergonomics, memory safety without lifetimes, and zero GC pauses.
            </p>
          </div>
          <nav className="flex flex-wrap gap-x-7 gap-y-2 text-sm text-mist">
            <Link href="/#features" className="transition-colors hover:text-paper">Features</Link>
            <Link href="/#tour" className="transition-colors hover:text-paper">Tour</Link>
            <Link href="/learn" className="transition-colors hover:text-paper">Learn</Link>
            <Link href="/#try" className="transition-colors hover:text-paper">Playground</Link>
            <Link href="/#install" className="transition-colors hover:text-paper">Install</Link>
            <a href={GITHUB_URL} className="transition-colors hover:text-paper">GitHub</a>
          </nav>
        </div>
        <div className="mt-10 flex flex-col gap-2 border-t border-line pt-6 text-xs text-mist">
          <span>
            Gary is a new, work-in-progress language — expect rough edges,
            bugs, and breaking changes.
          </span>
          <span>
            Gary was created by a human with AI assistance: the language and
            this website were built by AI under human direction and guidance.
          </span>
          <span>
            MIT licensed, &copy; {COPYRIGHT_YEAR} cyberman33. Provided &quot;as is&quot;,
            without warranty of any kind. Use at your own risk. This site
            collects no personal data and loads everything — fonts included —
            from this page itself.
          </span>
        </div>
      </div>
    </footer>
  );
}
