// Test harness: run every example through the demo interpreter and check outputs.
import { runGaryDemo } from "../lib/gary/demo";
import { EXAMPLES, STRUCT_EXAMPLE } from "../lib/gary/examples";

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

console.log(failures === 0 ? "\nALL TESTS PASSED" : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
