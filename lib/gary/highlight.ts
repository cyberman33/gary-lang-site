// Lightweight Gary syntax highlighter for display purposes (independent of the
// interpreter so it stays tolerant of half-typed code in the playground).

const KEYWORDS = new Set([
  "print", "if", "elif", "else", "while", "for", "in",
  "fx", "func", "ret", "return", "break", "stop", "continue", "skip",
  "imut", "remut", "and", "or", "not", "true", "false",
  "struct", "value", "arena", "end", "self",
  "fail", "err", "panic", "try", "match", "import", "from", "pub", "deny", "with",
]);

const TYPES = new Set(["int", "i64", "i32", "u8", "float", "f64", "f32", "bool", "str", "list"]);
const MULTI_OPS = ["->", "..=", "..", "==", "!=", "<=", ">=", "&&", "||", "??"];
const SINGLE_OPS = "+-*/%<>=!():;,.[]{}?";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function highlightGary(src: string): string {
  let out = "";
  let i = 0;
  const n = src.length;
  const push = (cls: string, txt: string): void => {
    out += cls ? `<span class="${cls}">${esc(txt)}</span>` : esc(txt);
  };

  while (i < n) {
    const c = src[i];

    // comments
    if (c === "#") {
      const j = src.indexOf("\n", i);
      const end = j === -1 ? n : j;
      push("tok-com", src.slice(i, end));
      i = end;
      continue;
    }

    // strings and f-strings
    if ((c === "f" && (src[i + 1] === '"' || src[i + 1] === "'")) || c === '"' || c === "'") {
      const isF = c === "f";
      if (isF) { push("tok-kw", "f"); i++; }
      const q = src[i];
      push("tok-str", q); // opening quote
      let j = i + 1;
      let buf = "";
      while (j < n && src[j] !== q && src[j] !== "\n") {
        if (src[j] === "\\" && j + 1 < n) { buf += src[j] + src[j + 1]; j += 2; continue; }
        if (src[j] === "{") {
          if (buf) { push("tok-str", buf); buf = ""; }
          let k = j + 1;
          let expr = "";
          let depth = 1;
          while (k < n && depth > 0) {
            const ch = src[k];
            if (ch === "{") depth++;
            else if (ch === "}") { depth--; if (depth === 0) break; }
            expr += ch;
            k++;
          }
          push("tok-op", "{");
          push("tok-fexpr", expr);
          push("tok-op", "}");
          j = k + 1;
          continue;
        }
        buf += src[j];
        j++;
      }
      if (buf) push("tok-str", buf);
      if (j < n && src[j] === q) { push("tok-str", q); j++; }
      i = j;
      continue;
    }

    // numbers
    if (/[0-9]/.test(c)) {
      const m = /^[0-9]+(\.[0-9]+)?/.exec(src.slice(i))!;
      push("tok-num", m[0]);
      i += m[0].length;
      continue;
    }

    // words
    if (/[A-Za-z_]/.test(c)) {
      const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i))!;
      const w = m[0];
      if (KEYWORDS.has(w)) push("tok-kw", w);
      else if (TYPES.has(w)) push("tok-type", w);
      else if (/^\s*\(/.test(src.slice(i + w.length))) push("tok-fn", w);
      else push("", w);
      i += w.length;
      continue;
    }

    // operators
    const op = MULTI_OPS.find((o) => src.startsWith(o, i));
    if (op) { push("tok-op", op); i += op.length; continue; }
    if (SINGLE_OPS.includes(c)) { push("tok-op", c); i++; continue; }

    push("", c);
    i++;
  }
  return out;
}
