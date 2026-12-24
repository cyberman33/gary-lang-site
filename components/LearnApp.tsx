"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { runGaryDemo, type DemoLine } from "@/lib/gary/demo";
import { highlightGary } from "@/lib/gary/highlight";
import { collectFeatures } from "@/lib/gary/strict";
import { Markdown } from "@/lib/learn/markdown";
import type { Lesson, LessonsDoc } from "@/lib/learn/types";

const REQ_LABELS: Record<string, string> = {
  "op:&": "the & (AND) operator", "op:|": "the | (OR) operator",
  "op:^": "the ^ (XOR) operator", "op:<<": "a << shift", "op:>>": "a >> shift",
  "nullish": "the ?? fallback", "maplit": "a map literal",
  "method:get": ".get()", "method:has": ".has()", "method:remove": ".remove()",
  "method:keys": ".keys()", "method:values": ".values()", "method:slice": ".slice()",
  "enumdecl": "an enum declaration", "match": "a match block",
  "fail": "a fail statement", "trycatch": "a try:/catch block",
  "tryexpr": "a try-expression", "trypost": "? error propagation",
  "fxmain": "an fx main(): entry point", "import": "an import statement",
  "spawn": "spawn", "f32x4": "f32x4", "assert": "assert()",
  "inout": "an inout parameter", "while": "a while loop",
  "method:contains": ".contains()", "method:len": ".len()",
  "import:time": "import time", "import:math": "import math",
  "import:rand": "import rand", "import:fs": "import fs", "import:sys": "import sys",
};

function missingRequiresIn(requires: string[], code: string): string[] {
  const feats = collectFeatures(code);
  return requires.filter((r) => !feats.has(r));
}

const PROGRESS_KEY = "gary_site_learn_v1";
const LAST_LESSON_KEY = "gary_site_learn_last_lesson";

type Progress = Record<string, boolean>;

function loadProgress(): Progress {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? "{}") as Progress;
  } catch {
    return {};
  }
}

const TYPE_PILL: Record<Lesson["type"], string> = {
  visual: "border-gary-500/40 text-gary-300",
  quiz: "border-[#f7b955]/40 text-[#f7b955]",
  code: "border-green/40 text-green",
};

/* ---------------- in-browser code runner ---------------- */

const LINE_H = 24;

function Editor({
  code,
  setCode,
  onRun,
  minLines = 8,
}: {
  code: string;
  setCode: (s: string) => void;
  onRun: () => void;
  minLines?: number;
}) {
  const lineCount = Math.max(minLines, code.split("\n").length);
  const html = highlightGary(code) + "\n";
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-code">
      <div className="flex" style={{ minHeight: lineCount * LINE_H + 32 }}>
        <div
          aria-hidden="true"
          className="select-none border-r border-line/60 px-3 py-4 text-right font-mono text-[13px] leading-6 text-white/20"
        >
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          <pre
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden whitespace-pre-wrap break-words px-4 py-4 font-mono text-[13px] leading-6 text-paper/90"
          >
            <code dangerouslySetInnerHTML={{ __html: html }} />
          </pre>
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                e.preventDefault();
                onRun();
              } else if (e.key === "Tab") {
                e.preventDefault();
                const el = e.currentTarget;
                const start = el.selectionStart;
                const end = el.selectionEnd;
                setCode(code.slice(0, start) + "    " + code.slice(end));
                requestAnimationFrame(() => {
                  el.selectionStart = el.selectionEnd = start + 4;
                });
              }
            }}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            className="absolute inset-0 h-full w-full resize-none whitespace-pre-wrap break-words bg-transparent px-4 py-4 font-mono text-[13px] leading-6 text-transparent caret-gary-400 outline-none"
          />
        </div>
      </div>
    </div>
  );
}

function LessonRunner({
  lesson,
  onPass,
}: {
  lesson: Lesson;
  onPass: (id: string) => void;
}) {
  const [code, setCode] = useState(lesson.starter_code ?? "");
  const [out, setOut] = useState<DemoLine[] | null>(null);
  const [resetKey, setResetKey] = useState(0);

  const stdout = (out ?? [])
    .filter((l) => l.type === "out")
    .map((l) => l.text)
    .join("\n");
  const hasErr = (out ?? []).some((l) => l.type === "err");
  // "Do it their way": output must match exactly AND the declared required
  // constructs must actually appear in the learner's code, so hardcoding
  // the expected output without practicing the lesson fails.
  const missingRequires =
    out !== null && !hasErr
      ? missingRequiresIn(lesson.requires ?? [], code)
      : [];
  const matches =
    out !== null &&
    !hasErr &&
    stdout.trim() === (lesson.expected_stdout ?? "").trim() &&
    missingRequires.length === 0;

  useEffect(() => {
    if (matches) onPass(lesson.id);
  }, [matches, lesson.id, onPass]);

  const run = (src: string) => setOut(runGaryDemo(src));

  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => run(code)}
          className="rounded-lg bg-gary-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-gary-400"
        >
          Run
        </button>
        <button
          type="button"
          key={resetKey}
          onClick={() => {
            setCode(lesson.starter_code ?? "");
            setOut(null);
            setResetKey(resetKey + 1);
          }}
          className="rounded-lg border border-line px-3 py-2 text-sm text-mist transition-colors hover:border-white/20 hover:text-paper"
        >
          Reset
        </button>
        <span className="font-mono text-[11px] text-white/25">
          browser sandbox · Ctrl+Enter
        </span>
      </div>
      <div className="mt-3">
        <Editor code={code} setCode={setCode} onRun={() => run(code)} />
      </div>
      <div className="mt-3 overflow-hidden rounded-xl border border-line bg-black/50">
        <div className="border-b border-line px-4 py-2 font-mono text-[11px] uppercase tracking-widest text-mist">
          output
        </div>
        <div className="thin-scroll max-h-56 overflow-y-auto px-4 py-3 font-mono text-[13px] leading-6">
          {out === null ? (
            <span className="text-mist">Press Run to execute your code.</span>
          ) : out.length === 0 ? (
            <span className="text-mist">(no output)</span>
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
        </div>
      </div>
      {lesson.expected_stdout && (
        <div
          className={`mt-3 rounded-xl border px-4 py-3 text-sm ${
            matches
              ? "border-green/40 bg-green/10 text-green"
              : "border-line bg-panel/70 text-mist"
          }`}
        >
          {matches ? (
            "Output matches the expected result — lesson marked complete!"
          ) : missingRequires.length > 0 && !hasErr ? (
            <>
              Your output matches, but this lesson asks you to practice specific
              constructs — use{" "}
              {missingRequires.map((r) => REQ_LABELS[r] ?? r).join(", ")} in your code:
              <pre className="mt-1 whitespace-pre-wrap font-mono text-[13px] text-paper/90">
                {lesson.expected_stdout}
              </pre>
            </>
          ) : (
            <>
              Your output must match exactly:
              <pre className="mt-1 whitespace-pre-wrap font-mono text-[13px] text-paper/90">
                {lesson.expected_stdout}
              </pre>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------------- quiz ---------------- */

function Quiz({ lesson, onPass }: { lesson: Lesson; onPass: (id: string) => void }) {
  const questions = lesson.questions ?? [];
  const [picked, setPicked] = useState<Record<number, number>>({});

  const allCorrect = questions.every(
    (q, i) => picked[i] === q.answer_index,
  );

  useEffect(() => {
    if (allCorrect && questions.length > 0) onPass(lesson.id);
  }, [allCorrect, questions.length, lesson.id, onPass]);

  return (
    <div className="mt-6 space-y-6">
      {questions.map((q, qi) => {
        const choice = picked[qi];
        return (
          <div
            key={qi}
            className="rounded-2xl border border-line bg-panel/70 p-5"
          >
            <div className="whitespace-pre-wrap font-medium text-paper">
              <Markdown text={q.prompt} />
            </div>
            <div className="mt-3 grid gap-2">
              {q.options.map((opt, oi) => {
                const chosen = choice === oi;
                const revealed = choice !== undefined;
                const isAnswer = oi === q.answer_index;
                let cls =
                  "border-line text-mist hover:border-gary-500/40 hover:text-paper";
                if (revealed && isAnswer) {
                  cls = "border-green/50 bg-green/10 text-green";
                } else if (revealed && chosen && !isAnswer) {
                  cls = "border-[#ff7b72]/50 bg-[#ff7b72]/10 text-[#ff7b72]";
                } else if (revealed) {
                  cls = "border-line text-mist opacity-60";
                }
                return (
                  <button
                    key={oi}
                    type="button"
                    onClick={() => setPicked({ ...picked, [qi]: oi })}
                    className={`rounded-xl border px-4 py-2.5 text-left text-sm transition-colors ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {choice !== undefined && q.explanation && (
              <div className="mt-3 rounded-xl border border-line bg-black/30 px-4 py-3 text-sm leading-relaxed text-mist">
                <Markdown text={q.explanation} />
              </div>
            )}
            {choice !== undefined && choice !== q.answer_index && (
              <p className="mt-2 text-sm text-[#ff7b72]">
                Not quite — try another answer.
              </p>
            )}
          </div>
        );
      })}
      {allCorrect && (
        <div className="rounded-xl border border-green/40 bg-green/10 px-4 py-3 text-sm text-green">
          All questions correct — lesson marked complete!
        </div>
      )}
    </div>
  );
}

/* ---------------- main app ---------------- */

export function LearnApp({ doc }: { doc: LessonsDoc }) {
  const [progress, setProgress] = useState<Progress>({});
  const [activeId, setActiveId] = useState<string>(doc.lessons[0]?.id ?? "");
  const [lastLessonId, setLastLessonId] = useState<string>("");
  const [listOpen, setListOpen] = useState(false);

  useEffect(() => {
    setProgress(loadProgress());
    let wanted = "";
    try {
      const params = new URLSearchParams(window.location.search);
      wanted = params.get("lesson") ?? "";
      if (!wanted) {
        const hash = window.location.hash.replace(/^#/, "");
        if (/^\d{3}$/.test(hash)) wanted = hash;
      }
    } catch {
      wanted = "";
    }
    try {
      const last = localStorage.getItem(LAST_LESSON_KEY) ?? "";
      if (last && doc.lessons.some((l) => l.id === last)) {
        setLastLessonId(last);
      }
    } catch {
      // ignore storage errors
    }
    if (wanted && doc.lessons.some((l) => l.id === wanted)) {
      setActiveId(wanted);
      return;
    }
    try {
      const last = localStorage.getItem(LAST_LESSON_KEY) ?? "";
      if (last && doc.lessons.some((l) => l.id === last)) {
        setActiveId(last);
      }
    } catch {
      // ignore storage errors
    }
  }, [doc.lessons]);

  useEffect(() => {
    if (!activeId) return;
    try {
      localStorage.setItem(LAST_LESSON_KEY, activeId);
    } catch {
      // ignore
    }
  }, [activeId]);

  const markDone = useCallback((id: string) => {
    setProgress((prev) => {
      if (prev[id]) return prev;
      const next = { ...prev, [id]: true };
      try {
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
      } catch {
        // private browsing — progress just won't persist
      }
      return next;
    });
  }, []);

  const selectLesson = (id: string) => {
    if (id !== activeId) setLastLessonId(activeId);
    setActiveId(id);
    setListOpen(false);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("lesson", id);
      window.history.replaceState(null, "", url.toString());
    } catch {
      // ignore history errors
    }
  };

  const modules = useMemo(() => {
    return doc.modules.map((m) => ({
      ...m,
      lessons: doc.lessons.filter((l) => l.module === m.id),
    }));
  }, [doc]);

  const active = doc.lessons.find((l) => l.id === activeId) ?? doc.lessons[0];
  const activeIdx = doc.lessons.findIndex((l) => l.id === active?.id);
  const doneCount = doc.lessons.filter((l) => progress[l.id]).length;
  const pct = Math.round((doneCount / Math.max(1, doc.lessons.length)) * 100);

  if (!active) return null;

  const goPrev = () => {
    if (activeIdx > 0) selectLesson(doc.lessons[activeIdx - 1].id);
  };
  const goNext = () => {
    if (activeIdx < doc.lessons.length - 1) selectLesson(doc.lessons[activeIdx + 1].id);
  };

  const lastLesson = lastLessonId
    ? doc.lessons.find((l) => l.id === lastLessonId)
    : undefined;
  const firstCodeLesson = "003";

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      {/* header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-gary-300">
            learn gary
          </div>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Learn to code, one friendly step at a time
          </h1>
          <p className="mt-2 max-w-2xl text-base leading-relaxed text-mist">
            {doc.lessons.length} short lessons across {doc.modules.length} modules —
            visual explainers, quick quizzes, and real code you can run right here in
            your browser. No install needed, and your progress is saved on this device.
          </p>
        </div>
        <div className="min-w-48">
          <div className="flex items-center justify-between text-xs text-mist">
            <span>progress</span>
            <span className="font-mono">
              {doneCount}/{doc.lessons.length} · {pct}%
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-gary-500 to-violet transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* friendly quick-start / continue row */}
      <div className="mt-6 flex flex-wrap items-center gap-2.5">
        {lastLesson && lastLesson.id !== active.id && (
          <button
            type="button"
            onClick={() => selectLesson(lastLesson.id)}
            className="rounded-xl border border-violet/40 bg-violet/10 px-4 py-2 text-sm font-medium text-purple-100 transition-colors hover:bg-violet/20"
          >
            Continue where you left off: {lastLesson.title} →
          </button>
        )}
        {!lastLesson && active.id !== firstCodeLesson && (
          <button
            type="button"
            onClick={() => selectLesson(firstCodeLesson)}
            className="rounded-xl border border-teal/40 bg-teal/10 px-4 py-2 text-sm font-medium text-teal transition-colors hover:bg-teal/20"
          >
            👋 New to coding? Jump to your first program
          </button>
        )}
        <button
          type="button"
          onClick={() => setListOpen(!listOpen)}
          className="rounded-xl border border-line px-4 py-2 text-sm text-mist transition-colors hover:border-white/25 hover:text-paper lg:hidden"
        >
          {listOpen ? "Hide lesson list" : `All lessons (${doc.lessons.length})`}
        </button>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[280px_1fr]">
        {/* sidebar */}
        <aside className={`${listOpen ? "block" : "hidden"} lg:sticky lg:top-20 lg:block lg:self-start`}>
          <div className="space-y-4 rounded-2xl border border-line bg-panel/50 p-4">
            {modules.map((m) => {
              const mDone = m.lessons.filter((l) => progress[l.id]).length;
              return (
                <div key={m.id}>
                  <div className="flex items-center justify-between px-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-paper/80">
                      {m.id}. {m.title}
                    </span>
                    <span className="font-mono text-[11px] text-mist">
                      {mDone}/{m.lessons.length}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-col gap-0.5">
                    {m.lessons.map((l) => {
                      const isActive = l.id === active.id;
                      return (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => selectLesson(l.id)}
                          className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors ${
                            isActive
                              ? "bg-gary-500/20 font-medium text-gary-100"
                              : "text-mist hover:bg-white/[0.04] hover:text-paper"
                          }`}
                        >
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[9px] ${
                              progress[l.id]
                                ? "border-green bg-green/20 text-green"
                                : "border-line text-transparent"
                            }`}
                            aria-hidden="true"
                          >
                            ✓
                          </span>
                          <span className="truncate">{l.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* lesson pane */}
        <div className="min-w-0">
          <div className="rounded-2xl border border-line bg-panel/40 p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${TYPE_PILL[active.type]}`}
              >
                {active.type}
              </span>
              <span className="font-mono text-xs text-mist">
                module {active.module} · lesson {active.id}
              </span>
              {active.playground && (
                <span className="rounded-full border border-green/40 px-2.5 py-0.5 font-mono text-[11px] text-green">
                  try in browser
                </span>
              )}
              {progress[active.id] && (
                <span className="ml-auto font-mono text-xs text-green">✓ complete</span>
              )}
            </div>
            <h2 className="mt-3 text-2xl font-bold tracking-tight">{active.title}</h2>

            {active.body_md && (
              <div className="mt-2">
                <Markdown text={active.body_md} />
              </div>
            )}

            {active.type === "visual" && active.diagram_svg && (
              <div
                className="thin-scroll mt-4 overflow-x-auto rounded-xl border border-line bg-code p-4 [&_svg]:min-w-[560px]"
                dangerouslySetInnerHTML={{ __html: active.diagram_svg }}
              />
            )}

            {active.type === "visual" && (
              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => markDone(active.id)}
                  className={`rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${
                    progress[active.id]
                      ? "border-green/50 bg-green/10 text-green"
                      : "border-line text-mist hover:border-green/50 hover:text-green"
                  }`}
                >
                  {progress[active.id] ? "✓ Done — nice work!" : "Got it — mark this lesson done"}
                </button>
              </div>
            )}

            {active.type === "quiz" && <Quiz key={active.id} lesson={active} onPass={markDone} />}

            {active.type === "code" && (
              <>
                {active.playground && active.starter_code !== undefined ? (
                  <LessonRunner key={active.id} lesson={active} onPass={markDone} />
                ) : (
                  <div className="mt-5 rounded-xl border border-[#f7b955]/40 bg-[#f7b955]/[0.06] px-4 py-3 text-sm leading-relaxed text-mist">
                    This exercise needs the full desktop app.{" "}
                    <Link
                      href="/#install"
                      className="text-gary-300 underline underline-offset-4 hover:text-gary-100"
                    >
                      Download Gary
                    </Link>{" "}
                    to run it on your computer: save your code as{" "}
                    <code className="font-mono text-gary-300">lesson.gary</code> and run{" "}
                    <code className="font-mono text-gary-300">gary run lesson.gary</code>. You
                    can keep practising in the{" "}
                    <Link
                      href="/#try"
                      className="text-gary-300 underline underline-offset-4 hover:text-gary-100"
                    >
                      browser playground
                    </Link>{" "}
                    in the meantime.
                  </div>
                )}
                {active.starter_code !== undefined && (
                  <details className="group mt-5">
                    <summary className="cursor-pointer text-sm font-medium text-gary-300 transition-colors hover:text-gary-100">
                      Starter code
                    </summary>
                    <pre className="thin-scroll mt-3 overflow-x-auto rounded-xl border border-line bg-code px-4 py-3 font-mono text-[13px] leading-6 text-paper/90">
                      <code
                        dangerouslySetInnerHTML={{
                          __html: highlightGary(active.starter_code),
                        }}
                      />
                    </pre>
                  </details>
                )}
                {active.hints && active.hints.length > 0 && (
                  <details className="mt-4">
                    <summary className="cursor-pointer text-sm font-medium text-gary-300 transition-colors hover:text-gary-100">
                      Hints ({active.hints.length})
                    </summary>
                    <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-mist">
                      {active.hints.map((h, i) => (
                        <li key={i}>
                          <Markdown text={h} />
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
                {active.solution_code !== undefined && (
                  <details className="mt-4">
                    <summary className="cursor-pointer text-sm font-medium text-[#f7b955] transition-colors hover:text-[#ffd166]">
                      Show solution
                    </summary>
                    <p className="mt-2 text-xs text-mist">
                      Try first! The solution is what CI runs to grade this lesson.
                    </p>
                    <pre className="thin-scroll mt-3 overflow-x-auto rounded-xl border border-line bg-code px-4 py-3 font-mono text-[13px] leading-6 text-paper/90">
                      <code
                        dangerouslySetInnerHTML={{
                          __html: highlightGary(active.solution_code),
                        }}
                      />
                    </pre>
                  </details>
                )}
                {!active.playground && (
                  <button
                    type="button"
                    onClick={() => markDone(active.id)}
                    className="mt-5 rounded-lg border border-line px-4 py-2 text-sm text-mist transition-colors hover:border-green/50 hover:text-green"
                  >
                    {progress[active.id] ? "✓ Completed" : "I ran this locally — mark complete"}
                  </button>
                )}
              </>
            )}
          </div>

          {/* prev / next */}
          <div className="mt-5 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={goPrev}
              disabled={activeIdx === 0}
              className="rounded-lg border border-line px-4 py-2 text-sm text-mist transition-colors enabled:hover:border-gary-500/50 enabled:hover:text-paper disabled:opacity-40"
            >
              ← Previous
            </button>
            <span className="font-mono text-xs text-mist">
              {activeIdx + 1} / {doc.lessons.length}
            </span>
            <button
              type="button"
              onClick={goNext}
              disabled={activeIdx >= doc.lessons.length - 1}
              className="rounded-lg bg-gary-500 px-4 py-2 text-sm font-semibold text-white transition-colors enabled:hover:bg-gary-400 disabled:opacity-40"
            >
              Next lesson →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
