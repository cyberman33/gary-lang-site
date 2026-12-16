// Probe: run the not-yet-playable code lessons' solutions through the sandbox
// exactly as the guard does, so we know precisely what fails per lesson.
import { runGaryDemo } from "../lib/gary/demo.ts";
import { readFileSync } from "node:fs";

const ids = ["003", "037", "076", "077", "078", "088", "099"];
const doc = JSON.parse(
  readFileSync(new URL("../lib/learn/lessons.json", import.meta.url), "utf8"),
);
const lessons = doc.lessons ?? [];

for (const id of ids) {
  const lesson = lessons.find((l: any) => l.id === id);
  if (!lesson) { console.log(`${id}: NOT FOUND`); continue; }
  const lines = runGaryDemo(lesson.solution_code ?? "");
  const errs = lines.filter((l) => l.type === "err").map((l) => l.text);
  const stdout = lines.filter((l) => l.type === "out").map((l) => l.text).join("\n").trim();
  const want = (lesson.expected_stdout ?? "").trim();
  const status = errs.length
    ? `ERR: ${errs.join(" | ").slice(0, 110)}`
    : stdout === want ? "OK" : `MISMATCH got=${JSON.stringify(stdout.slice(0, 80))} want=${JSON.stringify(want.slice(0, 80))}`;
  console.log(`${id} (${lesson.title ?? ""}): ${status}`);
}
