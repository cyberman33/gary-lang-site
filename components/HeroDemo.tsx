"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { runGaryDemo, type DemoLine } from "@/lib/gary/demo";
import { highlightGary } from "@/lib/gary/highlight";
import { HERO_RECIPE_IDS, getRecipe } from "@/lib/gary/recipes";

function RunIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M2 1.5 L10.5 6 L2 10.5 Z" fill="currentColor" />
    </svg>
  );
}

export function HeroDemo() {
  const [activeId, setActiveId] = useState<string>(HERO_RECIPE_IDS[0]);
  const [visibleCode, setVisibleCode] = useState("");
  const [out, setOut] = useState<DemoLine[]>([]);
  const [typing, setTyping] = useState(true);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const recipe = getRecipe(activeId);

  const stopTimer = () => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    stopTimer();
    const full = recipe.code;
    // The result appears immediately — the typing animation is just polish.
    setOut(runGaryDemo(full));
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduce) {
      setVisibleCode(full);
      setTyping(false);
      return;
    }

    setVisibleCode("");
    setTyping(true);
    const startedAt = Date.now();
    const durationMs = 750;
    timerRef.current = setInterval(() => {
      const progress = Math.min(1, (Date.now() - startedAt) / durationMs);
      const n = Math.ceil(full.length * progress);
      setVisibleCode(full.slice(0, n));
      if (progress >= 1) {
        stopTimer();
        setVisibleCode(full);
        setTyping(false);
      }
    }, 30);
    return stopTimer;
  }, [recipe.code]);

  const runNow = () => {
    stopTimer();
    setVisibleCode(recipe.code);
    setOut(runGaryDemo(recipe.code));
    setTyping(false);
  };

  const lines = useMemo(() => Math.max(1, visibleCode.split("\n").length), [visibleCode]);
  const html = useMemo(() => highlightGary(visibleCode || " ") + "\n", [visibleCode]);

  return (
    <div className="relative">
      <div
        className="absolute -inset-6 rounded-[2rem] bg-gradient-to-br from-gary-500/25 via-violet/20 to-teal/20 blur-2xl"
        aria-hidden="true"
      />
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-code/95 shadow-2xl shadow-black/60 backdrop-blur">
        {/* window bar */}
        <div className="flex items-center gap-3 border-b border-line bg-white/[0.03] px-4 py-3">
          <span className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          </span>
          <span className="font-mono text-xs text-mist">{recipe.id}.gary</span>
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-green/30 bg-green/10 px-2.5 py-0.5 text-[11px] font-medium text-green">
            <span className="h-1.5 w-1.5 rounded-full bg-green" aria-hidden="true" />
            runs right here
          </span>
        </div>

        {/* recipe chips */}
        <div className="flex flex-wrap gap-2 border-b border-line px-4 py-3">
          {HERO_RECIPE_IDS.map((id) => {
            const r = getRecipe(id);
            const active = id === activeId;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveId(id)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
                  active
                    ? "border-gary-400/60 bg-gary-500/20 text-gary-100 shadow-[0_0_20px_-8px_rgba(87,169,255,0.8)]"
                    : "border-line text-mist hover:border-white/25 hover:text-paper"
                }`}
              >
                {r.chip}
              </button>
            );
          })}
        </div>

        {/* code */}
        <div className="flex min-h-[176px] overflow-x-auto thin-scroll">
          <div
            aria-hidden="true"
            className="select-none border-r border-line/60 px-3 py-4 text-right font-mono text-[13px] leading-6 text-white/25"
          >
            {Array.from({ length: lines }, (_, i) => (
              <div key={i}>{i + 1}</div>
            ))}
          </div>
          <pre className="min-w-0 flex-1 px-4 py-4 font-mono text-[13px] leading-6 text-paper/90">
            <code dangerouslySetInnerHTML={{ __html: html }} />
            {typing && <span className="animate-blink text-gary-300">▌</span>}
          </pre>
        </div>

        {/* output */}
        <div className="border-t border-line bg-black/45 px-5 py-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-mist">
              result
            </span>
            <button
              type="button"
              onClick={runNow}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gary-500/40 bg-gary-500/15 px-3 py-1.5 text-xs font-semibold text-gary-200 transition-colors hover:bg-gary-500/25"
            >
              <RunIcon />
              Run
            </button>
          </div>
          <div aria-live="polite" className="mt-2 min-h-[72px] font-mono text-[13px] leading-6">
            {out.map((l, i) => (
              <div
                key={i}
                className={`whitespace-pre-wrap break-words ${
                  l.type === "err" ? "text-[#ff8a8a]" : "text-green"
                }`}
              >
                {l.text}
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className="mt-4 text-center text-sm text-mist">
        {recipe.blurb}
      </p>
    </div>
  );
}
