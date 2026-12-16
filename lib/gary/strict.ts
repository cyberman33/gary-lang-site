// Per-lesson construct enforcement ("do it their way"): lesson authors can
// declare `requires` — a list of construct keys the learner's code must
// actually use. The sandbox grades output exactly as before, but a pass is
// only accepted when these constructs are present in the learner's AST, so
// hardcoding the expected output without practicing the taught construct
// fails the lesson. The site test harness applies the same check to every
// lesson's official solution, keeping declarations honest.
import { Stmt, Ast, parseProgram } from "./parser.ts";
import { lex } from "./lexer.ts";

type Features = Set<string>;

function visitExpr(e: Ast, f: Features): void {
  if (!e) return;
  switch (e.e) {
    case "num": case "str": case "bool": case "var": return;
    case "fstr":
      e.parts.forEach((p) => { if (typeof p !== "string") visitExpr(p, f); });
      return;
    case "list": e.items.forEach((it) => visitExpr(it, f)); return;
    case "maplit":
      f.add("maplit");
      e.keys.forEach((k) => visitExpr(k, f));
      e.vals.forEach((v) => visitExpr(v, f));
      return;
    case "bin":
      f.add(`op:${e.op}`);
      if (e.op === "??") f.add("nullish");
      visitExpr(e.l, f);
      visitExpr(e.r, f);
      return;
    case "nullish":
      f.add("nullish");
      visitExpr(e.l, f);
      visitExpr(e.r, f);
      return;
    case "un": visitExpr(e.x, f); return;
    case "tryexpr": f.add("tryexpr"); visitExpr(e.x, f); return;
    case "trypost": f.add("tryexpr"); f.add("trypost"); visitExpr(e.x, f); return;
    case "spawn": f.add("spawn"); f.add("call:spawn"); e.args.forEach((a) => visitExpr(a.expr, f)); return;
    case "call":
      f.add(`call:${e.name}`);
      if (e.name === "f32x4") f.add("f32x4");
      if (e.name === "assert") f.add("assert");
      e.args.forEach((a) => visitExpr(a.expr, f));
      return;
    case "method":
      f.add(`method:${e.name}`);
      visitExpr(e.obj, f);
      e.args.forEach((a) => visitExpr(a.expr, f));
      return;
    case "field": visitExpr(e.obj, f); return;
    case "index": visitExpr(e.obj, f); visitExpr(e.idx, f); return;
  }
}

function visitStmt(st: Stmt, f: Features): void {
  if (!st) return;
  switch (st.s) {
    case "print": case "expr": f.add("print"); visitExpr(st.expr!, f); return;
    case "let": case "assign": {
      if (st.isImut) f.add("imut");
      if (st.isRemut) f.add("remut");
      if (st.target) visitExpr(st.target, f);
      visitExpr(st.expr!, f);
      return;
    }
    case "if": case "while": {
      if (st.cond) { f.add(st.s === "while" ? "while" : "if"); visitExpr(st.cond, f); }
      st.branches?.forEach((b) => { if (b.cond) visitExpr(b.cond, f); visitStmts(b.body, f); });
      st.elseBody?.forEach((s2) => visitStmt(s2, f));
      return;
    }
    case "for":
      f.add("for");
      if (st.rangeEnd !== undefined) f.add("rangeop");
      if (st.iter) visitExpr(st.iter, f);
      visitStmts(st.body ?? [], f);
      return;
    case "break": f.add("break"); return;
    case "continue": f.add("continue"); return;
    case "ret": f.add("ret"); if (st.expr) visitExpr(st.expr, f); return;
    case "fx":
      f.add("fxdecl");
      if (st.name === "main") f.add("fxmain");
      if (st.fallible) f.add("fallible_fn");
      st.params?.forEach((p) => {
        if (p.inout) f.add("inout");
        if (p.def) visitExpr(p.def, f);
      });
      visitStmts(st.body ?? [], f);
      return;
    case "struct":
      f.add("structdecl");
      st.fields?.forEach((fd) => { if (fd.def) visitExpr(fd.def, f); });
      st.methods?.forEach((m) => visitStmts(m.body, f));
      return;
    case "enum": f.add("enumdecl"); return;
    case "arena": f.add("arena"); visitStmts(st.body ?? [], f); return;
    case "fail": f.add("fail"); visitExpr(st.expr!, f); return;
    case "panic": f.add("panic"); visitExpr(st.expr!, f); return;
    case "trycatch":
      f.add("trycatch");
      visitStmts(st.tryBody ?? [], f);
      st.catchBody?.forEach((s2) => visitStmt(s2, f));
      return;
    case "match": {
      f.add("match");
      if (st.expr) visitExpr(st.expr, f);
      st.arms?.forEach((arm) => {
        f.add(`match:${arm.en}.${arm.variant}`);
        arm.body.forEach((s2) => visitStmt(s2, f));
      });
      st.elseBody?.forEach((s2) => visitStmt(s2, f));
      return;
    }
    case "import": f.add("import"); f.add(`import:${st.name}`); return;
    case "fromimport": f.add("import"); f.add(`import:${st.name}`); return;
    default: return;
  }
}

function visitStmts(stmts: Stmt[], f: Features): void {
  stmts.forEach((s) => visitStmt(s, f));
}

export function collectFeatures(src: string): Features {
  const f: Features = new Set();
  try {
    visitStmts(parseProgram(lex(src)), f);
  } catch {
    // parse errors are reported by the run itself; construct checks skip
  }
  return f;
}

export function missingRequires(src: string, requires: string[]): string[] {
  const f = collectFeatures(src);
  return requires.filter((r) => !f.has(r));
}
