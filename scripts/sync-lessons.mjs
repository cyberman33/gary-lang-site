// Sync the curriculum from the language repo into the site.
//
// Source of truth: gary-learn/lessons/*/lesson.json in gary-lang. The
// compiler side bundles them via `gary-learn --export lessons-export.json`;
// this script sanity-checks that bundle and writes lib/learn/lessons.json
// (committed, because Pages CI never sees the private sibling repo).
//
// Usage:
//   cd gary-learn && cargo run --release -- --export lessons-export.json
//   node scripts/sync-lessons.mjs [path-to-lessons-export.json]

import { readFileSync, writeFileSync } from "node:fs";

const src = process.argv[2] ?? "../gary-lang/gary-learn/lessons-export.json";
const outUrl = new URL("../lib/learn/lessons.json", import.meta.url);

const doc = JSON.parse(readFileSync(src, "utf8"));
if (!Array.isArray(doc.modules) || !Array.isArray(doc.lessons)) {
  throw new Error(`${src}: expected { modules, lessons }`);
}

const TYPES = new Set(["visual", "quiz", "code"]);
const ids = new Set();
for (const l of doc.lessons) {
  if (!TYPES.has(l.type)) throw new Error(`lesson ${l.id}: unknown type ${l.type}`);
  if (ids.has(l.id)) throw new Error(`duplicate lesson id ${l.id}`);
  ids.add(l.id);
  if (typeof l.id !== "string" || !/^\d{3}$/.test(l.id)) {
    throw new Error(`lesson id ${l.id} is not a 3-digit string`);
  }
  if (l.type === "code" && (!l.expected_stdout || !l.solution_code)) {
    throw new Error(`code lesson ${l.id} missing expected_stdout or solution_code`);
  }
  if (l.type === "quiz") {
    for (const [i, q] of (l.questions ?? []).entries()) {
      if (!Array.isArray(q.options) || q.options.length < 2) {
        throw new Error(`lesson ${l.id} question ${i}: needs >= 2 options`);
      }
      if (!(q.answer_index >= 0 && q.answer_index < q.options.length)) {
        throw new Error(`lesson ${l.id} question ${i}: answer_index out of range`);
      }
    }
  }
}

doc.lessons.sort((a, b) => a.id.localeCompare(b.id));
doc.modules.sort((a, b) => a.id - b.id);

writeFileSync(outUrl, JSON.stringify(doc, null, 2) + "\n");
console.log(
  `synced ${doc.lessons.length} lessons across ${doc.modules.length} modules -> lib/learn/lessons.json`,
);
