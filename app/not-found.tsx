import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <div className="hero-dots absolute inset-0" aria-hidden="true" />
      <div className="relative">
        <div className="font-mono text-xs uppercase tracking-[0.25em] text-gary-400">
          404
        </div>
        <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
          Nothing compiled here.
        </h1>
        <p className="mx-auto mt-4 max-w-md text-mist">
          The page you asked for doesn&apos;t exist — a parse error, but on our
          end. Head back home, or start learning Gary instead.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="rounded-lg bg-gary-500 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-gary-400"
          >
            Back home
          </Link>
          <Link
            href="/learn"
            className="rounded-lg border border-line px-5 py-3 text-sm font-medium text-paper transition-colors hover:border-gary-500/50"
          >
            Learn Gary
          </Link>
        </div>
      </div>
    </main>
  );
}
