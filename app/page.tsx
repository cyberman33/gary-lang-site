import { GaryLogo } from "@/components/GaryLogo";
import { CodeBlock } from "@/components/CodeBlock";
import { TourTabs } from "@/components/TourTabs";
import { Playground } from "@/components/Playground";
import { highlightGary } from "@/lib/gary/highlight";
import { EXAMPLES } from "@/lib/gary/examples";
import { GITHUB_URL, GARY_VERSION } from "@/lib/site";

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
        opens a hardware-accelerated 2D window with input — on Vulkan, DX12, OpenGL
        and Metal across Windows, Linux and macOS.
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

const INSTALL_SH = `./install/install.sh     # Linux & macOS -> ~/.local/bin/gary
.\\install\\install.ps1    # Windows       -> %LOCALAPPDATA%\\Gary\\bin`;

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
      <header className="sticky top-0 z-40 border-b border-line bg-ink/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-6">
          <a href="#" className="flex items-center gap-2.5">
            <GaryLogo size={26} />
            <span className="text-lg font-bold tracking-tight">Gary</span>
            <span className="rounded-full border border-gary-500/30 bg-gary-500/10 px-2 py-0.5 font-mono text-[11px] text-gary-300">
              v{GARY_VERSION}
            </span>
          </a>
          <nav className="hidden items-center gap-7 text-sm text-mist md:flex">
            <a href="#features" className="transition-colors hover:text-paper">Features</a>
            <a href="#tour" className="transition-colors hover:text-paper">Tour</a>
            <a href="#try" className="transition-colors hover:text-paper">Playground</a>
            <a href="#install" className="transition-colors hover:text-paper">Install</a>
          </nav>
          <a
            href={GITHUB_URL}
            className="ml-auto inline-flex items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm text-mist transition-colors hover:border-gary-500/50 hover:text-paper"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0016 8c0-4.42-3.58-8-8-8z" />
            </svg>
            GitHub
          </a>
        </div>
      </header>

      {/* ---------- hero ---------- */}
      <section className="relative overflow-hidden">
        <div className="hero-dots absolute inset-0" aria-hidden="true" />
        <div
          className="absolute -top-48 right-[-100px] h-[520px] w-[520px] rounded-full bg-gary-600/20 blur-[140px]"
          aria-hidden="true"
        />
        <div className="relative mx-auto grid max-w-6xl gap-14 px-6 pb-20 pt-16 lg:grid-cols-[1.05fr,0.95fr] lg:items-center lg:pt-24">
          <div className="animate-fade-up">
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
              <div><span className="font-semibold text-paper">140</span> end-to-end integration tests</div>
              <div><span className="font-semibold text-paper">Win · Linux</span> binaries</div>
              <div><span className="font-semibold text-paper">ms-fast</span> gary run, in RAM</div>
            </div>
          </div>

          <div className="animate-fade-up delay-2">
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
                  <pre className="flex-1 px-4 py-4 font-mono text-[13px] leading-6 text-paper/90">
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
              01_hello.gary — the complete program. No imports, no main, no setup.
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
            Everything below is live in Gary {GARY_VERSION} — backed by 140 end-to-end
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
            These are the actual example files shipped with the Gary repository — and
            every one of them runs in the playground below.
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
          <div className="mt-10 overflow-hidden rounded-2xl border border-line">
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
            One binary. Zero config.
          </h2>
          <div className="mt-10 grid gap-10 lg:grid-cols-2">
            <div className="space-y-8">
              <div className="flex gap-4">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gary-500/40 bg-gary-500/10 font-mono text-sm text-gary-300">
                  1
                </div>
                <div>
                  <h3 className="font-semibold">Grab a release binary</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-mist">
                    Windows x64: <Code>Gary-*-Setup.exe</Code> with the MinGW C compiler
                    bundled — the native <Code>--release</Code> pipeline works with zero
                    external setup — or a portable zip. Linux x64: a static musl binary
                    (runs on any distro), a glibc build (Mint 21+/Debian 12+), or a bundle
                    tarball with the self-hosted <Code>garyc</Code>. Every release includes
                    SHA-256 checksums.{" "}
                    <a
                      href={`${GITHUB_URL}/releases`}
                      className="text-gary-300 underline underline-offset-4 hover:text-gary-100"
                    >
                      Download from GitHub Releases
                    </a>
                    .
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gary-500/40 bg-gary-500/10 font-mono text-sm text-gary-300">
                  2
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold">Install it to your PATH</h3>
                  <p className="mt-1.5 text-sm text-mist">No admin rights required. The installer also sets up <Code>garyc</Code>, the self-hosted compiler written in Gary.</p>
                  <CodeBlock code={INSTALL_SH} lineNumbers={false} className="mt-3" />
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
            </div>

            <div>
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

      {/* ---------- footer ---------- */}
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
              <a href="#features" className="transition-colors hover:text-paper">Features</a>
              <a href="#tour" className="transition-colors hover:text-paper">Tour</a>
              <a href="#try" className="transition-colors hover:text-paper">Playground</a>
              <a href="#install" className="transition-colors hover:text-paper">Install</a>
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
              MIT licensed, &copy; 2026 cyberman33. Provided &quot;as is&quot;, without
              warranty of any kind. Use at your own risk. This site collects no
              personal data (fonts load from Google Fonts).
            </span>
          </div>
        </div>
      </footer>
    </main>
  );
}
