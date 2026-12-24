import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { HeroDemo } from "@/components/HeroDemo";
import { PathCards } from "@/components/PathCards";
import { Playground } from "@/components/Playground";
import { DeveloperDetails } from "@/components/DeveloperDetails";
import { Reveal } from "@/components/Reveal";
import {
  GARY_VERSION,
  INSTALLER_ASSETS,
  RELEASE_URL,
  releaseAssetUrl,
} from "@/lib/site";

function Code({ children }: { children: React.ReactNode }) {
  return (
    <code className="rounded bg-white/[0.08] px-1.5 py-0.5 font-mono text-[0.85em] text-gary-300">
      {children}
    </code>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <div className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-gary-300">
      {children}
    </div>
  );
}

function Icon({ d, extra }: { d: string; extra?: React.ReactNode }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
      {extra}
    </svg>
  );
}

const STEPS = [
  {
    n: "1",
    title: "Write your idea",
    desc: "Type a few plain-looking lines. If you can write a text message, you can write your first program.",
    color: "from-gary-400 to-gary-600",
    ring: "border-gary-400/40 bg-gary-500/10 text-gary-200",
  },
  {
    n: "2",
    title: "Press Run",
    desc: "See the answer in a blink — right in your browser or on your computer. No setup, no waiting around.",
    color: "from-violet to-pink",
    ring: "border-violet/40 bg-violet/10 text-violet",
  },
  {
    n: "3",
    title: "Make it yours",
    desc: "Change the numbers, add a twist, try a bigger idea. A game, a small tool, a story generator — it all starts here.",
    color: "from-teal to-lime",
    ring: "border-teal/40 bg-teal/10 text-teal",
  },
];

const BENEFITS = [
  {
    title: "Easy to read",
    desc: "Short, friendly lines and clear blocks. Code that looks a bit like English — with f-strings for filling in the blanks.",
    accent: "text-gary-300",
    tile: "from-gary-400/25 to-gary-600/10 border-gary-400/30",
    icon: <Icon d="M4 5h16v14H4z" extra={<><path d="M8 9l2.5 2.5L8 14M13 14h3" /></>} />,
  },
  {
    title: "See results instantly",
    desc: "Press Run and the answer appears immediately. Watching your words turn into something real is the best part of coding.",
    accent: "text-violet",
    tile: "from-violet/25 to-violet/5 border-violet/30",
    icon: <Icon d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />,
  },
  {
    title: "Mistakes caught early",
    desc: "Helpful error messages explain what went wrong, and safety checks are on by default — so small slips don’t turn into mystery bugs.",
    accent: "text-amber",
    tile: "from-amber/25 to-amber/5 border-amber/30",
    icon: <Icon d="M12 3l7 3v5c0 4.6-3 7.6-7 9.2C8 18.6 5 15.6 5 11V6l7-3z" extra={<path d="M9.2 11.6l2 2 3.6-4.2" />} />,
  },
  {
    title: "Batteries included",
    desc: "Pictures, sound, game controllers, databases, files and maths come built in. No hunting for add-ons before you can make something fun.",
    accent: "text-teal",
    tile: "from-teal/25 to-teal/5 border-teal/30",
    icon: <Icon d="M12 3l9 5-9 5-9-5 9-5z" extra={<path d="M3 13.5l9 5 9-5" />} />,
  },
  {
    title: "One-click setup",
    desc: "The Windows installer includes everything — the language, the tools and a C compiler. No admin rights, no configuration, works offline.",
    accent: "text-coral",
    tile: "from-coral/25 to-coral/5 border-coral/30",
    icon: <Icon d="M12 3v12m0 0l-4-4m4 4l4-4M4 19h16" />,
  },
  {
    title: "Free and open",
    desc: "MIT licensed, no account, no ads, no tracking. Runs on Windows and Linux, and the whole learning course is free too.",
    accent: "text-lime",
    tile: "from-lime/25 to-lime/5 border-lime/30",
    icon: <Icon d="M12 20s-7-4.4-7-9.5A4 4 0 0112 7a4 4 0 017 3.5C19 15.6 12 20 12 20z" />,
  },
];

const LEARN_CARDS = [
  {
    emoji: "👀",
    title: "Watch & learn",
    desc: "Short visual explainers show how a piece of code works before you try it.",
    tile: "from-gary-500/20 to-violet/10 border-gary-400/25",
  },
  {
    emoji: "🧠",
    title: "Quick quizzes",
    desc: "Little questions check your understanding and explain the answer straight away.",
    tile: "from-violet/20 to-pink/10 border-violet/25",
  },
  {
    emoji: "⌨️",
    title: "Write real code",
    desc: "Type code in your browser, press Run, and get instant feedback when it works.",
    tile: "from-teal/20 to-lime/10 border-teal/25",
  },
];

export default function Home() {
  const installer = INSTALLER_ASSETS[0];
  const portable = INSTALLER_ASSETS[1];

  return (
    <main className="overflow-x-clip">
      <Navbar />

      {/* ---------- hero ---------- */}
      <section className="relative overflow-hidden">
        <div className="hero-dots absolute inset-0" aria-hidden="true" />
        <div className="aurora-blob aurora-a -left-40 -top-48 h-[520px] w-[520px]" aria-hidden="true" />
        <div className="aurora-blob aurora-b right-[-140px] top-[-120px] h-[460px] w-[460px]" aria-hidden="true" />
        <div className="aurora-blob aurora-c bottom-[-180px] left-[35%] h-[380px] w-[380px]" aria-hidden="true" />
        {/* floating sparkles */}
        <span className="float-slow absolute left-[6%] top-[22%] hidden select-none text-2xl text-gary-300/70 xl:block" aria-hidden="true">✦</span>
        <span className="float-slower absolute left-[48%] top-[10%] hidden select-none text-xl text-violet/70 xl:block" aria-hidden="true">✦</span>
        <span className="wiggle absolute bottom-[16%] left-[3%] hidden select-none text-2xl text-teal/60 xl:block" aria-hidden="true">✦</span>

        <div className="relative mx-auto grid max-w-6xl gap-12 px-6 pb-20 pt-14 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:pt-20">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-2 rounded-full border border-gary-400/30 bg-gary-500/10 px-3.5 py-1.5 text-xs font-medium text-gary-200 animate-fade-up">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-teal" aria-hidden="true" />
              Meet Gary — a friendly programming language
            </span>
            <h1 className="mt-6 text-[2.6rem] font-extrabold leading-[1.05] tracking-tight animate-fade-up delay-1 sm:text-5xl lg:text-6xl">
              Write a few lines.
              <br />
              <span className="text-gradient">Watch something happen.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-mist animate-fade-up delay-2">
              Gary is an easy-to-read programming language for making games, tools and
              apps. Try it right here in your browser — no install, no setup, and no
              experience needed.
            </p>
            <div className="mt-8 flex flex-wrap gap-3 animate-fade-up delay-3">
              <a
                href="#try"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-gary-500 to-violet px-6 py-3.5 text-sm font-semibold text-white shadow-[0_12px_35px_-12px_rgba(87,169,255,0.8)] transition-all hover:-translate-y-0.5 hover:brightness-110"
              >
                Try it in your browser <span aria-hidden="true">→</span>
              </a>
              <a
                href="#install"
                className="inline-flex items-center gap-2 rounded-xl border border-line bg-white/[0.03] px-6 py-3.5 text-sm font-semibold text-paper transition-all hover:-translate-y-0.5 hover:border-gary-400/50"
              >
                Download for Windows
              </a>
            </div>
            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-2.5 text-sm text-mist">
              <span className="inline-flex items-center gap-2"><span className="text-teal" aria-hidden="true">✓</span> 100 free lessons</span>
              <span className="inline-flex items-center gap-2"><span className="text-teal" aria-hidden="true">✓</span> Nothing to install to try</span>
              <span className="inline-flex items-center gap-2"><span className="text-teal" aria-hidden="true">✓</span> Free &amp; open source</span>
            </div>
          </div>

          <div className="min-w-0 animate-fade-up delay-2">
            <HeroDemo />
          </div>
        </div>
      </section>

      {/* ---------- how it works ---------- */}
      <section id="how" className="scroll-mt-20 border-t border-line bg-panel/25">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <Reveal>
            <Eyebrow>what is Gary?</Eyebrow>
            <h2 className="mt-3 max-w-3xl text-3xl font-bold tracking-tight sm:text-4xl">
              A programming language is how you tell a computer what to do.
              <span className="text-mist"> Gary is one that feels friendly from day one.</span>
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-mist">
              You do not need to know anything about computers to start. Just type a few
              lines in plain-looking English, press Run, and see what happens.
            </p>
          </Reveal>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={i * 90}>
                <div className="card-lift relative h-full overflow-hidden rounded-3xl border border-line bg-panel/60 p-6">
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl border text-lg font-bold ${s.ring}`}
                    >
                      {s.n}
                    </span>
                    <span
                      className={`h-1.5 flex-1 rounded-full bg-gradient-to-r ${s.color} opacity-70`}
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-5 text-lg font-semibold">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-mist">{s.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- paths ---------- */}
      <section className="border-t border-line">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <Reveal>
            <Eyebrow>pick a path</Eyebrow>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              What would you like to make first?
            </h2>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-mist">
              Pick whatever sounds fun — you can always try the other paths later.
            </p>
          </Reveal>
          <Reveal className="mt-8" delay={80}>
            <PathCards />
          </Reveal>
        </div>
      </section>

      {/* ---------- why gary ---------- */}
      <section id="why" className="scroll-mt-20 border-t border-line bg-panel/25">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <Reveal>
            <Eyebrow>why Gary</Eyebrow>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              The good stuff, without the jargon.
            </h2>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-mist">
              Gary is built to be pleasant to learn and dependable to use — whether you
              are writing your very first line or your hundredth project.
            </p>
          </Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {BENEFITS.map((b, i) => (
              <Reveal key={b.title} delay={(i % 3) * 90}>
                <div className="card-lift h-full rounded-3xl border border-line bg-panel/60 p-6 hover:border-white/20">
                  <div
                    className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl border bg-gradient-to-br ${b.tile} ${b.accent}`}
                  >
                    {b.icon}
                  </div>
                  <h3 className="mt-4 text-lg font-semibold">{b.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-mist">{b.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- playground ---------- */}
      <section id="try" className="scroll-mt-20 border-t border-line">
        <div className="relative overflow-hidden">
          <div className="aurora-blob aurora-b right-[-160px] top-[-120px] h-[360px] w-[360px] opacity-30" aria-hidden="true" />
          <div className="relative mx-auto max-w-6xl px-6 py-20">
            <Reveal>
              <Eyebrow>try it</Eyebrow>
              <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                Try it yourself — right here, right now.
              </h2>
              <p className="mt-3 max-w-2xl text-base leading-relaxed text-mist">
                Pick a mini-project, press <strong className="text-paper">Run</strong>, then
                change a number or a word and press Run again. Nothing to install, and your
                code never leaves this page.
              </p>
            </Reveal>
            <Reveal className="mt-8" delay={80}>
              <Playground />
            </Reveal>
            <p className="mt-6 max-w-3xl text-sm leading-relaxed text-mist">
              This mini playground runs a friendly slice of Gary in your browser. The free
              desktop app adds windows, games, graphics, sound, files, databases and more —
              and it is the same language you are writing here.
            </p>
          </div>
        </div>
      </section>

      {/* ---------- learn ---------- */}
      <section id="learn" className="scroll-mt-20 border-t border-line bg-panel/25">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <Reveal>
            <Eyebrow>learn gary</Eyebrow>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Learn step by step — free, in your browser.
            </h2>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-mist">
              100 short lessons across 10 friendly modules, from your very first print to
              building bigger ideas. No install needed — progress is saved on your device.
            </p>
          </Reveal>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {LEARN_CARDS.map((c, i) => (
              <Reveal key={c.title} delay={i * 90}>
                <div className={`card-lift h-full rounded-3xl border bg-gradient-to-br p-6 ${c.tile}`}>
                  <span className="text-2xl" aria-hidden="true">{c.emoji}</span>
                  <h3 className="mt-3 text-lg font-semibold">{c.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-mist">{c.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-8" delay={120}>
            <div className="flex flex-col items-start gap-5 rounded-3xl border border-gary-500/30 bg-gradient-to-br from-gary-500/15 via-violet/10 to-teal/10 p-7 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-xl font-bold tracking-tight sm:text-2xl">
                  Ready for your first program?
                </h3>
                <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-mist">
                  Lesson 3 is a real, running program you write yourself — and it takes
                  about two minutes. No account, no download.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/learn?lesson=003"
                  className="shrink-0 rounded-xl bg-gary-500 px-5 py-3 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-gary-400"
                >
                  Start your first program →
                </Link>
                <Link
                  href="/learn"
                  className="shrink-0 rounded-xl border border-line px-5 py-3 text-sm font-medium text-paper transition-colors hover:border-gary-500/50"
                >
                  Browse all 100 lessons
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---------- install ---------- */}
      <section id="install" className="scroll-mt-20 border-t border-line">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <Reveal>
            <Eyebrow>get gary</Eyebrow>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Get Gary in one click.
            </h2>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-mist">
              When you are ready to make bigger things — with windows, games and files —
              install the full package. Everything you need is in one download.
            </p>
          </Reveal>

          <div className="mt-10 grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
            <Reveal>
              <div className="relative h-full overflow-hidden rounded-3xl border border-gary-500/30 bg-gradient-to-br from-gary-500/15 via-panel to-violet/10 p-7 sm:p-8">
                <div className="absolute -right-16 -top-16 h-52 w-52 rounded-full bg-gary-500/20 blur-3xl" aria-hidden="true" />
                <div className="relative">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-3xl" aria-hidden="true">🪟</span>
                    <div>
                      <h3 className="text-xl font-bold tracking-tight">Gary for Windows</h3>
                      <p className="text-sm text-mist">
                        Version {GARY_VERSION} · Windows 10 &amp; 11 (64-bit)
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 max-w-lg text-sm leading-relaxed text-mist">
                    Everything is included: the language, the built-in editor tools, and a
                    C compiler — so there is nothing else to install or configure. No admin
                    rights needed, and it works offline.
                  </p>
                  <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                    <a
                      href={releaseAssetUrl(installer.file)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-gary-500 to-violet px-6 py-3.5 text-sm font-semibold text-white shadow-[0_12px_35px_-12px_rgba(87,169,255,0.9)] transition-all hover:-translate-y-0.5 hover:brightness-110"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 19h16" />
                      </svg>
                      Download for Windows
                    </a>
                    <a
                      href={releaseAssetUrl(portable.file)}
                      className="inline-flex items-center justify-center rounded-xl border border-line bg-white/[0.03] px-5 py-3.5 text-sm font-medium text-paper transition-colors hover:border-gary-500/50"
                    >
                      Portable zip (no installer)
                    </a>
                  </div>
                  <p className="mt-3 font-mono text-[11px] text-mist">
                    {installer.file} · {portable.file}
                  </p>
                  <p className="mt-3 text-xs leading-relaxed text-mist">
                    No admin rights · Works offline · Free and open source.{" "}
                    <a
                      href={RELEASE_URL}
                      className="text-gary-300 underline underline-offset-4 hover:text-gary-100"
                    >
                      See all files on GitHub
                    </a>
                  </p>
                  <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-white/10 pt-4 text-xs text-mist">
                    <span className="font-medium text-paper">Using Linux?</span>
                    <a
                      href={releaseAssetUrl("gary-linux-x86_64-bundle.tar.gz")}
                      className="text-gary-300 underline underline-offset-4 hover:text-gary-100"
                    >
                      Download the Linux bundle
                    </a>
                    <a
                      href="#developers"
                      className="text-mist underline underline-offset-4 hover:text-paper"
                    >
                      Raw binaries &amp; instructions
                    </a>
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal delay={90}>
              <div className="h-full rounded-3xl border border-line bg-panel/60 p-7">
                <h3 className="text-lg font-semibold">Three tiny steps</h3>
                <ol className="mt-5 space-y-5">
                  <li className="flex gap-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gary-400/40 bg-gary-500/10 text-sm font-bold text-gary-200">1</span>
                    <div>
                      <p className="text-sm font-semibold text-paper">Download and run the installer</p>
                      <p className="mt-1 text-sm leading-relaxed text-mist">
                        Double-click the file you downloaded and follow the prompts.
                      </p>
                    </div>
                  </li>
                  <li className="flex gap-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-violet/40 bg-violet/10 text-sm font-bold text-violet">2</span>
                    <div>
                      <p className="text-sm font-semibold text-paper">If Windows shows a blue notice</p>
                      <p className="mt-1 text-sm leading-relaxed text-mist">
                        Because Gary is a small project, click <em>More info</em> →{" "}
                        <em>Run anyway</em>. That is completely normal for new apps.
                      </p>
                    </div>
                  </li>
                  <li className="flex gap-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-teal/40 bg-teal/10 text-sm font-bold text-teal">3</span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-paper">Say hello</p>
                      <p className="mt-1 text-sm leading-relaxed text-mist">
                        Open a terminal and run a tiny program. Save this as{" "}
                        <Code>hello.gary</Code>:
                      </p>
                      <pre className="mt-2 overflow-x-auto rounded-xl border border-line bg-code px-3.5 py-2.5 font-mono text-xs leading-6 text-paper/90 thin-scroll">
                        <code>print &quot;Hello from Gary!&quot;;</code>
                      </pre>
                      <p className="mt-2 text-sm leading-relaxed text-mist">
                        Then type{" "}
                        <Code>gary run hello.gary</Code>.
                      </p>
                    </div>
                  </li>
                </ol>
                <p className="mt-6 rounded-xl border border-line bg-black/20 px-4 py-3 text-xs leading-relaxed text-mist">
                  💡 Not sure where to start after installing? The free{" "}
                  <Link href="/learn" className="text-gary-300 underline underline-offset-4 hover:text-gary-100">
                    step-by-step course
                  </Link>{" "}
                  works in your browser and needs no setup at all.
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ---------- developers / under the hood ---------- */}
      <section id="developers" className="scroll-mt-20 border-t border-line bg-panel/25">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <Reveal>
            <Eyebrow>for developers &amp; the curious</Eyebrow>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Under the hood.
            </h2>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-mist">
              You do not need any of this to start learning. It is here for people who
              like to peek inside, verify downloads, or wire Gary into their own tools.
            </p>
          </Reveal>
          <Reveal className="mt-8" delay={80}>
            <DeveloperDetails />
          </Reveal>
        </div>
      </section>

      <Footer />
    </main>
  );
}
