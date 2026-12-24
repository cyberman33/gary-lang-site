"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { runGaryDemo, type DemoLine } from "@/lib/gary/demo";
import { highlightGary } from "@/lib/gary/highlight";
import { PLAYGROUND_RECIPE_IDS, getRecipe } from "@/lib/gary/recipes";

const CHIPS = PLAYGROUND_RECIPE_IDS.map((id) => getRecipe(id));

const LINE_H = 24; // leading-6

function RunIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M2 1.5 L10.5 6 L2 10.5 Z" fill="currentColor" />
    </svg>
  );
}

export function Playground() {
  const [activeId, setActiveId] = useState(CHIPS[0].id);
  const [code, setCode] = useState(CHIPS[0].code);
  const [out, setOut] = useState<DemoLine[]>([]);
  const taRef = useRef<HTMLTextAreaElement>(null);

  const recipe = getRecipe(activeId);

  const run = (src: string) => setOut(runGaryDemo(src));

  // run the hello recipe once on mount so the console is never empty
  useEffect(() => {
    setOut(runGaryDemo(CHIPS[0].code));
  }, []);

  const lineCount = useMemo(() => code.split("\n").length, [code]);
  const editorHeight = Math.max(10, lineCount) * LINE_H + 32;
  const html = useMemo(() => highlightGary(code) + "\n", [code]);

  const loadChip = (id: string) => {
    setActiveId(id);
    const r = getRecipe(id);
    setCode(r.code);
    run(r.code);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {CHIPS.map((c) => {
            const active = c.id === activeId;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => loadChip(c.id)}
                className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition-all sm:text-[13px] ${
                  active
                    ? "border-gary-400/50 bg-gary-500/20 text-gary-100 shadow-[0_0_18px_-8px_rgba(87,169,255,0.9)]"
                    : "border-line text-mist hover:border-white/25 hover:text-paper"
                }`}
              >
                {c.chip}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadChip(activeId)}
            className="rounded-lg border border-line px-3 py-2 text-sm text-mist transition-colors hover:border-white/25 hover:text-paper"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={() => run(code)}
            className="inline-flex items-center gap-2 rounded-lg bg-gary-500 px-4 py-2 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-gary-400"
          >
            <RunIcon />
            Run
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_0.8fr]">
        {/* editor */}
        <div className="min-w-0 overflow-hidden rounded-2xl border border-line bg-code shadow-xl shadow-black/30">
          <div className="flex items-center gap-3 border-b border-line bg-white/[0.03] px-4 py-2.5">
            <span className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
            </span>
            <span className="font-mono text-xs text-mist">{recipe.id}.gary</span>
            <span className="ml-auto hidden font-mono text-[11px] text-mist sm:block">
              Ctrl+Enter to run
            </span>
          </div>
          <div className="flex" style={{ height: editorHeight }}>
            <div
              aria-hidden="true"
              className="select-none border-r border-line/60 px-3 py-4 text-right font-mono text-sm leading-6 text-white/30"
            >
              {Array.from({ length: lineCount }, (_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>
            <div className="relative min-w-0 flex-1">
              <pre
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden whitespace-pre-wrap break-words px-4 py-4 font-mono text-sm leading-6 text-paper/90"
              >
                <code dangerouslySetInnerHTML={{ __html: html }} />
              </pre>
              <textarea
                ref={taRef}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                    e.preventDefault();
                    run(code);
                  } else if (e.key === "Tab") {
                    e.preventDefault();
                    const el = e.currentTarget;
                    const start = el.selectionStart;
                    const end = el.selectionEnd;
                    const next = code.slice(0, start) + "    " + code.slice(end);
                    setCode(next);
                    requestAnimationFrame(() => {
                      el.selectionStart = el.selectionEnd = start + 4;
                    });
                  }
                }}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                aria-label="Gary code editor"
                className="absolute inset-0 h-full w-full resize-none whitespace-pre-wrap break-words bg-transparent px-4 py-4 font-mono text-sm leading-6 text-transparent caret-gary-400 outline-none"
              />
            </div>
          </div>
        </div>

        {/* output + explanation */}
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex-1 overflow-hidden rounded-2xl border border-line bg-black/45">
            <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-mist">
                result
              </span>
              <button
                type="button"
                onClick={() => setOut([])}
                className="text-xs text-mist transition-colors hover:text-paper"
              >
                Clear
              </button>
            </div>
            <div
              aria-live="polite"
              className="thin-scroll max-h-72 overflow-y-auto px-4 py-3 font-mono text-sm leading-6"
            >
              {out.length === 0 ? (
                <span className="text-mist">Press Run — the answer shows up here.</span>
              ) : (
                out.map((l, i) => (
                  <div
                    key={i}
                    className={`whitespace-pre-wrap break-words ${
                      l.type === "err" ? "text-[#ff8a8a]" : "text-paper/95"
                    }`}
                  >
                    {l.text}
                  </div>
                ))
              )}
              <span className="animate-blink text-green" aria-hidden="true">
                ▌
              </span>
            </div>
          </div>
          <div className="rounded-2xl border border-gary-500/25 bg-gary-500/[0.07] p-4">
            <h3 className="text-sm font-semibold text-paper">{recipe.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-mist">{recipe.blurb}</p>
            <p className="mt-3 text-xs leading-relaxed text-gary-200">
              ✏️ Try changing a number or a word, then press <strong>Run</strong> again.
              {recipe.resultNote ? ` ${recipe.resultNote}` : ""}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
