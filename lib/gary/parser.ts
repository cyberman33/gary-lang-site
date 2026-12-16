// Gary parser — recursive descent, following the spec's precedence:
//   or → and → comparisons → + - → * / % → unary (-, not) → postfix (.field, .method(), [idx]) → primary
// Blocks open with ':' and close with 'end:'.

import { Tok, GaryLexError } from "./lexer.ts";

export class GaryParseError extends Error {
  line: number;
  constructor(msg: string, line: number) {
    super(msg);
    this.line = line;
  }
}

export interface GaryType {
  kind: "simple" | "list" | "array";
  name?: string;
  elem?: GaryType | null;
  size?: number;
}

export interface Param { name: string; type: GaryType | null; def: Ast | null; inout?: boolean }
export interface Field { name: string; type: GaryType; isImut: boolean; def: Ast | null }
export interface FuncDef {
  name: string;
  params: Param[];
  retType: GaryType | null;
  fallible: boolean;
  body: Stmt[];
  line: number;
}

export type Ast =
  | { e: "num"; v: number; isFloat: boolean; line: number }
  | { e: "str"; v: string; line: number }
  | { e: "bool"; v: boolean; line: number }
  | { e: "fstr"; parts: (string | Ast)[]; line: number }
  | { e: "var"; name: string; line: number }
  | { e: "list"; items: Ast[]; line: number }
  | { e: "maplit"; keys: Ast[]; vals: Ast[]; line: number }
  | { e: "bin"; op: string; l: Ast; r: Ast; line: number }
  | { e: "nullish"; l: Ast; r: Ast; line: number }
  | { e: "un"; op: "-" | "not"; x: Ast; line: number }
  | { e: "tryexpr"; x: Ast; line: number }
  | { e: "trypost"; x: Ast; line: number }
  | { e: "spawn"; name: string; args: Arg[]; line: number }
  | { e: "call"; name: string; args: Arg[]; line: number }
  | { e: "method"; obj: Ast; name: string; args: Arg[]; line: number }
  | { e: "field"; obj: Ast; name: string; line: number }
  | { e: "index"; obj: Ast; idx: Ast; line: number };

export interface Arg { name?: string; expr: Ast }

export interface MatchArm { en: string; variant: string; bindings: string[]; body: Stmt[] }
export interface EnumVariant { name: string; arity: number }

export interface Stmt {
  s: string;
  line: number;
  expr?: Ast;            // print / expr stmt / ret / assign / fail rhs
  name?: string;         // let / fx / struct / for / import / enum
  isImut?: boolean;
  isRemut?: boolean;
  annot?: GaryType;
  target?: Ast;          // assign
  branches?: { cond: Ast; body: Stmt[] }[];
  elseBody?: Stmt[] | null;
  cond?: Ast;            // while
  iter?: Ast;            // for
  rangeEnd?: Ast | null;
  inclusive?: boolean;
  body?: Stmt[];         // while / arena / fx / try / match-else
  params?: Param[];
  retType?: GaryType | null;
  fallible?: boolean;
  fields?: Field[];
  methods?: FuncDef[];
  isValue?: boolean;
  variants?: EnumVariant[];       // enum
  arms?: MatchArm[];              // match
  tryBody?: Stmt[];               // trycatch
  errVar?: string;                // trycatch
  catchBody?: Stmt[] | null;      // trycatch
  item?: string;                  // fromimport
}

const CMP_OPS = new Set(["==", "!=", "<", "<=", ">", ">="]);

// keywords that exist in real Gary but are outside the browser demo's subset
const UNSUPPORTED_KW = new Set(["pub", "deny", "with", "extern"]);
// keywords that may legitimately start an expression statement
const EXPR_START_KW = new Set(["true", "false", "not", "self"]);

export function parseProgram(toks: Tok[]): Stmt[] {
  return new Parser(toks).parseTopLevel();
}

export function parseExprOnly(toks: Tok[]): Ast {
  const p = new Parser(toks);
  const e = p.parseExpr();
  if (!p.atEnd()) p.err("unexpected extra tokens in expression");
  return e;
}

class Parser {
  toks: Tok[];
  pos = 0;

  constructor(toks: Tok[]) {
    this.toks = toks;
  }

  peek(o = 0): Tok | undefined { return this.toks[this.pos + o]; }
  next(): Tok { return this.toks[this.pos++]; }
  atEnd(): boolean { return this.pos >= this.toks.length; }
  curLine(): number { return this.peek()?.line ?? 0; }

  err(msg: string, tok?: Tok): never {
    throw new GaryParseError(msg, tok?.line ?? this.curLine());
  }

  isKw(v: string, o = 0): boolean { const t = this.peek(o); return !!t && t.k === "kw" && t.v === v; }
  isOp(v: string, o = 0): boolean { const t = this.peek(o); return !!t && t.k === "op" && t.v === v; }
  isPunc(v: string, o = 0): boolean { const t = this.peek(o); return !!t && t.k === "punc" && t.v === v; }
  isId(o = 0): boolean { const t = this.peek(o); return !!t && t.k === "id"; }

  eatKw(v: string): boolean { if (this.isKw(v)) { this.pos++; return true; } return false; }
  eatOp(v: string): boolean { if (this.isOp(v)) { this.pos++; return true; } return false; }
  eatPunc(v: string): boolean { if (this.isPunc(v)) { this.pos++; return true; } return false; }

  expectKw(v: string): void { if (!this.eatKw(v)) this.err(`expected '${v}'`); }
  expectOp(v: string): void { if (!this.eatOp(v)) this.err(`expected '${v}'`); }
  expectPunc(v: string): void { if (!this.eatPunc(v)) this.err(`expected '${v}'`); }

  expectId(what = "a name"): string {
    const t = this.peek();
    if (!t || t.k !== "id") this.err(`expected ${what}`);
    this.pos++;
    return t.v;
  }

  expectEndColon(): void {
    this.expectKw("end");
    this.expectPunc(":");
  }

  // ---------- program / blocks ----------

  parseTopLevel(): Stmt[] {
    const stmts: Stmt[] = [];
    while (!this.atEnd()) {
      if (this.isKw("end")) this.err("unexpected 'end:' — no block is open");
      stmts.push(this.parseStmt());
    }
    return stmts;
  }

  parseBlock(stop: Set<string>): Stmt[] {
    const stmts: Stmt[] = [];
    for (;;) {
      const t = this.peek();
      if (!t) this.err("missing 'end:' — block was never closed");
      if (t.k === "kw" && stop.has(t.v)) return stmts;
      if (t.k === "kw" && t.v === "end") this.err("unexpected 'end:'");
      stmts.push(this.parseStmt());
    }
  }

  // ---------- statements ----------

  parseStmt(): Stmt {
    const t = this.peek()!;
    const line = t.line;

    if (t.k === "kw") {
      switch (t.v) {
        case "print": {
          this.pos++;
          if (this.isPunc(";")) this.err('print needs a value — try: print "hello";');
          const expr = this.parseExpr();
          this.expectPunc(";");
          return { s: "print", expr, line };
        }
        case "if": return this.parseIf();
        case "while": {
          this.pos++;
          const cond = this.parseExpr();
          this.expectPunc(":");
          const body = this.parseBlock(new Set(["end"]));
          this.expectEndColon();
          return { s: "while", cond, body, line };
        }
        case "for": return this.parseFor();
        case "fx": case "func": return this.parseFx();
        case "struct": return this.parseStruct();
        case "value": {
          if (this.isKw("struct", 1)) { this.pos++; return this.parseStruct(); }
          this.err("unexpected keyword 'value'");
          break;
        }
        case "arena": {
          this.pos++;
          this.expectPunc(":");
          const body = this.parseBlock(new Set(["end"]));
          this.expectEndColon();
          return { s: "arena", body, line };
        }
        case "enum": return this.parseEnum();
        case "match": return this.parseMatch();
        case "import": {
          this.pos++;
          const name = this.expectId("a module name");
          this.expectPunc(";");
          return { s: "import", name, line };
        }
        case "from": {
          this.pos++;
          const name = this.expectId("a module name");
          this.expectKw("import");
          const item = this.expectId("a symbol to import");
          this.expectPunc(";");
          return { s: "fromimport", name, item, line };
        }
        case "fail": case "err": {
          this.pos++;
          if (this.isPunc(";")) this.err("fail needs a message — try: fail \"reason\";");
          const expr = this.parseExpr();
          this.expectPunc(";");
          return { s: "fail", expr, line };
        }
        case "panic": {
          this.pos++;
          if (this.isPunc(";")) this.err("panic needs a message — try: panic \"reason\";");
          const expr = this.parseExpr();
          this.expectPunc(";");
          return { s: "panic", expr, line };
        }
        case "try": {
          // `try:` opens a try/catch block; bare `try expr` falls through to
          // the expression path (handled in parsePrimary).
          if (this.isPunc(":", 1)) {
            this.pos++;
            this.expectPunc(":");
            const tryBody = this.parseBlock(new Set(["catch", "end"]));
            let errVar = "e";
            let catchBody: Stmt[] = [];
            if (this.isKw("catch")) {
              this.pos++;
              if (!this.isPunc(":")) errVar = this.expectId("an error variable");
              this.expectPunc(":");
              catchBody = this.parseBlock(new Set(["end"]));
            } else {
              this.err("try: needs a matching 'catch e:' arm in this demo");
            }
            this.expectEndColon();
            return { s: "trycatch", errVar, tryBody, catchBody, line };
          }
          break;
        }
        case "imut": case "remut": {
          this.pos++;
          return this.parseLet(line, t.v === "imut", t.v === "remut");
        }
        case "break": case "stop": {
          this.pos++;
          this.expectPunc(";");
          return { s: "break", line };
        }
        case "continue": case "skip": {
          this.pos++;
          this.expectPunc(";");
          return { s: "continue", line };
        }
        case "ret": case "return": {
          this.pos++;
          let expr: Ast | undefined;
          if (!this.isPunc(";")) expr = this.parseExpr();
          this.expectPunc(";");
          return { s: "ret", expr, line };
        }
        case "end":
          this.err("unexpected 'end:' — no block is open");
          break;
        default: {
          if (UNSUPPORTED_KW.has(t.v)) {
            this.err(
              `'${t.v}' is real Gary syntax but is not part of this browser demo — it needs the actual compiler`
            );
          }
          if (EXPR_START_KW.has(t.v)) break; // fall through to the expression path
          this.err(`unexpected keyword '${t.v}' here`);
          break;
        }
      }
    }

    // expression / assignment / annotated let
    const e = this.parseExpr();
    if (this.isOp("=")) {
      this.pos++;
      const rhs = this.parseExpr();
      this.expectPunc(";");
      this.validateTarget(e);
      return { s: "assign", target: e, expr: rhs, line };
    }
    if (this.isPunc(":")) {
      if (e.e !== "var") this.err("unexpected ':' after expression");
      this.pos++;
      const annot = this.parseType();
      this.expectOp("=");
      const rhs = this.parseExpr();
      this.expectPunc(";");
      return { s: "let", name: e.name, annot, expr: rhs, line };
    }
    if (this.isPunc(";")) {
      this.pos++;
      return { s: "expr", expr: e, line };
    }
    this.err("expected ';' at end of statement");
  }

  validateTarget(e: Ast): void {
    if (e.e !== "var" && e.e !== "field" && e.e !== "index") {
      throw new GaryParseError("invalid assignment target", e.line);
    }
  }

  parseIf(): Stmt {
    const line = this.curLine();
    this.pos++; // 'if'
    const branches: { cond: Ast; body: Stmt[] }[] = [];
    const cond = this.parseExpr();
    this.expectPunc(":");
    const stop = new Set(["end", "elif", "else"]);
    branches.push({ cond, body: this.parseBlock(stop) });

    let elseBody: Stmt[] | null = null;
    for (;;) {
      if (this.isKw("elif")) {
        this.pos++;
        const c = this.parseExpr();
        this.expectPunc(":");
        branches.push({ cond: c, body: this.parseBlock(stop) });
        continue;
      }
      if (this.isKw("else") && this.isKw("if", 1)) {
        this.pos += 2; // 'else if' behaves like 'elif'
        const c = this.parseExpr();
        this.expectPunc(":");
        branches.push({ cond: c, body: this.parseBlock(stop) });
        continue;
      }
      if (this.isKw("else")) {
        this.pos++;
        this.expectPunc(":");
        elseBody = this.parseBlock(new Set(["end"]));
        break;
      }
      break;
    }
    this.expectEndColon();
    return { s: "if", branches, elseBody, line };
  }

  parseFor(): Stmt {
    const line = this.curLine();
    this.pos++; // 'for'
    const name = this.expectId("a loop variable");
    this.expectKw("in");
    const iter = this.parseExpr();
    let rangeEnd: Ast | null = null;
    let inclusive = false;
    if (this.isOp("..")) { this.pos++; rangeEnd = this.parseExpr(); }
    else if (this.isOp("..=")) { this.pos++; inclusive = true; rangeEnd = this.parseExpr(); }
    this.expectPunc(":");
    const body = this.parseBlock(new Set(["end"]));
    this.expectEndColon();
    return { s: "for", name, iter, rangeEnd, inclusive, body, line };
  }

  parseLet(line: number, isImut: boolean, isRemut: boolean): Stmt {
    const name = this.expectId("a variable name");
    let annot: GaryType | undefined;
    if (this.eatPunc(":")) annot = this.parseType();
    this.expectOp("=");
    const expr = this.parseExpr();
    this.expectPunc(";");
    return { s: "let", name, isImut, isRemut, annot, expr, line };
  }

  parseFx(): Stmt {
    const line = this.curLine();
    this.pos++; // 'fx' | 'func'
    const name = this.expectId("a function name");
    this.expectPunc("(");
    const params: Param[] = [];
    if (!this.isPunc(")")) {
      for (;;) {
        params.push(this.parseParam());
        if (this.eatPunc(",")) continue;
        break;
      }
    }
    this.expectPunc(")");
    let retType: GaryType | null = null;
    let fallible = false;
    if (this.eatOp("->")) {
      retType = this.parseType();
      if (this.isPunc("?")) { fallible = true; this.pos++; }
    }
    this.expectPunc(":");
    const body = this.parseBlock(new Set(["end"]));
    this.expectEndColon();
    return { s: "fx", name, params, retType, fallible, body, line };
  }

  parseParam(): Param {
    const t = this.peek()!;
    if (t.k === "kw" && t.v === "self") {
      this.pos++;
      return { name: "self", type: null, def: null };
    }
    let inout = false;
    let t2 = t;
    if (t.k === "kw" && t.v === "inout") {
      // `inout T name` — explicit in-place mutation; the demo shares the
      // caller's variable cell so assignments inside the callee are visible.
      this.pos++;
      inout = true;
      t2 = this.peek()!;
    }
    // typed params use C-style order: `int x` — any identifier followed by an identifier
    if (t2.k === "id" && this.isId(1)) {
      const type = this.parseType();
      const name = this.expectId("a parameter name");
      let def: Ast | null = null;
      if (this.eatOp("=")) def = this.parseExpr();
      return { name, type, def, inout };
    }
    const name = this.expectId("a parameter name");
    let def: Ast | null = null;
    if (this.eatOp("=")) def = this.parseExpr();
    return { name, type: null, def, inout };
  }

  parseStruct(): Stmt {
    const line = this.curLine();
    this.pos++; // 'struct'
    const name = this.expectId("a struct name");
    this.expectPunc(":");
    const fields: Field[] = [];
    const methods: FuncDef[] = [];
    for (;;) {
      const t = this.peek();
      if (!t) this.err(`missing 'end:' for struct '${name}'`);
      if (t.k === "kw" && (t.v === "fx" || t.v === "func")) {
        const fx = this.parseFx();
        methods.push({
          name: fx.name!, params: fx.params!, retType: fx.retType ?? null,
          fallible: !!fx.fallible, body: fx.body!, line: fx.line,
        });
        continue;
      }
      if (t.k === "kw" && t.v === "end") break;
      // field: [imut] type name [= default] ;
      let isImut = false;
      if (this.eatKw("imut")) isImut = true;
      const type = this.parseType();
      const fname = this.expectId("a field name");
      let def: Ast | null = null;
      if (this.eatOp("=")) def = this.parseExpr();
      this.expectPunc(";");
      fields.push({ name: fname, type, isImut, def });
    }
    this.expectEndColon();
    return { s: "struct", name, fields, methods, line };
  }

  parseMatch(): Stmt {
    const line = this.curLine();
    this.pos++; // match
    const scrutinee = this.parseExpr();
    this.expectPunc(":");
    const arms: MatchArm[] = [];
    let elseBody: Stmt[] | null = null;
    for (;;) {
      if (this.isKw("case")) {
        this.pos++;
        const en = this.expectId("an enum name");
        this.expectPunc(".");
        const variant = this.expectId("a variant name");
        const bindings: string[] = [];
        if (this.eatPunc("(")) {
          if (!this.isPunc(")")) {
            for (;;) {
              bindings.push(this.expectId("a binding name (or _)"));
              if (this.eatPunc(",")) continue;
              break;
            }
          }
          this.expectPunc(")");
        }
        this.expectPunc(":");
        const body = this.parseBlock(new Set(["case", "else", "end"]));
        arms.push({ en, variant, bindings, body });
        continue;
      }
      if (this.isKw("else")) {
        this.pos++;
        this.expectPunc(":");
        elseBody = this.parseBlock(new Set(["end"]));
        break;
      }
      break;
    }
    this.expectEndColon();
    return { s: "match", expr: scrutinee, arms, elseBody, line };
  }

  parseEnum(): Stmt {
    const line = this.curLine();
    this.pos++; // enum
    const name = this.expectId("an enum name");
    this.expectPunc(":");
    const variants: EnumVariant[] = [];
    for (;;) {
      const t = this.peek();
      if (!t) this.err(`missing 'end:' for enum '${name}'`);
      if (t.k === "kw" && t.v === "end") break;
      const vname = this.expectId("a variant name");
      let arity = 0;
      if (this.eatPunc("(")) {
        for (;;) {
          if (this.atEnd()) this.err("expected ')' after variant payload types");
          this.parseType();
          arity++;
          if (this.eatPunc(",")) continue;
          break;
        }
        this.expectPunc(")");
      }
      this.expectPunc(";");
      variants.push({ name: vname, arity });
    }
    this.expectEndColon();
    return { s: "enum", name, variants, line };
  }

  // ---------- types ----------

  parseType(): GaryType {
    const t = this.peek();
    if (!t) this.err("expected a type");
    if (t.k === "id") {
      this.pos++;
      if (t.v === "list" && this.isPunc("(", 0) === false && this.isPunc("[", 0)) {
        this.pos++;
        const elem = this.parseType();
        this.expectPunc("]");
        return { kind: "list", elem };
      }
      // generic named type: Task[int] etc. (used by spawn task handles)
      if (this.isPunc("[")) {
        this.pos++;
        const inner = this.parseType();
        this.expectPunc("]");
        return { kind: "simple", name: `${t.v}[${inner.name ?? inner.kind}]` };
      }
      return { kind: "simple", name: t.v };
    }
    if (t.k === "punc" && t.v === "[") {
      this.pos++;
      const elem = this.parseType();
      if (this.eatPunc(";")) {
        const sz = this.peek();
        if (!sz || sz.k !== "num" || sz.isFloat) this.err("expected an int size for fixed array");
        this.pos++;
        this.expectPunc("]");
        return { kind: "array", elem, size: sz.v };
      }
      this.expectPunc("]");
      return { kind: "list", elem };
    }
    this.err("expected a type");
  }

  // ---------- expressions ----------

  parseExpr(): Ast { return this.parseNullish(); }

  // `??` binds loosest (evaluate-or-fallback), so `a + b ?? c` parses as
  // `(a + b) ?? c` — and a bare fallible call needs parentheses around `??`
  // when feeding arithmetic, matching the real compiler.
  parseNullish(): Ast {
    let l = this.parseOr();
    while (this.isOp("??")) {
      const line = this.next().line;
      const r = this.parseOr();
      l = { e: "nullish", l, r, line };
    }
    return l;
  }

  parseOr(): Ast {
    let l = this.parseAnd();
    while (this.isKw("or") || this.isOp("||")) {
      const op = this.next().v;
      const r = this.parseAnd();
      l = { e: "bin", op, l, r, line: l.line };
    }
    return l;
  }

  parseAnd(): Ast {
    let l = this.parseCmp();
    while (this.isKw("and") || this.isOp("&&")) {
      const op = this.next().v;
      const r = this.parseCmp();
      l = { e: "bin", op, l, r, line: l.line };
    }
    return l;
  }

  parseCmp(): Ast {
    const l = this.parseBitOr();
    const t = this.peek();
    if (t && t.k === "op" && CMP_OPS.has(t.v)) {
      this.pos++;
      const r = this.parseBitOr();
      return { e: "bin", op: t.v, l, r, line: l.line };
    }
    return l;
  }

  parseBitOr(): Ast {
    let l = this.parseBitXor();
    while (this.isOp("|")) {
      const op = this.next().v;
      const r = this.parseBitXor();
      l = { e: "bin", op, l, r, line: l.line };
    }
    return l;
  }

  parseBitXor(): Ast {
    let l = this.parseBitAnd();
    while (this.isOp("^")) {
      const op = this.next().v;
      const r = this.parseBitAnd();
      l = { e: "bin", op, l, r, line: l.line };
    }
    return l;
  }

  parseBitAnd(): Ast {
    let l = this.parseShift();
    while (this.isOp("&")) {
      const op = this.next().v;
      const r = this.parseShift();
      l = { e: "bin", op, l, r, line: l.line };
    }
    return l;
  }

  parseShift(): Ast {
    let l = this.parseAdd();
    while (this.isOp("<<") || this.isOp(">>")) {
      const op = this.next().v;
      const r = this.parseAdd();
      l = { e: "bin", op, l, r, line: l.line };
    }
    return l;
  }

  parseAdd(): Ast {
    let l = this.parseMul();
    while (this.isOp("+") || this.isOp("-")) {
      const op = this.next().v;
      const r = this.parseMul();
      l = { e: "bin", op, l, r, line: l.line };
    }
    return l;
  }

  parseMul(): Ast {
    let l = this.parseUnary();
    while (this.isOp("*") || this.isOp("/") || this.isOp("%")) {
      const op = this.next().v;
      const r = this.parseUnary();
      l = { e: "bin", op, l, r, line: l.line };
    }
    return l;
  }

  parseUnary(): Ast {
    if (this.isOp("-")) { this.pos++; return { e: "un", op: "-", x: this.parseUnary(), line: this.curLine() }; }
    if (this.isKw("not") || this.isOp("!")) { this.pos++; return { e: "un", op: "not", x: this.parseUnary(), line: this.curLine() }; }
    return this.parsePostfix();
  }

  parsePostfix(): Ast {
    let e = this.parsePrimary();
    for (;;) {
      if (this.isPunc(".")) {
        this.pos++;
        const name = this.expectId("a field or method name");
        if (this.isPunc("(")) {
          const args = this.parseArgs();
          e = { e: "method", obj: e, name, args, line: e.line };
        } else {
          e = { e: "field", obj: e, name, line: e.line };
        }
        continue;
      }
      if (this.isPunc("[")) {
        this.pos++;
        const idx = this.parseExpr();
        this.expectPunc("]");
        e = { e: "index", obj: e, idx, line: e.line };
        continue;
      }
      // error propagation: `expr?`
      if (this.isPunc("?")) {
        this.pos++;
        e = { e: "trypost", x: e, line: e.line };
        continue;
      }
      break;
    }
    return e;
  }

  parseArgs(): Arg[] {
    this.expectPunc("(");
    const args: Arg[] = [];
    if (!this.isPunc(")")) {
      for (;;) {
        const t = this.peek();
        if (t && t.k === "id" && this.isOp("=", 1)) {
          const name = this.expectId("an argument name");
          this.pos++; // '='
          args.push({ name, expr: this.parseExpr() });
        } else {
          args.push({ expr: this.parseExpr() });
        }
        if (this.eatPunc(",")) continue;
        break;
      }
    }
    this.expectPunc(")");
    return args;
  }

  parsePrimary(): Ast {
    const t = this.peek();
    if (!t) this.err("unexpected end of input");
    const line = t.line;

    if (t.k === "num") { this.pos++; return { e: "num", v: t.v, isFloat: !!t.isFloat, line }; }
    if (t.k === "str") { this.pos++; return { e: "str", v: t.v, line }; }
    if (t.k === "fstr") {
      this.pos++;
      const parts: (string | Ast)[] = (t.parts ?? []).map((p) =>
        typeof p === "string" ? p : parseExprOnly(p)
      );
      return { e: "fstr", parts, line };
    }
    if (t.k === "kw" && (t.v === "true" || t.v === "false")) {
      this.pos++;
      return { e: "bool", v: t.v === "true", line };
    }
    if (t.k === "kw" && t.v === "self") {
      this.pos++;
      return { e: "var", name: "self", line };
    }
    if (t.k === "kw" && t.v === "try") {
      this.pos++;
      return { e: "tryexpr", x: this.parseExpr(), line };
    }
    if (t.k === "kw" && t.v === "spawn") {
      this.pos++;
      const name = this.expectId("a function name");
      // parseArgs consumes the '(' itself — do NOT expectPunc it here
      const args = this.parseArgs();
      return { e: "spawn", name, args, line };
    }
    if (t.k === "punc" && t.v === "{") {
      // map literal: { "key": value, ... } or {}
      this.pos++;
      const keys: Ast[] = [];
      const vals: Ast[] = [];
      if (!this.isPunc("}")) {
        for (;;) {
          keys.push(this.parseExpr());
          this.expectPunc(":");
          vals.push(this.parseExpr());
          if (this.eatPunc(",")) continue;
          break;
        }
      }
      this.expectPunc("}");
      return { e: "maplit", keys, vals, line };
    }
    if (t.k === "id") {
      this.pos++;
      if (this.isPunc("(")) {
        const args = this.parseArgs();
        return { e: "call", name: t.v, args, line };
      }
      return { e: "var", name: t.v, line };
    }
    if (t.k === "punc" && t.v === "(") {
      this.pos++;
      const e = this.parseExpr();
      this.expectPunc(")");
      return e;
    }
    if (t.k === "punc" && t.v === "[") {
      this.pos++;
      const items: Ast[] = [];
      if (!this.isPunc("]")) {
        for (;;) {
          items.push(this.parseExpr());
          if (this.eatPunc(",")) continue;
          break;
        }
      }
      this.expectPunc("]");
      return { e: "list", items, line };
    }
    this.err(`unexpected ${t.k} '${t.v}'`);
  }
}

export { GaryLexError };
