// Gary lexer — mirrors the real Gary tokenizer rules from the language spec:
//   # comments, f"..." f-strings with {expr}, `:`/`end:` block delimiters,
//   keyword aliases (fx/func, ret/return, stop/break, skip/continue, and/&&, or/||, not/!).

export type TokKind = "num" | "str" | "fstr" | "id" | "kw" | "op" | "punc";

export interface Tok {
  k: TokKind;
  v: any;
  isFloat?: boolean;
  parts?: (string | Tok[])[];
  line: number;
}

export const KEYWORDS = new Set([
  "print", "if", "elif", "else", "while", "for", "in",
  "fx", "func", "ret", "return", "break", "stop", "continue", "skip",
  "imut", "remut", "inout", "and", "or", "not", "true", "false",
  "struct", "value", "arena", "end", "self",
  "fail", "err", "panic", "try", "match", "import", "from", "pub", "deny", "with",
  "enum", "case", "catch", "spawn",
]);

export const TYPE_WORDS = new Set([
  "int", "i64", "i32", "u8", "float", "f64", "f32", "bool", "str", "list",
]);

export const OPS = ["..=", "..", "->", "==", "!=", "<=", ">=", "&&", "||", "??", "<<", ">>"];
// operators and punctuation get different token kinds so the parser can tell
// `x = 1` (op) from a block colon (punc)
const SINGLE_OPS = "+-*/%<>=!&|^";
const SINGLE_PUNCS = ":;,.()[]{}?";

export class GaryLexError extends Error {
  line: number;
  constructor(msg: string, line: number) {
    super(msg);
    this.line = line;
  }
}

function lexString(src: string, start: number, line: number): [string, number, number] {
  const quote = src[start];
  let i = start + 1;
  let buf = "";
  const ln = line;
  while (i < src.length) {
    const c = src[i];
    if (c === quote) return [buf, i + 1, ln];
    if (c === "\n") throw new GaryLexError("unterminated string", ln);
    if (c === "\\") {
      const e = src[i + 1];
      if (e === "\n") throw new GaryLexError("unterminated string", ln);
      const map: Record<string, string> = { n: "\n", t: "\t", r: "\r", '"': '"', "'": "'", "\\": "\\" };
      if (!(e in map)) throw new GaryLexError(`invalid escape '\\${e}' in string`, ln);
      buf += map[e];
      i += 2;
      continue;
    }
    buf += c;
    i++;
  }
  throw new GaryLexError("unterminated string", ln);
}

function lexFString(src: string, start: number, line: number): FStrResult {
  const quote = src[start];
  let i = start + 1;
  const ln = line;
  const parts: (string | Tok[])[] = [];
  let buf = "";
  while (i < src.length) {
    const c = src[i];
    if (c === quote) {
      if (buf) parts.push(buf);
      return { parts, next: i + 1, nextLine: ln };
    }
    if (c === "\n") throw new GaryLexError("unterminated f-string", ln);
    if (c === "\\") {
      const e = src[i + 1];
      const map: Record<string, string> = { n: "\n", t: "\t", r: "\r", '"': '"', "'": "'", "\\": "\\", "{": "{", "}": "}" };
      if (!(e in map)) throw new GaryLexError(`invalid escape '\\${e}' in f-string`, ln);
      buf += map[e];
      i += 2;
      continue;
    }
    if (c === "{") {
      if (buf) { parts.push(buf); buf = ""; }
      let k = i + 1;
      let expr = "";
      while (k < src.length && src[k] !== "}" && src[k] !== "\n") {
        if (src[k] === "{") throw new GaryLexError("nested '{' inside f-string expression is not supported", ln);
        expr += src[k];
        k++;
      }
      if (k >= src.length || src[k] !== "}") throw new GaryLexError("missing '}' in f-string", ln);
      if (!expr.trim()) throw new GaryLexError("empty '{...}' in f-string", ln);
      const inner = lex(expr, ln);
      if (inner.length === 0) throw new GaryLexError("empty '{...}' in f-string", ln);
      parts.push(inner);
      i = k + 1;
      continue;
    }
    buf += c;
    i++;
  }
  throw new GaryLexError("unterminated f-string", ln);
}

interface FStrResult {
  parts: (string | Tok[])[];
  next: number;
  nextLine: number;
}

export function lex(src: string, startLine = 1): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  let line = startLine;

  while (i < src.length) {
    const c = src[i];
    if (c === "\n") { line++; i++; continue; }
    if (c === " " || c === "\t" || c === "\r") { i++; continue; }
    if (c === "#") {
      while (i < src.length && src[i] !== "\n") i++;
      continue;
    }
    // f-strings
    if (c === "f" && (src[i + 1] === '"' || src[i + 1] === "'")) {
      const res = lexFString(src, i + 1, line);
      out.push({ k: "fstr", v: null, parts: res.parts, line });
      i = res.next;
      line = res.nextLine;
      continue;
    }
    // plain strings
    if (c === '"' || c === "'") {
      const [v, ni] = lexString(src, i, line);
      out.push({ k: "str", v, line });
      i = ni;
      continue;
    }
    // numbers
    if (/[0-9]/.test(c)) {
      let j = i;
      while (j < src.length && /[0-9]/.test(src[j])) j++;
      let isFloat = false;
      if (src[j] === "." && /[0-9]/.test(src[j + 1] ?? "")) {
        isFloat = true;
        j++;
        while (j < src.length && /[0-9]/.test(src[j])) j++;
      } else if (src[j] === "." && /[A-Za-z_]/.test(src[j + 1] ?? "")) {
        throw new GaryLexError("unexpected '.' after number", line);
      }
      out.push({ k: "num", v: parseFloat(src.slice(i, j)), isFloat, line });
      i = j;
      continue;
    }
    // identifiers / keywords
    if (/[A-Za-z_]/.test(c)) {
      let j = i;
      while (j < src.length && /[A-Za-z0-9_]/.test(src[j])) j++;
      const w = src.slice(i, j);
      out.push({ k: KEYWORDS.has(w) ? "kw" : "id", v: w, line });
      i = j;
      continue;
    }
    // operators (longest first) and punctuation
    const op = OPS.find((o) => src.startsWith(o, i));
    if (op) { out.push({ k: "op", v: op, line }); i += op.length; continue; }
    if (SINGLE_OPS.includes(c)) { out.push({ k: "op", v: c, line }); i++; continue; }
    if (SINGLE_PUNCS.includes(c)) { out.push({ k: "punc", v: c, line }); i++; continue; }
    throw new GaryLexError(`unexpected character '${c}'`, line);
  }
  return out;
}
