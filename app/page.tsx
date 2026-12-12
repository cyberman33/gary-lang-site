import Link from "next/link";
import { GaryLogo } from "@/components/GaryLogo";
import { CodeBlock } from "@/components/CodeBlock";
import { TourTabs } from "@/components/TourTabs";
import { Playground } from "@/components/Playground";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { highlightGary } from "@/lib/gary/highlight";
import { EXAMPLES } from "@/lib/gary/examples";
import {
  GARY_VERSION,
  INSTALLER_ASSETS,
  RELEASE_ASSETS,
  RELEASE_URL,
  TEST_COUNT,
  releaseAssetUrl,
} from "@/lib/site";

function Code({ children }: { children: React.ReactNode }) {
  return (
    <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[0.85em] text-gary-300">
      {children}
    </code>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <div className="font-mono text-xs uppercase tracking-[0.25em] text-gary-400">
      {children}
    </div>
  );
}

function Icon({ d, extra }: { d: string; extra?: React.ReactNode }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
      {extra}
    </svg>
  );
}

const FEATURES = [
  {
    icon: (
      <Icon
        d="M12 3l7 3v5c0 4.6-3 7.6-7 9.2C8 18.6 5 15.6 5 11V6l7-3z"
        extra={<path d="M9.2 11.6l2 2 3.6-4.2" />}
      />
    ),
    title: "Memory safety, no lifetimes",
    desc: (
      <>
        Value semantics with Copy-on-Write and ARC. Assigning <Code>b = a;</Code> never
        secretly aliases, <Code>imut</Code> purity is checked transitively, and{" "}
        <Code>inout</Code> makes in-place mutation explicit — zero lifetime annotations.
      </>
    ),
  },
  {
    icon: (
      <Icon d="M12 3l9 5-9 5-9-5 9-5z" extra={<path d="M3 13.5l9 5 9-5" />} />
    ),
    title: "Zero GC pauses",
    desc: (
      <>
        Wrap hot loops or game frames in <Code>arena: ... end:</Code> to bulk-reclaim
        temporaries in one deterministic sweep. <Code>value struct</Code> types live
        entirely on the stack with zero heap allocations.
      </>
    ),
  },
  {
    icon: (
      <Icon
        d="M6 6h12v12H6z"
        extra={
          <>
            <rect x="10" y="10" width="4" height="4" />
            <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
          </>
        }
      />
    ),
    title: "Compiles to machine code",
    desc: (
      <>
        A compiler written in Rust emits native x86-64 / ARM64 through Cranelift.{" "}
        <Code>gary run</Code> executes in RAM in milliseconds; <Code>gary build</Code>{" "}
        emits standalone executables with no linker and no runtime install.
      </>
    ),
  },
  {
    icon: (
      <Icon
        d="M12 3a9 9 0 100 18 9 9 0 000-18z"
        extra={<path d="M8.4 12.2l2.4 2.4 4.8-5.2" />}
      />
    ),
    title: "Checked arithmetic, always",
    desc: (
      <>
        Integer overflow panics instead of silently wrapping — even in release builds.
        Out-of-range literals are compile errors, indexing is bounds-checked, and
        recursion has a built-in depth guard.
      </>
    ),
  },
  {
    icon: (
      <Icon
        d="M6 11h12v9H6z"
        extra={<path d="M8.5 11V8a3.5 3.5 0 017 0v3" />}
      />
    ),
    title: "Capability sandboxing",
    desc: (
      <>
        Imported modules get zero filesystem or C-FFI access by default. Grants are
        explicit (<Code>import storage with [fs];</Code>), non-escalatable, and
        revocable at the entry point with <Code>deny [fs];</Code>.
      </>
    ),
  },
  {
    icon: (
      <Icon
        d="M12 3a9 9 0 100 18 9 9 0 000-18z"
        extra={<path d="M12 8v5" />}
      />
    ),
    title: "Errors without Result<T, E>",
    desc: (
      <>
        Mark a function <Code>{"-> int?"}</Code>, raise with <Code>fail "msg";</Code>,
        fall back inline with <Code>divide(10, 0) or -1</Code>, propagate with{" "}
        <Code>?</Code>, or catch with <Code>try: ... catch err: ... end:</Code>. The
        compiler guarantees nothing is silently ignored.
      </>
    ),
  },
  {
    icon: (
      <Icon d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />
    ),
    title: "SIMD & multi-core",
    desc: (
      <>
        First-class 128-bit <Code>f32x4</Code> maps to hardware SSE/AVX registers, and{" "}
        <Code>spawn fn(...) -&gt; Task[T]</Code> runs on a work-stealing thread pool with
        compile-time rejection of unsafe spawns.
      </>
    ),
  },
  {
    icon: (
      <Icon d="M3 5h18v12H3z" extra={<path d="M8 21h8M12 17v4" />} />
    ),
    title: "GPU & windowing built in",
    desc: (
      <>
        <Code>import gpu;</Code> runs WGSL compute shaders and <Code>import window;</Code>{" "}
        opens a hardware-accelerated 2D window with input — on Vulkan, DX12 and
        OpenGL, shipping in the Windows and Linux binaries.
      </>
    ),
  },
  {
    icon: (
      <Icon d="M8 7l-5 5 5 5M16 7l5 5-5 5" />
    ),
    title: "Python & Rust interop",
    desc: (
      <>
        Call into CPython with <Code>import py;</Code> or pull in Rust crates with{" "}
        <Code>import rust;</Code>, plus a C FFI. All of it sits behind the
        capability sandbox, so untrusted code can&apos;t reach for them.
      </>
    ),
  },
];

const SAFETY_ROWS = [
  {
    g: "Integer overflow",
    d: "checked math",
    rust: "Silently wraps (two's complement) in release builds",
    gary: "Always checked — clean runtime panic",
  },
  {
    g: "Narrowing casts",
    d: "u8 = 300",
    rust: "as u8 silently truncates",
    gary: "Compile error on bad literals; checked panic at runtime",
  },
  {
    g: "Infinite recursion",
    d: "runaway calls",
    rust: "Hard OS stack-overflow crash",
    gary: "Built-in call-depth guard (4096) with a clean panic",
  },
  {
    g: "Aliased mutation",
    d: "shared mutable state",
    rust: "Prevented by the borrow checker",
    gary: "Prevented by Copy-on-Write value semantics",
  },
  {
    g: "Immutability",
    d: "imut values",
    rust: "&self vs &mut self signature boilerplate",
    gary: "Compiler detects transitive self-mutation automatically",
  },
  {
    g: "Dependency sandboxing",
    d: "supply-chain safety",
    rust: "Any crate can touch disk or FFI",
    gary: "Compile-time capabilities: with [fs, ffi] · deny [...]",
  },
];

const CHECKSUM_SH = `# Windows (PowerShell) - print the hash, compare with SHA256SUMS.txt
Get-FileHash Gary-${GARY_VERSION}-Setup.exe -Algorithm SHA256

# Linux / macOS - checks every file against SHA256SUMS.txt
sha256sum -c SHA256SUMS.txt`;

const FIRST_RUN = `gary run hello.gary             # compile & run in RAM (ms-fast)
gary build hello.gary -o hello  # standalone native binary
gary check hello.gary           # type-check & security-check`;

const CLI: [string, string][] = [
  ["gary run app.gary", "compile & execute in RAM via the Cranelift JIT — instant feedback"],
  ["gary run --release app.gary", "pure-C native pipeline: the self-hosted garyc emits C99 and a bundled gcc builds it (Windows: zero setup)"],
  ["gary run --jit app.gary", "force the Cranelift JIT — --jit --release is release-optimized"],
  ["gary build app.gary -o app", "fuse the project into one standalone native binary"],
  ["gary check app.gary", "type-check & capability security-check without running"],
  ["gary ir app.gary", "dump the generated Cranelift IR"],
  ["gary new my_game", "scaffold a new project"],
  ["gary test", "discover & run every test_ function"],
  ["gary bench app.gary", "warmup + timed benchmark stats"],
  ["gary fmt --check .", "check or fix .gary indentation"],
  ["gary fuzz --iters 500 .", "built-in sandboxed mutation fuzzer"],
  ["gary doctor", "check PATH, CPU, GPU, Python & cargo"],
  ["gary run --deny all app.gary", "sandbox an untrusted script and its imports"],
  ["gary version", "print version & target platform"],
];

export default function Home() {
  const hello = EXAMPLES[0];
  const helloHtml = highlightGary(hello.code);
  const helloLines = hello.code.split("\n").length;

  return (
    <main>
      {/* ---------- nav ---------- */}
      <Navbar />

      {/* ---------- hero ---------- */}
      <section className="relative overflow-hidden">
        <div className="hero-dots absolute inset-0" aria-hidden="true" />
        <div
          className="absolute -top-48 right-[-100px] h-[520px] w-[520px] rounded-full bg-gary-600/20 blur-[140px]"
          aria-hidden="true"
        />
        <div className="relative mx-auto grid max-w-6xl gap-14 px-6 pb-20 pt-16 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pt-24">
          <div className="min-w-0 animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-gary-500/30 bg-gary-500/10 px-3 py-1 text-xs font-medium text-gary-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gary-400" aria-hidden="true" />
              v{GARY_VERSION} · MIT licensed · natively compiled
            </span>
            <h1 className="mt-6 text-4xl font-bold leading-[1.06] tracking-tight sm:text-5xl lg:text-6xl">
              Low ceremony.
              <br />
              Native speed.
              <br />
              <span className="bg-gradient-to-r from-gary-300 via-gary-400 to-gary-600 bg-clip-text text-transparent">
                Zero GC pauses.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-mist">
              Gary is a natively compiled, general-purpose language for applications,
              tools, and games. Python-level ergonomics, memory safety without
              borrow-checker lifetimes, and machine code straight from Cranelift.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#try"
                className="rounded-lg bg-gary-500 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-gary-400"
              >
                Try Gary in your browser
              </a>
              <a
                href="#install"
                className="rounded-lg border border-line px-5 py-3 text-sm font-medium text-paper transition-colors hover:border-gary-500/50"
              >
                Get Gary
              </a>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-8 gap-y-2 text-sm text-mist">
              <div><span className="font-semibold text-paper">{TEST_COUNT}</span> end-to-end integration tests</div>
              <div><span className="font-semibold text-paper">Win · Linux</span> binaries</div>
              <div><span className="font-semibold text-paper">ms-fast</span> gary run, in RAM</div>
            </div>
          </div>

          <div className="min-w-0 animate-fade-up delay-2">
            <div className="relative">
              <div
                className="absolute -inset-6 rounded-3xl bg-gary-500/10 blur-2xl"
                aria-hidden="true"
              />
              <div className="relative overflow-hidden rounded-2xl border border-line bg-code shadow-2xl shadow-black/50">
                <div className="flex items-center gap-3 border-b border-line bg-white/[0.02] px-4 py-3">
                  <span className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
                  </span>
                  <span className="font-mono text-xs text-mist">hello.gary</span>
                  <span className="ml-auto rounded border border-gary-500/25 bg-gary-500/10 px-2 py-0.5 font-mono text-[11px] text-gary-300">
                    gary run hello.gary
                  </span>
                </div>
                <div className="flex overflow-x-auto thin-scroll">
                  <div
                    aria-hidden="true"
                    className="select-none border-r border-line/60 px-3 py-4 text-right font-mono text-[13px] leading-6 text-white/20"
                  >
                    {Array.from({ length: helloLines }, (_, i) => (
                      <div key={i}>{i + 1}</div>
                    ))}
                  </div>
                  <pre className="min-w-0 flex-1 px-4 py-4 font-mono text-[13px] leading-6 text-paper/90">
                    <code dangerouslySetInnerHTML={{ __html: helloHtml }} />
                  </pre>
                </div>
                <div className="border-t border-line bg-black/40 px-5 py-3.5">
                  <div className="font-mono text-[11px] uppercase tracking-widest text-white/30">
                    output
                  </div>
                  <div className="mt-1 font-mono text-[13px] leading-6 text-green">
                    Hello from Gary!
                    <br />
                    Hello, World!
                    <br />
                    Answer: 42
                    <span className="animate-blink" aria-hidden="true">▌</span>
                  </div>
                </div>
              </div>
            </div>
            <p className="mt-4 text-center font-mono text-xs text-mist">
              The complete program. No imports, no main, no setup.
            </p>
          </div>
        </div>
      </section>

      {/* ---------- features ---------- */}
      <section id="features" className="scroll-mt-16 border-t border-line">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <Eyebrow>why gary</Eyebrow>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Serious machinery, minus the ceremony.
          </h2>
          <p className="mt-3 max-w-2xl text-mist">
            Everything below is live in Gary {GARY_VERSION} — backed by {TEST_COUNT} end-to-end
            integration tests covering memory safety, arena escape promotion, value
            semantics, SIMD, multi-core tasks, GPU compute, windowing, capability
            sandboxing, C FFI, and standalone builds.
          </p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="rounded-2xl border border-line bg-panel/70 p-6 transition-colors hover:border-gary-500/40"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-gary-500/25 bg-gary-500/10 text-gary-400">
                  {f.icon}
                </div>
                <h3 className="mt-4 font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-mist">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- language tour ---------- */}
      <section id="tour" className="scroll-mt-16 border-t border-line bg-panel/30">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <Eyebrow>language tour</Eyebrow>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Six files, zero boilerplate.
          </h2>
          <p className="mt-3 max-w-2xl text-mist">
            Six hand-written Gary examples — and every one of them runs in the
            playground below.
          </p>
          <div className="mt-8">
            <TourTabs />
          </div>
        </div>
      </section>

      {/* ---------- safety comparison ---------- */}
      <section className="border-t border-line">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <Eyebrow>safety</Eyebrow>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Checked by default. Even in release builds.
          </h2>
          <p className="mt-3 max-w-2xl text-mist">
            Rust made memory safety non-negotiable; Gary keeps it non-negotiable and
            removes the ceremony. Where release-mode Rust stays silent, Gary refuses to
            compile — or panics cleanly.
          </p>
          <div className="thin-scroll mt-10 overflow-x-auto rounded-2xl border border-line">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-white/[0.03] text-left">
                  <th className="px-4 py-3 font-mono text-xs font-medium uppercase tracking-wider text-mist">
                    Guarantee
                  </th>
                  <th className="px-4 py-3 font-mono text-xs font-medium uppercase tracking-wider text-mist">
                    Rust (release mode)
                  </th>
                  <th className="px-4 py-3 font-mono text-xs font-medium uppercase tracking-wider text-gary-300">
                    Gary {GARY_VERSION}
                  </th>
                </tr>
              </thead>
              <tbody>
                {SAFETY_ROWS.map((r) => (
                  <tr key={r.g} className="border-t border-line align-top">
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-paper">{r.g}</div>
                      <div className="mt-0.5 font-mono text-xs text-mist">{r.d}</div>
                    </td>
                    <td className="px-4 py-3.5 text-mist">{r.rust}</td>
                    <td className="px-4 py-3.5 text-paper">{r.gary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-mist">
            Gary is single-threaded today — Rust still leads on lock-free concurrency
            and kernel-grade code. Adapted from the honest comparison in the Gary README.
          </p>
        </div>
      </section>

      {/* ---------- playground ---------- */}
      <section id="try" className="scroll-mt-16 border-t border-line bg-panel/30">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <Eyebrow>try it</Eyebrow>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Run Gary right here.
          </h2>
          <p className="mt-3 max-w-2xl text-mist">
            No install, no server — the interpreter below is a browser build of a Gary
            subset. Your code never leaves this page.
          </p>
          <div className="mt-8">
            <Playground />
          </div>
          <p className="mt-6 text-sm leading-relaxed text-mist">
            The sandbox faithfully covers script mode, <Code>print</Code>, variables,{" "}
            <Code>imut</Code> / <Code>remut</Code>, Gary&rsquo;s integer-division rules,
            f-strings, <Code>if</Code> / <Code>elif</Code> / <Code>else</Code>,{" "}
            <Code>while</Code> and <Code>for</Code> loops, lists with bounds checks,{" "}
            <Code>fx</Code> functions with defaults and named args, structs with
            methods, string methods, and <Code>arena:</Code> blocks. Error handling (
            <Code>fail</Code> / <Code>try</Code>), maps, enums, imports, and FFI still
            need the real compiler — the sandbox stops and tells you when it hits them.
          </p>
        </div>
      </section>

      {/* ---------- install ---------- */}
      <section id="install" className="scroll-mt-16 border-t border-line">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <Eyebrow>get gary</Eyebrow>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            One installer. Zero config.
          </h2>
          <div className="mt-10 grid gap-10 lg:grid-cols-2">
            <div className="min-w-0 space-y-8">
              <div className="flex gap-4">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gary-500/40 bg-gary-500/10 font-mono text-sm text-gary-300">
                  1
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold">Run the installer</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-mist">
                    The Windows installer sets up everything — <Code>gary</Code> on your
                    PATH, <Code>garyc</Code> (the self-hosted compiler written in Gary), and
                    the bundled MinGW C compiler so <Code>--release</Code> works with zero
                    external setup. No admin rights required. The setup binary is unsigned:
                    SmartScreen may ask for <em>More info → Run anyway</em>.
                  </p>
                  <ul className="mt-3 space-y-1.5 text-sm">
                    {INSTALLER_ASSETS.map((a) => (
                      <li key={a.file} className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2">
                        <a
                          href={releaseAssetUrl(a.file)}
                          className="shrink-0 font-mono text-xs text-gary-300 underline underline-offset-4 hover:text-gary-100"
                        >
                          {a.file}
                        </a>
                        <span className="text-xs leading-relaxed text-mist">{a.note}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-xs leading-relaxed text-mist">
                    Linux: grab the{" "}
                    <a
                      href={releaseAssetUrl("gary-linux-x86_64-bundle.tar.gz")}
                      className="text-gary-300 underline underline-offset-4 hover:text-gary-100"
                    >
                      bundle tarball
                    </a>{" "}
                    (includes the installer script) or run{" "}
                    <Code>./install/install.sh</Code> from a source checkout.
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gary-500/40 bg-gary-500/10 font-mono text-sm text-gary-300">
                  2
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold">Verify the checksum</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-mist">
                    Every release ships a <Code>SHA256SUMS.txt</Code>. Check your download
                    against it before running anything — it catches corrupted or
                    tampered copies:
                  </p>
                  <CodeBlock code={CHECKSUM_SH} lineNumbers={false} className="mt-3" />
                  <p className="mt-2 text-xs leading-relaxed text-mist">
                    Every hash in <Code>SHA256SUMS.txt</Code> must match. If one doesn&apos;t,
                    delete the file and re-download from{" "}
                    <a
                      href={RELEASE_URL}
                      className="text-gary-300 underline underline-offset-4 hover:text-gary-100"
                    >
                      GitHub Releases
                    </a>{" "}
                    — never from a mirror.
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gary-500/40 bg-gary-500/10 font-mono text-sm text-gary-300">
                  3
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold">Say hello</h3>
                  <p className="mt-1.5 text-sm text-mist">
                    Save <Code>print "Hello from Gary!";</Code> as{" "}
                    <Code>hello.gary</Code>, then:
                  </p>
                  <CodeBlock code={FIRST_RUN} lineNumbers={false} className="mt-3" />
                </div>
              </div>
              <div className="flex gap-4">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line font-mono text-sm text-mist">
                  +
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-mist">Advanced: raw binaries</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-mist">
                    For scripting, CI, or machines where you manage PATH yourself — direct
                    downloads for v{GARY_VERSION}:
                  </p>
                  <ul className="mt-3 space-y-1.5 text-sm">
                    {RELEASE_ASSETS.map((a) => (
                      <li key={a.file} className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2">
                        <a
                          href={releaseAssetUrl(a.file)}
                          className="shrink-0 font-mono text-xs text-gary-300 underline underline-offset-4 hover:text-gary-100"
                        >
                          {a.file}
                        </a>
                        <span className="text-xs leading-relaxed text-mist">{a.note}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-xs leading-relaxed text-mist">
                    Raw-binary users install manually:{" "}
                    <Code>./install/install.sh</Code> (Linux) or{" "}
                    <Code>.\\install\\install.ps1</Code> (Windows).
                  </p>
                </div>
              </div>
            </div>

            <div className="min-w-0">
              <div className="rounded-2xl border border-line bg-panel/70 p-6">
                <h3 className="font-semibold">The whole CLI</h3>
                <ul className="mt-4 space-y-3.5">
                  {CLI.map(([cmd, desc]) => (
                    <li key={cmd} className="flex flex-col gap-1 sm:flex-row sm:gap-3">
                      <code className="h-fit shrink-0 whitespace-nowrap rounded bg-white/[0.06] px-2 py-1 font-mono text-xs text-gary-300">
                        {cmd}
                      </code>
                      <span className="text-sm leading-relaxed text-mist">{desc}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-5 rounded-2xl border border-line bg-panel/70 p-6">
                <h3 className="font-semibold">Benchmarks included</h3>
                <p className="mt-2 text-sm leading-relaxed text-mist">
                  <Code>fib.gary</Code>, <Code>vec2_sim.gary</Code> and{" "}
                  <Code>arena_frame.gary</Code> ship with the repo. Measure on your own
                  machine — numbers only mean something on your hardware:
                </p>
                <code className="mt-3 inline-block rounded bg-white/[0.06] px-2 py-1 font-mono text-xs text-gary-300">
                  gary run benchmarks/fib.gary
                </code>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- learn call-out ---------- */}
      <section className="border-t border-line bg-panel/30">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <div className="flex flex-col items-start gap-6 rounded-2xl border border-gary-500/30 bg-gary-500/[0.06] p-8 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Eyebrow>learn gary</Eyebrow>
              <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
                New here? Take the interactive curriculum.
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-mist">
                Quizzes and hands-on coding exercises graded by the real compiler —
                from your first <Code>print</Code> to loops, maps, and match. No
                install needed to start; every lesson runs in the browser sandbox
                or the free desktop toolchain.
              </p>
            </div>
            <Link
              href="/learn"
              className="shrink-0 rounded-lg bg-gary-500 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-gary-400"
            >
              Start learning →
            </Link>
          </div>
        </div>
      </section>

      {/* ---------- footer ---------- */}
      <Footer />
    </main>
  );
}
