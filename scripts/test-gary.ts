// Test harness: run every example through the demo interpreter and check outputs.
// Run via `npm test` (Node >= 22.6 strips types; imports need .ts extensions).
import { readFileSync } from "node:fs";
import { runGaryDemo } from "../lib/gary/demo.ts";
import { collectFeatures } from "../lib/gary/strict.ts";
import { EXAMPLES, STRUCT_EXAMPLE } from "../lib/gary/examples.ts";
import { RECIPES } from "../lib/gary/recipes.ts";

const all = [...EXAMPLES, STRUCT_EXAMPLE];
let failures = 0;

for (const ex of all) {
  const lines = runGaryDemo(ex.code);
  const errs = lines.filter((l) => l.type === "err");
  console.log(`=== ${ex.file} ===`);
  for (const l of lines) console.log(`  ${l.type === "err" ? "[ERR] " : ""}${l.text}`);
  if (errs.length) failures++;
}

// Expected-output assertions
function expect(file: string, actual: string[], expected: string[]): void {
  const a = actual.join("\n");
  const b = expected.join("\n");
  if (a !== b) {
    failures++;
    console.log(`MISMATCH in ${file}:\n--- actual ---\n${a}\n--- expected ---\n${b}`);
  } else {
    console.log(`OK: ${file} output matches`);
  }
}

const outOf = (file: string) =>
  runGaryDemo(all.find((e) => e.file === file)!.code).filter((l) => l.type === "out").map((l) => l.text);

expect("01_hello.gary", outOf("01_hello.gary"), ["Hello from Gary!", "Hello, World!", "Answer: 42"]);
expect("02_variables.gary", outOf("02_variables.gary"), ["15", "2.5 7 255 true", "5.0", "3", "1", "3.5", "100", "102"]);
expect("03_control_flow.gary", outOf("03_control_flow.gary"), ["B", "odd: 1", "odd: 3", "odd: 5", "odd: 7", "i = 0", "i = 1", "i = 2", "incl = 1", "incl = 2", "incl = 3", "range = 0", "range = 1", "mid-range"]);
expect("04_functions.gary", outOf("04_functions.gary"), ["49", "Hello, Gary!", "Howdy, Gary!", "Yo, Ada!", "6765"]);
expect("05_lists.gary", outOf("05_lists.gary"), ["[5, 3, 8, 10, 1]", "5", "8", "[99, 3, 8, 10, 1]", "1", "total = 120", "3", "ann!", "bob!", "5"]);
expect("06_structs.gary", outOf("06_structs.gary"), ["Gary (100 HP)", "Gary (70 HP)", "copy has 70 HP"]);

// Error-path smoke tests
const errTests: [string, string, RegExp][] = [
  ["div by zero", 'print 7 / 0;', /divide by zero/],
  ["imut assign", 'imut x = 1;\nx = 2;', /imut/],
  ["oob index", 'nums = [1];\nprint nums[5];', /out of bounds/],
  ["unterminated", 'print "abc;', /unterminated/],
  ["missing semi", 'print 1', /expected ';'/],
  ["remut without imut", 'x = 1;\nremut x = 2;', /remut/],
  ["overflow u8", 'byte: u8 = 300;', /u8/],
  ["missing }", 'print f"{1 ;', /f-string/],
  ["unknown var", 'print nope;', /undefined variable/],
  ["bad cond", 'if 1: print "x"; end:', /bool/],
  ["deep recursion", 'fx f(int n) -> int:\n    ret f(n + 1);\nend:\nprint f(1);', /recursion limit/],
];
for (const [name, src, re] of errTests) {
  const lines = runGaryDemo(src);
  const errs = lines.filter((l) => l.type === "err").map((l) => l.text).join(" | ");
  if (!re.test(errs)) {
    failures++;
    console.log(`ERROR-TEST FAILED [${name}]: got "${errs}"`);
  } else {
    console.log(`OK error-path: ${name}`);
  }
}

// Features the demo should reject with a helpful message
for (const src of ['fail "boom";', 'import math;']) {
  const lines = runGaryDemo(src);
  console.log(`reject -> ${lines.map((l) => l.text).join(" ")}`);
}

// ---- friendly recipes (hero demo, path cards, playground presets) ----
const recipeOut = (id: string) =>
  runGaryDemo(RECIPES.find((r) => r.id === id)!.code)
    .filter((l) => l.type === "out")
    .map((l) => l.text);
console.log("\n=== recipes ===");
for (const r of RECIPES) {
  const lines = runGaryDemo(r.code);
  for (const l of lines) console.log(`  [${r.id}] ${l.type === "err" ? "[ERR] " : ""}${l.text}`);
  if (lines.some((l) => l.type === "err")) failures++;
}
expect("recipe hello", recipeOut("hello"), [
  "Hello, new friend!",
  "Welcome to coding, Gary!",
  "You just ran real code.",
]);
expect("recipe dice", recipeOut("dice"), [
  "First die: 1",
  "Second die: 4",
  "Total: 5",
]);
expect("recipe hero", recipeOut("hero"), [
  "Power up! Pixel now has 120 HP.",
  "Power up! Pixel now has 150 HP.",
]);
expect("recipe countdown", recipeOut("countdown"), [
  "5...",
  "4...",
  "3...",
  "2...",
  "1...",
  "Lift off!",
]);
expect("recipe pyramid", recipeOut("pyramid"), ["*", "**", "***", "****", "*****"]);
expect("recipe tip", recipeOut("tip"), [
  "Bill: $48.0",
  "Tip: $7.2",
  "Total: $55.2",
  "Each person pays: $13.8",
]);

// ---- curriculum checks (lib/learn/lessons.json, synced from gary-learn) ----
// Every lesson marked `playground: true` must PARSE its STARTER cleanly and
// run its SOLUTION to exactly the lesson's expected_stdout in the browser
// sandbox — that is the promise the /learn page makes to visitors.
// Starters may contain intentional RUNTIME errors: several Module 4 starters
// call a function the learner is about to write ("undefined function 'triple'"
// is the exercise's starting state, identical to the real compiler's behavior).
// Syntax errors in a starter are always a bug.
interface LearnLesson {
  id: string;
  type: string;
  playground?: boolean;
  starter_code?: string;
  solution_code?: string;
  expected_stdout?: string;
}
const doc = JSON.parse(
  readFileSync(new URL("../lib/learn/lessons.json", import.meta.url), "utf8"),
) as { lessons: LearnLesson[] };
const lessons = doc.lessons ?? [];
console.log(`\n=== curriculum: ${lessons.length} lessons ===`);
if (lessons.length === 0) {
  failures++;
  console.log("NO LESSONS FOUND — lib/learn/lessons.json is empty or missing");
}
for (const lesson of lessons) {
  if (!lesson.playground) continue;
  const label = `lesson ${lesson.id}`;

  const starterErrs = runGaryDemo(lesson.starter_code ?? "")
    .filter((l) => l.type === "err")
    // "write it above" starters intentionally reference a not-yet-declared fx
    // or enum (undefined function/variable) — that runtime error is the
    // exercise's starting state; anything else is a bug.
    .filter((l) => !/undefined (function|variable)/i.test(l.text));
  if (starterErrs.length) {
    failures++;
    console.log(
      `PLAYGROUND FAIL [${label}]: starter errors: ${starterErrs.map((l) => l.text).join(" | ")}`,
    );
  }

  const lines = runGaryDemo(lesson.solution_code ?? "");
  const errs = lines.filter((l) => l.type === "err");
  const stdout = lines
    .filter((l) => l.type === "out")
    .map((l) => l.text)
    .join("\n")
    .trim();
  if (errs.length) {
    failures++;
    console.log(
      `PLAYGROUND FAIL [${label}]: solution errors: ${errs.map((l) => l.text).join(" | ")}`,
    );
  } else if (stdout !== (lesson.expected_stdout ?? "").trim()) {
    failures++;
    console.log(
      `PLAYGROUND MISMATCH [${label}]:\n--- got ---\n${stdout}\n--- expected ---\n${lesson.expected_stdout}`,
    );
  } else {
    console.log(`OK playground: ${label}`);
  }
}

console.log(failures === 0 ? "\nALL TESTS PASSED" : `\n${failures} FAILURES`);
// ---- requires enforcement: solutions must use the declared constructs ----
// ("do it their way"): every playground lesson with a `requires` list must
// have those constructs present in its official solution, so the declared
// teaching focus is honest and the browser runner can enforce it on learners.
const reqLessons = (doc.lessons as (LearnLesson & { requires?: string[] })[]).filter(
  (l) => l.playground && Array.isArray(l.requires) && l.requires.length > 0
);
console.log(`=== requires checks: ${reqLessons.length} lessons ===`);
for (const lesson of reqLessons) {
  const src = lesson.solution_code ?? "";
  const feats = collectFeatures(src);
  const missing = (lesson.requires ?? []).filter((r) => !feats.has(r));
  if (missing.length) {
    failures++;
    console.log(`REQUIRES FAIL [lesson ${lesson.id}]: solution missing ${missing.join(", ")}`);
  } else {
    console.log(`OK requires: lesson ${lesson.id} (${lesson.requires?.join(", ")})`);
  }
}

process.exit(failures === 0 ? 0 : 1);
