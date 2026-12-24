"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { runGaryDemo } from "@/lib/gary/demo";
import { highlightGary } from "@/lib/gary/highlight";
import { PATH_RECIPE_IDS, getRecipe } from "@/lib/gary/recipes";

interface PathDef {
  id: "learn" | "game" | "tool";
  tab: string;
  emoji: string;
  title: string;
  desc: string;
  cta: string;
  href: string;
  external: boolean;
  accentText: string;
  accentBorder: string;
  accentBg: string;
  dot: string;
}

const PATHS: PathDef[] = [
  {
    id: "learn",
    tab: "I'm new to coding",
    emoji: "🌱",
    title: "Start from zero — one tiny step at a time.",
    desc: "No experience needed. Short lessons, friendly quizzes and a little code editor that checks your work instantly. You'll write your first real program in lesson 3.",
    cta: "Start lesson 3 — free",
    href: "/learn?lesson=003",
    external: false,
    accentText: "text-teal",
    accentBorder: "border-teal/40",
    accentBg: "bg-teal/10",
    dot: "bg-teal",
  },
  {
    id: "game",
    tab: "I want to make a game",
    emoji: "🎮",
    title: "Make characters, levels and little worlds.",
    desc: "Pictures, sound, game controllers and 2D/3D graphics are built into Gary — no add-ons to collect. Start by giving a hero some health, then remix it in the playground.",
    cta: "Remix the hero demo",
    href: "#try",
    external: true,
    accentText: "text-violet",
    accentBorder: "border-violet/40",
    accentBg: "bg-violet/10",
    dot: "bg-violet",
  },
  {
    id: "tool",
    tab: "I want to build something useful",
    emoji: "🧮",
    title: "Turn a small idea into a handy tool.",
    desc: "A tip splitter, a countdown, a homework helper — small programs you actually use are the best way to learn. Change the numbers and watch the answer update.",
    cta: "Open the playground",
    href: "#try",
    external: true,
    accentText: "text-amber",
    accentBorder: "border-amber/40",
    accentBg: "bg-amber/10",
    dot: "bg-amber",
  },
];

export function PathCards() {
  const [active, setActive] = useState<PathDef["id"]>("learn");
  const path = PATHS.find((p) => p.id === active) ?? PATHS[0];
  const recipe = getRecipe(PATH_RECIPE_IDS[path.id]);

  const output = useMemo(
    () =>
      runGaryDemo(recipe.code)
        .filter((l) => l.type === "out")
        .map((l) => l.text),
    [recipe.code],
  );
  const html = useMemo(() => highlightGary(recipe.code), [recipe.code]);

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-3">
        {PATHS.map((p) => {
          const selected = p.id === active;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setActive(p.id)}
              aria-pressed={selected}
              className={`card-lift rounded-2xl border p-4 text-left transition-all ${
                selected
                  ? `${p.accentBorder} ${p.accentBg} shadow-[0_12px_40px_-24px_rgba(0,0,0,0.9)]`
                  : "border-line bg-panel/50 hover:border-white/20"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className="text-xl" aria-hidden="true">
                  {p.emoji}
                </span>
                <span className={`h-2 w-2 rounded-full ${p.dot}`} aria-hidden="true" />
                <span className={`text-sm font-semibold ${selected ? "text-paper" : "text-mist"}`}>
                  {p.tab}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div
        key={path.id}
        className="mt-5 grid animate-fade-up gap-6 rounded-3xl border border-line bg-panel/60 p-6 sm:p-8 lg:grid-cols-[1fr_0.95fr] lg:items-center"
      >
        <div className="min-w-0">
          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${path.accentBorder} ${path.accentBg} ${path.accentText}`}
          >
            {path.tab}
          </span>
          <h3 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
            {path.title}
          </h3>
          <p className="mt-3 text-base leading-relaxed text-mist">{path.desc}</p>
          {path.external ? (
            <a
              href={path.href}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gary-500 px-5 py-3 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-gary-400"
            >
              {path.cta} <span aria-hidden="true">→</span>
            </a>
          ) : (
            <Link
              href={path.href}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gary-500 px-5 py-3 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-gary-400"
            >
              {path.cta} <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>

        <div className="min-w-0 overflow-hidden rounded-2xl border border-line bg-code shadow-xl shadow-black/40">
          <div className="flex items-center gap-2 border-b border-line bg-white/[0.03] px-4 py-2.5">
            <span className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2 w-2 rounded-full bg-[#ff5f57]" />
              <span className="h-2 w-2 rounded-full bg-[#febc2e]" />
              <span className="h-2 w-2 rounded-full bg-[#28c840]" />
            </span>
            <span className="font-mono text-[11px] text-mist">{recipe.id}.gary</span>
          </div>
          <pre className="thin-scroll overflow-x-auto px-4 py-3 font-mono text-[12.5px] leading-6 text-paper/90">
            <code dangerouslySetInnerHTML={{ __html: html }} />
          </pre>
          <div className="border-t border-line bg-black/40 px-4 py-3">
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-mist">
              result
            </div>
            <div className="mt-1.5 font-mono text-[12.5px] leading-6 text-green">
              {output.map((line, i) => (
                <div key={i} className="whitespace-pre-wrap break-words">
                  {line}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
