"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { runGaryDemo, type DemoLine } from "@/lib/gary/demo";
import { highlightGary } from "@/lib/gary/highlight";
import { EXAMPLES, STRUCT_EXAMPLE } from "@/lib/gary/examples";

const CHIPS = [
  ...EXAMPLES.map((e) => ({ label: e.title, code: e.code })),
  { label: STRUCT_EXAMPLE.title, code: STRUCT_EXAMPLE.code },
];

const LINE_H = 24; // leading-6

function RunIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M2 1.5 L10.5 6 L2 10.5 Z" fill="currentColor" />
    </svg>
  );
}

export function Playground() {
  const [code, setCode] = useState(CHIPS[0].code);
  const [activeChip, setActiveChip] = useState(0);
  const [out, setOut] = useState<DemoLine[]>([]);
  const taRef = useRef<HTMLTextAreaElement>(null);

  const run = (src: string) => setOut(runGaryDemo(src));

  // run the hello world once on mount so the console is never empty
  useEffect(() => {
    setOut(runGaryDemo(CHIPS[0].code));
  }, []);

  const lineCount = useMemo(() => code.split("\n").length, [code]);
  const editorHeight = Math.max(10, lineCount) * LINE_H + 32;
  const html = useMemo(() => highlightGary(code) + "\n", [code]);

  const loadChip = (i: number) => {
    setActiveChip(i);
    setCode(CHIPS[i].code);
    run(CHIPS[i].code);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {CHIPS.map((c, i) => (
            <button
              key={c.label}
              onClick={() => loadChip(i)}
              className={`rounded-full border px-3 py-1.5 font-mono text-xs transition-colors ${
                i === activeChip
                  ? "border-gary-500/40 bg-gary-500/15 text-gary-300"
                  : "border-line text-mist hover:border-white/20 hover:text-paper"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadChip(activeChip)}
            className="rounded-lg border border-line px-3 py-2 text-sm text-mist transition-colors hover:border-white/20 hover:text-paper"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={() => run(code)}
            className="inline-flex items-center gap-2 rounded-lg bg-gary-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-gary-400"
          >
            <RunIcon />
            Run
          </button>
        </div>
      </div>

      {/* editor */}
      <div className="mt-4 overflow-hidden rounded-xl border border-line bg-code">
        <div className="flex items-center gap-3 border-b border-line bg-white/[0.02] px-4 py-2.5">
          <span className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          </span>
          <span className="font-mono text-xs text-mist">playground.gary</span>
          <span className="ml-auto hidden font-mono text-[11px] text-white/25 sm:block">
            Ctrl+Enter to run
          </span>
        </div>
        <div className="flex" style={{ height: editorHeight }}>
          <div
            aria-hidden="true"
            className="select-none border-r border-line/60 px-3 py-4 text-right font-mono text-sm leading-6 text-white/20"
          >
            {Array.from({ length: lineCount }, (_, i) => (
              <div key={i}>{i + 1}</div>
            ))}
          </div>
          <div className="relative flex-1">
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
              className="absolute inset-0 h-full w-full resize-none whitespace-pre-wrap break-words bg-transparent px-4 py-4 font-mono text-sm leading-6 text-transparent caret-gary-400 outline-none"
            />
          </div>
        </div>
      </div>

      {/* output */}
      <div className="mt-4 overflow-hidden rounded-xl border border-line bg-black/50">
        <div className="flex items-center justify-between border-b border-line px-4 py-2 font-mono text-[11px] uppercase tracking-widest text-mist">
          <span>output · browser sandbox</span>
          <button
            type="button"
            onClick={() => setOut([])}
            className="text-mist transition-colors hover:text-paper"
          >
            Clear
          </button>
        </div>
        <div className="thin-scroll max-h-64 overflow-y-auto px-4 py-3 font-mono text-sm leading-6">
          {out.length === 0 ? (
            <span className="text-mist">Press Run — output shows up here.</span>
          ) : (
            out.map((l, i) => (
              <div
                key={i}
                className={`whitespace-pre-wrap break-words ${
                  l.type === "err" ? "text-[#ff7b72]" : "text-paper/90"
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
    </div>
  );
}
