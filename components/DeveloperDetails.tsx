import { CodeBlock } from "@/components/CodeBlock";
import { TourTabs } from "@/components/TourTabs";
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
    <code className="rounded bg-white/[0.07] px-1.5 py-0.5 font-mono text-[0.85em] text-gary-300">
      {children}
    </code>
  );
}

const TECH_FEATURES: { title: string; body: React.ReactNode }[] = [
  {
    title: "Safe without the ceremony",
    body: (
      <>
        Value semantics with Copy-on-Write and reference counting; <Code>imut</Code>{" "}
        purity is checked for you and <Code>inout</Code> makes mutation explicit — no
        lifetime annotations.
      </>
    ),
  },
  {
    title: "No stop-the-world pauses",
    body: (
      <>
        Scoped <Code>arena:</Code> blocks free batches of temporary values at once, and{" "}
        <Code>value struct</Code> types stay on the stack with zero heap allocations.
      </>
    ),
  },
  {
    title: "Compiles to native machine code",
    body: (
      <>
        The self-hosted <Code>garyc</Code> compiler emits C99; GCC or TinyCC turns it
        into native code. <Code>gary run</Code> is instant and <Code>gary build</Code>{" "}
        makes a standalone executable.
      </>
    ),
  },
  {
    title: "Checked arithmetic & bounds",
    body: (
      <>
        Integer overflow is always checked, out-of-range literals are compile errors,
        indexing is bounds-checked, and recursion has a depth guard.
      </>
    ),
  },
  {
    title: "Capability sandboxing",
    body: (
      <>
        Imported modules get no filesystem or FFI access by default. Grants are
        explicit (<Code>with [fs]</Code>), non-escalatable, and revocable with{" "}
        <Code>deny [fs];</Code>.
      </>
    ),
  },
  {
    title: "Errors that don’t vanish",
    body: (
      <>
        Fallible return types (<Code>{"-> int?"}</Code>), <Code>fail</Code>, inline
        fallbacks with <Code>or</Code>, propagation with <Code>?</Code>, and{" "}
        <Code>try/catch</Code>.
      </>
    ),
  },
  {
    title: "SIMD & multi-core tasks",
    body: (
      <>
        128-bit <Code>f32x4</Code> maps to hardware registers and{" "}
        <Code>spawn fn(...) -&gt; Task[T]</Code> runs on a work-stealing thread pool.
      </>
    ),
  },
  {
    title: "GPU, windowing & audio built in",
    body: (
      <>
        <Code>import window;</Code> opens a hardware-accelerated 2D window,{" "}
        <Code>import gpu;</Code> runs WGSL compute shaders, and the synth audio mixer
        ships in the same library.
      </>
    ),
  },
  {
    title: "Python, Rust & C interop",
    body: (
      <>
        Call CPython (<Code>import py;</Code>), Rust crates (<Code>import rust;</Code>)
        or a C FFI — all behind the same capability sandbox.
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

const CLI: [string, string][] = [
  ["gary run app.gary", "compile to C and run via a tiny C compiler — instant feedback"],
  ["gary run --release app.gary", "native release build via the self-hosted garyc + GCC"],
  ["gary build app.gary -o app", "fuse the project into one standalone native binary"],
  ["gary check app.gary", "type-check & capability security-check without running"],
  ["gary emit-c app.gary", "dump the generated C99 — see exactly what the compiler emits"],
  ["gary new my_game", "scaffold a new project"],
  ["gary test", "discover & run every test_ function"],
  ["gary bench app.gary", "warmup + timed benchmark stats"],
  ["gary fmt --check .", "check or fix .gary indentation"],
  ["gary fuzz --iters 500 .", "built-in sandboxed mutation fuzzer"],
  ["gary clean --all", "safely clear compiler caches and build artifacts"],
  ["gary doctor", "check PATH, CPU, GPU, Python & cargo"],
  ["gary run --deny all app.gary", "sandbox an untrusted script and its imports"],
  ["gary version", "print version & target platform"],
];

const CHECKSUM_SH = `# Windows (PowerShell) - print the hash, compare with SHA256SUMS.txt
Get-FileHash ${INSTALLER_ASSETS[0]?.file ?? `Gary-${GARY_VERSION}-Setup.exe`} -Algorithm SHA256

# Linux / macOS - checks every file against SHA256SUMS.txt
sha256sum -c SHA256SUMS.txt`;

const DETAILS_CLASS =
  "group rounded-2xl border border-line bg-panel/50 transition-colors open:border-gary-500/30";
const SUMMARY_CLASS =
  "flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-paper [&::-webkit-details-marker]:hidden";
const CHEVRON = (
  <span
    aria-hidden="true"
    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line text-mist transition-transform group-open:rotate-180"
  >
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9l6 6 6-6" />
    </svg>
  </span>
);

export function DeveloperDetails() {
  return (
    <div className="space-y-4">
      <details className={DETAILS_CLASS}>
        <summary className={SUMMARY_CLASS}>
          <span>
            Technical features — what’s under the hood
            <span className="mt-0.5 block text-xs font-normal text-mist">
              For the curious: safety, speed and the compiler
            </span>
          </span>
          {CHEVRON}
        </summary>
        <div className="border-t border-line px-5 py-6">
          <p className="max-w-3xl text-sm leading-relaxed text-mist">
            Everything below is live in Gary {GARY_VERSION} — backed by {TEST_COUNT}{" "}
            automated tests covering memory safety, value semantics, SIMD, tasks, GPU
            compute, windowing, capability sandboxing, C FFI, and standalone builds.
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TECH_FEATURES.map((f) => (
              <div key={f.title} className="rounded-xl border border-line bg-black/20 p-4">
                <h4 className="text-sm font-semibold text-paper">{f.title}</h4>
                <p className="mt-1.5 text-xs leading-relaxed text-mist">{f.body}</p>
              </div>
            ))}
          </div>

          <h4 className="mt-8 text-sm font-semibold text-paper">
            Safer than release-mode defaults
          </h4>
          <p className="mt-1 max-w-3xl text-xs leading-relaxed text-mist">
            Rust made memory safety non-negotiable; Gary keeps it non-negotiable and
            removes the ceremony. Where release-mode Rust stays silent, Gary refuses to
            compile — or panics cleanly.
          </p>
          <div className="thin-scroll mt-4 overflow-x-auto rounded-xl border border-line">
            <table className="w-full text-xs sm:text-sm">
              <thead>
                <tr className="bg-white/[0.03] text-left">
                  <th className="px-4 py-3 font-mono text-[11px] font-medium uppercase tracking-wider text-mist">
                    Guarantee
                  </th>
                  <th className="px-4 py-3 font-mono text-[11px] font-medium uppercase tracking-wider text-mist">
                    Rust (release mode)
                  </th>
                  <th className="px-4 py-3 font-mono text-[11px] font-medium uppercase tracking-wider text-gary-300">
                    Gary {GARY_VERSION}
                  </th>
                </tr>
              </thead>
              <tbody>
                {SAFETY_ROWS.map((r) => (
                  <tr key={r.g} className="border-t border-line align-top">
                    <td className="px-4 py-3">
                      <div className="font-medium text-paper">{r.g}</div>
                      <div className="mt-0.5 font-mono text-[11px] text-mist">{r.d}</div>
                    </td>
                    <td className="px-4 py-3 text-mist">{r.rust}</td>
                    <td className="px-4 py-3 text-paper">{r.gary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[11px] text-mist">
            Adapted from the comparison in the Gary README.
          </p>
        </div>
      </details>

      <details className={DETAILS_CLASS}>
        <summary className={SUMMARY_CLASS}>
          <span>
            Peek at the code — six tiny example files
            <span className="mt-0.5 block text-xs font-normal text-mist">
              Hello world, variables, loops, functions, lists and structs
            </span>
          </span>
          {CHEVRON}
        </summary>
        <div className="border-t border-line px-5 py-6">
          <p className="mb-5 text-sm text-mist">
            Six hand-written Gary examples — all of them run in the playground above.
          </p>
          <TourTabs />
        </div>
      </details>

      <details className={DETAILS_CLASS}>
        <summary className={SUMMARY_CLASS}>
          <span>
            Raw binaries, checksums, CLI &amp; benchmarks
            <span className="mt-0.5 block text-xs font-normal text-mist">
              For scripting, CI, Linux servers or people who like to verify hashes
            </span>
          </span>
          {CHEVRON}
        </summary>
        <div className="border-t border-line px-5 py-6">
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="min-w-0 space-y-6">
              <div>
                <h4 className="text-sm font-semibold text-paper">
                  Direct downloads for v{GARY_VERSION}
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-mist">
                  Raw binaries and the Linux bundle — install manually with{" "}
                  <Code>./install/install.sh</Code> (Linux) or{" "}
                  <Code>.\\install\\install.ps1</Code> (Windows).
                </p>
                <ul className="mt-3 space-y-2 text-sm">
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
              </div>

              <div>
                <h4 className="text-sm font-semibold text-paper">Verify the checksum</h4>
                <p className="mt-1 text-xs leading-relaxed text-mist">
                  Every release ships a <Code>SHA256SUMS.txt</Code>. Check your download
                  against it before running anything — it catches corrupted or tampered
                  copies:
                </p>
                <CodeBlock code={CHECKSUM_SH} lineNumbers={false} className="mt-3" />
                <p className="mt-2 text-xs leading-relaxed text-mist">
                  Every hash must match. If one doesn’t, delete the file and
                  re-download from{" "}
                  <a
                    href={RELEASE_URL}
                    className="text-gary-300 underline underline-offset-4 hover:text-gary-100"
                  >
                    GitHub Releases
                  </a>{" "}
                  — never from a mirror.
                </p>
              </div>

              <div>
                <h4 className="text-sm font-semibold text-paper">Benchmarks included</h4>
                <p className="mt-1 text-xs leading-relaxed text-mist">
                  <Code>fib.gary</Code>, <Code>vec2_sim.gary</Code> and{" "}
                  <Code>arena_frame.gary</Code> ship with the repo. Measure on your own
                  machine — numbers only mean something on your hardware:
                </p>
                <code className="mt-2 inline-block rounded bg-white/[0.06] px-2 py-1 font-mono text-xs text-gary-300">
                  gary run benchmarks/fib.gary
                </code>
              </div>
            </div>

            <div className="min-w-0">
              <div className="rounded-xl border border-line bg-panel/70 p-5">
                <h4 className="text-sm font-semibold text-paper">The whole CLI</h4>
                <ul className="mt-4 space-y-3">
                  {CLI.map(([cmd, desc]) => (
                    <li key={cmd} className="flex flex-col gap-1">
                      <code className="w-fit rounded bg-white/[0.06] px-2 py-0.5 font-mono text-[11px] text-gary-300">
                        {cmd}
                      </code>
                      <span className="text-xs leading-relaxed text-mist">{desc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </details>
    </div>
  );
}
