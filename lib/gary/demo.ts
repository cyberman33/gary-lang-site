// Entry point the playground uses: parse + run Gary source, capture output.

import { lex, GaryLexError } from "./lexer.ts";
import { parseProgram, GaryParseError } from "./parser.ts";
import { Interp, GaryError } from "./interp.ts";

export interface DemoLine {
  type: "out" | "err";
  text: string;
}

export function runGaryDemo(src: string): DemoLine[] {
  const lines: DemoLine[] = [];
  try {
    const toks = lex(src);
    const stmts = parseProgram(toks);
    const interp = new Interp();
    interp.run(stmts);
    for (const text of interp.out) lines.push({ type: "out", text });
  } catch (e) {
    if (e instanceof GaryLexError) {
      lines.push({ type: "err", text: `Gary syntax error (line ${e.line}): ${e.message}` });
    } else if (e instanceof GaryParseError) {
      lines.push({ type: "err", text: `Gary syntax error (line ${e.line}): ${e.message}` });
    } else if (e instanceof GaryError) {
      const at = e.line ? ` (line ${e.line})` : "";
      lines.push({ type: "err", text: `Gary ${e.kind} error${at}: ${e.message}` });
    } else {
      lines.push({ type: "err", text: `Gary demo error: ${(e as Error)?.message ?? "unknown internal error"}` });
    }
  }
  return lines;
}
