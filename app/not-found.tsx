import Link from "next/link";

export default function NotFound() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 text-center">
      <div className="hero-dots absolute inset-0" aria-hidden="true" />
      <div className="aurora-blob aurora-a -left-40 -top-40 h-[420px] w-[420px]" aria-hidden="true" />
      <div className="aurora-blob aurora-b -bottom-40 -right-40 h-[420px] w-[420px]" aria-hidden="true" />
      <div className="relative">
        <div className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-gary-300">
          404
        </div>
        <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
          Oops — this page took a wrong turn.
        </h1>
        <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-mist">
          The page you were looking for does not exist. Head back home, or start learning
          Gary instead — it is free and runs in your browser.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="rounded-xl bg-gradient-to-r from-gary-500 to-violet px-5 py-3 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:brightness-110"
          >
            Back home
          </Link>
          <Link
            href="/learn"
            className="rounded-xl border border-line px-5 py-3 text-sm font-medium text-paper transition-colors hover:border-gary-500/50"
          >
            Learn Gary
          </Link>
        </div>
      </div>
    </main>
  );
}
