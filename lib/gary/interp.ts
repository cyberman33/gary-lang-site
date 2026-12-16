// Gary demo interpreter — a faithful subset of the real Gary semantics:
//   - value semantics with deep copies (b = a never aliases; `inout` not modeled)
//   - Gary arithmetic: int/int = truncated integer division, auto-string `+`
//   - imut / remut, bounds-checked indexing, checked integer division
//   - fx functions with typed params, defaults, named args, recursion
//   - structs with fields, defaults, methods and explicit `self`
//   - f-strings, if/elif/else, while, for (ranges, range(), for-in), arena blocks
//   - maps, enums with exhaustive match, two-tier errors (fail/??/try-catch),
//     fx main() app mode, imports (math/rand/fs/sys), spawn (sequential),
//     f32x4, bitwise operators, str.slice, assert

import { GaryLexError } from "./lexer.ts";
import { parseProgram, parseExprOnly, Ast, Stmt, Param, Field, FuncDef, GaryType, Arg } from "./parser.ts";

export class GaryError extends Error {
  kind: "syntax" | "runtime" | "demo";
  line: number | null;
  constructor(kind: "syntax" | "runtime" | "demo", msg: string, line: number | null = null) {
    super(msg);
    this.kind = kind;
    this.line = line;
  }
}

class RetSignal { constructor(public v: GaryValue) {} }
class BreakSignal {}
class ContinueSignal {}
const BREAK = new BreakSignal();
const CONT = new ContinueSignal();

// Recoverable error (fail / fallible call): caught by `??` and try/catch.
export class FailSignal { constructor(public msg: string) {} }
// Unrecoverable (panic / assert / bounds): not catchable in the sandbox.
export class PanicSignal { constructor(public msg: string) {} }
// sys.exit(code)
export class ExitSignal { constructor(public code: number) {} }

export type GaryValue =
  | { t: "int"; v: number }
  | { t: "float"; v: number }
  | { t: "str"; v: string }
  | { t: "bool"; v: boolean }
  | { t: "list"; v: GaryValue[]; elem: GaryType | null }
  | { t: "map"; v: Map<string, GaryValue> }
  | { t: "enumv"; en: string; vname: string; vals: GaryValue[] }
  | { t: "task"; v: GaryValue }
  | { t: "f32x4"; v: number[] }
  | { t: "module"; name: string }
  | { t: "range"; from: number; to: number }
  | { t: "struct"; name: string; fields: Map<string, GaryValue>; def: StructDefRT }
  | { t: "void" };

interface StructDefRT {
  name: string;
  fields: Field[];
  methods: Map<string, FuncDef>;
  imutFields: Set<string>;
  fieldOrder: string[];
}

interface EnumDefRT {
  name: string;
  variants: { name: string; arity: number }[];
}

interface Binding { v: GaryValue; imut: boolean }

class Env {
  vars = new Map<string, Binding>();
  constructor(public parent: Env | null) {}
  declare(name: string, b: Binding): void { this.vars.set(name, b); }
  find(name: string): Binding | null {
    let e: Env | null = this;
    while (e) {
      const b = e.vars.get(name);
      if (b) return b;
      e = e.parent;
    }
    return null;
  }
}

const MAX_STEPS = 1_500_000;
const MAX_OUT = 300;
const MAX_DEPTH = 800;
const VOID: GaryValue = { t: "void" };

function typeName(v: GaryValue): string {
  if (v.t === "struct") return `struct '${v.name}'`;
  return v.t;
}

export class Interp {
  out: string[] = [];
  private steps = 0;
  private depth = 0;
  private funcs = new Map<string, FuncDef>();
  private structs = new Map<string, StructDefRT>();
  private enums = new Map<string, EnumDefRT>();
  private globals = new Env(null);
  private fsFiles = new Map<string, string>();
  private randState = 0x2f6a2b1;
  private builtins = new Map<string, { mod: string; name: string }>();
  exitCode: number | null = null;

  private randNext(): number {
    // 32-bit LCG — deterministic per seed, sandbox-grade randomness
    this.randState = (Math.imul(this.randState, 1664525) + 1013904223) >>> 0;
    return this.randState;
  }

  private mapKey(v: GaryValue, line: number): string {
    if (v.t === "str") return `s:${v.v}`;
    if (v.t === "int") return `i:${v.v}`;
    if (v.t === "bool") return `b:${v.v}`;
    throw new GaryError("runtime", `map keys must be str or int, got ${typeName(v)}`, line);
  }

  run(stmts: Stmt[]): void {
    try {
      // fx main() app mode: declarations only at top level, then main runs.
      const mains = stmts.filter((s) => s.s === "fx" && s.name === "main");
      if (mains.length > 0) {
        const execs = stmts.filter(
          (s) => s.s !== "fx" && s.s !== "struct" && s.s !== "enum" && s.s !== "import" && s.s !== "fromimport"
        );
        if (execs.length > 0) {
          throw new GaryError(
            "demo",
            "Cannot mix top-level script statements with 'fx main():'. Use one or the other (mirrors the real compiler).",
            execs[0].line
          );
        }
        this.execStmts(stmts, this.globals); // registers fns/structs/enums/imports
        const main = this.funcs.get("main")!;
        this.callFunc(main, [], this.globals, null);
        return;
      }
      this.execStmts(stmts, this.globals);
    } catch (e) {
      if (e instanceof ExitSignal) { this.exitCode = e.code; return; }
      if (e === BREAK || e === CONT) throw new GaryError("runtime", "stop/break outside of a loop");
      if (e instanceof RetSignal) throw new GaryError("runtime", "ret outside of an fx function");
      throw e;
    }
  }

  private tick(line: number | null): void {
    if (++this.steps > MAX_STEPS) {
      throw new GaryError("runtime", "execution limit reached in the browser sandbox", line);
    }
  }

  private emit(text: string, line: number | null): void {
    if (this.out.length >= MAX_OUT) {
      throw new GaryError("runtime", "output limit reached (300 lines) in the demo", line);
    }
    this.out.push(text);
  }

  // ---------- statements ----------

  private execStmts(stmts: Stmt[], env: Env): void {
    for (const st of stmts) this.execStmt(st, env);
  }

  private execStmt(st: Stmt, env: Env): void {
    this.tick(st.line);
    switch (st.s) {
      case "print": {
        const v = this.eval(st.expr!, env);
        this.emit(this.display(v, false), st.line);
        break;
      }
      case "let": {
        const v = this.eval(st.expr!, env);
        if (st.annot) this.checkType(st.annot, v, st.line, `variable '${st.name}'`);
        if (st.isRemut) {
          const existing = env.find(st.name!);
          if (existing && !existing.imut) {
            throw new GaryError("runtime", `'remut ${st.name}' needs an existing 'imut' variable of that name`, st.line);
          }
        }
        env.declare(st.name!, { v: this.copy(v), imut: !!st.isImut });
        break;
      }
      case "assign": this.assign(st, env); break;
      case "expr": this.eval(st.expr!, env); break;
      case "if": {
        for (const b of st.branches!) {
          const c = this.eval(b.cond, env);
          this.needBool(c, "if", st.line);
          if (c.v) { this.execStmts(b.body, new Env(env)); return; }
        }
        if (st.elseBody) this.execStmts(st.elseBody, new Env(env));
        break;
      }
      case "while": {
        for (;;) {
          this.tick(st.line);
          const c = this.eval(st.cond!, env);
          this.needBool(c, "while", st.line);
          if (!c.v) break;
          try {
            this.execStmts(st.body!, new Env(env));
          } catch (e) {
            if (e === BREAK) break;
            if (e === CONT) continue;
            throw e;
          }
        }
        break;
      }
      case "for": this.execFor(st, env); break;
      case "break": throw BREAK;
      case "continue": throw CONT;
      case "ret": throw new RetSignal(st.expr ? this.eval(st.expr, env) : VOID);
      case "fail": case "err": {
        const mv = this.eval(st.expr!, env);
        if (mv.t !== "str") throw new GaryError("runtime", "fail needs a str message", st.line);
        throw new FailSignal(mv.v);
      }
      case "panic": {
        const mv = this.eval(st.expr!, env);
        if (mv.t !== "str") throw new GaryError("runtime", "panic needs a str message", st.line);
        throw new PanicSignal(`Runtime panic: ${mv.v}`);
      }
      case "trycatch": {
        try {
          this.execStmts(st.tryBody ?? [], new Env(env));
        } catch (e) {
          if (e instanceof FailSignal) {
            const cenv = new Env(env);
            cenv.declare(st.errVar ?? "e", { v: { t: "str", v: e.msg }, imut: true });
            this.execStmts(st.catchBody ?? [], cenv);
          } else {
            throw e;
          }
        }
        break;
      }
      case "match": {
        const v = this.eval(st.expr!, env);
        if (v.t !== "enumv") {
          throw new GaryError("runtime", `match needs an enum value, got ${typeName(v)}`, st.line);
        }
        const arms = st.arms ?? [];
        for (const arm of arms) {
          if (arm.en === v.en && arm.variant === v.vname) {
            const armEnv = new Env(env);
            arm.bindings.forEach((b, bi) => {
              if (b !== "_") armEnv.declare(b, { v: this.copy(v.vals[bi] ?? VOID), imut: false });
            });
            this.execStmts(arm.body, armEnv);
            return;
          }
        }
        if (st.elseBody) { this.execStmts(st.elseBody, new Env(env)); return; }
        throw new GaryError("runtime", `non-exhaustive match: no arm for ${v.en}.${v.vname}`, st.line);
      }
      case "enum": {
        const variants = (st.variants ?? []).map((v) => ({ name: v.name, arity: v.arity }));
        this.enums.set(st.name!, { name: st.name!, variants });
        break;
      }
      case "import": {
        const name = st.name!;
        if (!["math", "rand", "fs", "sys", "thread", "time"].includes(name)) {
          throw new GaryError("demo", `import '${name}' is not available in this demo (user modules need the real compiler)`, st.line);
        }
        env.declare(name, { v: { t: "module", name }, imut: true });
        break;
      }
      case "fromimport": {
        const name = st.name!;
        const item = st.item!;
        if (!["math", "rand", "fs", "sys", "thread", "time"].includes(name)) {
          throw new GaryError("demo", `import '${name}' is not available in this demo (user modules need the real compiler)`, st.line);
        }
        if (name === "math" && item === "PI") {
          env.declare(item, { v: { t: "float", v: Math.PI }, imut: true });
        } else {
          this.builtins.set(item, { mod: name, name: item });
        }
        break;
      }
      case "fx":
        this.funcs.set(st.name!, {
          name: st.name!, params: st.params!, retType: st.retType ?? null,
          fallible: !!st.fallible, body: st.body!, line: st.line,
        });
        break;
      case "struct": this.registerStruct(st); break;
      case "arena": this.execStmts(st.body!, new Env(env)); break;
      default:
        throw new GaryError("demo", `statement '${st.s}' is not supported in this demo`, st.line);
    }
  }

  private execFor(st: Stmt, env: Env): void {
    const seq: GaryValue[] = [];
    if (st.rangeEnd) {
      const a = this.eval(st.iter!, env);
      const b = this.eval(st.rangeEnd!, env);
      const lo = this.needInt(a, "for range", st.line);
      const hi = this.needInt(b, "for range", st.line);
      const end = st.inclusive ? hi + 1 : hi;
      for (let i = lo; i < end; i++) seq.push({ t: "int", v: i });
    } else {
      const it = this.eval(st.iter!, env);
      if (it.t === "range") {
        for (let i = it.from; i < it.to; i++) seq.push({ t: "int", v: i });
      } else if (it.t === "list") {
        seq.push(...it.v);
      } else {
        throw new GaryError("runtime", `'for' needs a range or a list, got ${typeName(it)}`, st.line);
      }
    }
    for (const item of seq) {
      this.tick(st.line);
      const loopEnv = new Env(env);
      loopEnv.declare(st.name!, { v: this.copy(item), imut: false });
      try {
        this.execStmts(st.body!, loopEnv);
      } catch (e) {
        if (e === BREAK) break;
        if (e === CONT) continue;
        throw e;
      }
    }
  }

  private registerStruct(st: Stmt): void {
    const methods = new Map<string, FuncDef>();
    for (const m of st.methods!) methods.set(m.name, m);
    const def: StructDefRT = {
      name: st.name!,
      fields: st.fields!,
      methods,
      imutFields: new Set(st.fields!.filter((f) => f.isImut).map((f) => f.name)),
      fieldOrder: st.fields!.map((f) => f.name),
    };
    this.structs.set(st.name!, def);
  }

  private assign(st: Stmt, env: Env): void {
    const val = this.copy(this.eval(st.expr!, env));
    const t = st.target!;
    if (t.e === "var") {
      const b = env.find(t.name);
      if (!b) {
        // Gary declares on first assignment — variables are mutable by default
        env.declare(t.name, { v: val, imut: false });
        return;
      }
      if (b.imut) throw new GaryError("runtime", `cannot assign to 'imut' variable '${t.name}'`, t.line);
      b.v = val;
      return;
    }
    if (t.e === "field") {
      const obj = this.eval(t.obj, env);
      if (obj.t !== "struct") {
        throw new GaryError("runtime", `cannot set field '${t.name}' on ${typeName(obj)}`, t.line);
      }
      if (obj.def.imutFields.has(t.name)) {
        throw new GaryError("runtime", `field '${t.name}' is 'imut' and cannot be reassigned`, t.line);
      }
      obj.fields.set(t.name, val);
      return;
    }
    if (t.e === "index") {
      const obj = this.eval(t.obj, env);
      if (obj.t === "map") {
        const kv = this.eval(t.idx, env);
        obj.v.set(this.mapKey(kv, t.line), val);
        return;
      }
      if (obj.t !== "list") {
        throw new GaryError("runtime", `cannot index into ${typeName(obj)}`, t.line);
      }
      const i = this.needInt(this.eval(t.idx, env), "index", t.line);
      if (i < 0 || i >= obj.v.length) {
        throw new GaryError("runtime", `index ${i} out of bounds (len ${obj.v.length})`, t.line);
      }
      obj.v[i] = val;
      return;
    }
    throw new GaryError("syntax", "invalid assignment target", st.line);
  }

  // ---------- expressions ----------

  private eval(x: Ast, env: Env): GaryValue {
    this.tick(x.line);
    switch (x.e) {
      case "num": return x.isFloat ? { t: "float", v: x.v } : { t: "int", v: x.v };
      case "str": return { t: "str", v: x.v };
      case "bool": return { t: "bool", v: x.v };
      case "fstr": {
        const s = x.parts
          .map((p) => (typeof p === "string" ? p : this.display(this.eval(p, env), false)))
          .join("");
        return { t: "str", v: s };
      }
      case "var": {
        const b = env.find(x.name);
        if (!b) throw new GaryError("runtime", `undefined variable '${x.name}'`, x.line);
        return b.v;
      }
      case "list":
        return { t: "list", v: x.items.map((it) => this.copy(this.eval(it, env))), elem: null };
      case "maplit": {
        const m = new Map<string, GaryValue>();
        x.keys.forEach((kAst, ki) => {
          const kv = this.eval(kAst, env);
          m.set(this.mapKey(kv, x.line), this.copy(this.eval(x.vals[ki], env)));
        });
        return { t: "map", v: m };
      }
      case "tryexpr": case "trypost": {
        // Same runtime behavior as plain evaluation in the sandbox: a fail
        // propagates to the enclosing try/catch or `??`. These forms exist
        // so lessons can require the real syntax ("do it their way").
        return this.eval(x.x, env);
      }
      case "spawn": {
        const fn = this.funcs.get(x.name);
        if (!fn) throw new GaryError("runtime", `undefined function '${x.name}'`, x.line);
        // Sequential spawn: the task completes immediately (the demo has no
        // real threads, but deterministic single-core results are identical
        // for the lessons that use spawn).
        return { t: "task", v: this.callFunc(fn, x.args, env, null) };
      }
      case "nullish": {
        try {
          return this.eval(x.l, env);
        } catch (e) {
          if (e instanceof FailSignal) return this.eval(x.r, env);
          throw e;
        }
      }
      case "bin": return this.evalBin(x, env);
      case "un": {
        const v = this.eval(x.x, env);
        if (x.op === "-") {
          if (v.t !== "int" && v.t !== "float") {
            throw new GaryError("runtime", `unary '-' needs a number, got ${typeName(v)}`, x.line);
          }
          return { t: v.t === "float" ? "float" : "int", v: -v.v } as GaryValue;
        }
        this.needBool(v, "'not'", x.line);
        return { t: "bool", v: !v.v };
      }
      case "call": return this.evalCall(x, env);
      case "method": return this.evalMethod(x, env);
      case "field": {
        // Payload-less enum variant reference: State.Idle
        if (x.obj.e === "var" && this.enums.has(x.obj.name)) {
          const edef = this.enums.get(x.obj.name)!;
          const variant = edef.variants.find((v) => v.name === x.name);
          if (!variant) {
            throw new GaryError("runtime", `enum '${edef.name}' has no variant '${x.name}'`, x.line);
          }
          if (variant.arity > 0) {
            throw new GaryError("runtime", `variant '${edef.name}.${x.name}' needs ${variant.arity} payload value(s)`, x.line);
          }
          return { t: "enumv", en: edef.name, vname: variant.name, vals: [] };
        }
        // Module constants: math.PI
        if (x.obj.e === "var") {
          const mb = env.find(x.obj.name);
          if (mb && mb.v.t === "module") {
            const mod = mb.v;
            if (mod.name === "math" && x.name === "PI") return { t: "float", v: Math.PI };
            throw new GaryError("runtime", `module '${mod.name}' has no constant '${x.name}'`, x.line);
          }
        }
        const obj = this.eval(x.obj, env);
        if (obj.t === "f32x4") {
          const lanes: Record<string, number> = { x: 0, y: 1, z: 2, w: 3 };
          const li = lanes[x.name];
          if (li === undefined) {
            throw new GaryError("runtime", `f32x4 has no lane '${x.name}' (try x, y, z, w)`, x.line);
          }
          return { t: "float", v: obj.v[li] };
        }
        if (obj.t !== "struct") {
          throw new GaryError("runtime", `cannot read field '${x.name}' on ${typeName(obj)}`, x.line);
        }
        const f = obj.fields.get(x.name);
        if (f === undefined) {
          throw new GaryError("runtime", `struct '${obj.name}' has no field '${x.name}'`, x.line);
        }
        return f;
      }
      case "index": {
        const obj = this.eval(x.obj, env);
        if (obj.t === "map") {
          const kv = this.eval(x.idx, env);
          const key = this.mapKey(kv, x.line);
          const hit = obj.v.get(key);
          if (hit === undefined) {
            throw new GaryError("runtime", `key not found in map`, x.line);
          }
          return hit;
        }
        if (obj.t !== "list") {
          throw new GaryError("runtime", `cannot index into ${typeName(obj)}`, x.line);
        }
        const i = this.needInt(this.eval(x.idx, env), "index", x.line);
        if (i < 0 || i >= obj.v.length) {
          throw new GaryError("runtime", `index ${i} out of bounds (len ${obj.v.length})`, x.line);
        }
        return obj.v[i];
      }
    }
  }

  private evalBin(x: Ast & { e: "bin" }, env: Env): GaryValue {
    const op = x.op;
    if (op === "??") {
      // Evaluate-or-fallback: the left side may throw a FailSignal (a
      // fallible call or map.get miss); the right side runs only then.
      try {
        return this.eval(x.l, env);
      } catch (e) {
        if (e instanceof FailSignal) return this.eval(x.r, env);
        throw e;
      }
    }
    if (op === "and" || op === "&&") {
      const l = this.eval(x.l, env);
      this.needBool(l, "'and'", x.line);
      if (!l.v) return { t: "bool", v: false };
      const r = this.eval(x.r, env);
      this.needBool(r, "'and'", x.line);
      return { t: "bool", v: r.v };
    }
    if (op === "or" || op === "||") {
      const l = this.eval(x.l, env);
      this.needBool(l, "'or'", x.line);
      if (l.v) return { t: "bool", v: true };
      const r = this.eval(x.r, env);
      this.needBool(r, "'or'", x.line);
      return { t: "bool", v: r.v };
    }

    const l = this.eval(x.l, env);
    const r = this.eval(x.r, env);
    const isNum = (v: GaryValue) => v.t === "int" || v.t === "float";

    // f32x4 lane-wise arithmetic
    if (l.t === "f32x4" && r.t === "f32x4" && (op === "+" || op === "-" || op === "*")) {
      const lane = (a: number, b: number): number => (op === "+" ? a + b : op === "-" ? a - b : a * b);
      return { t: "f32x4", v: [0, 1, 2, 3].map((i) => lane(l.v[i], r.v[i])) };
    }

    // bitwise (ints only, matching real Gary)
    if (op === "&" || op === "|" || op === "^" || op === "<<" || op === ">>") {
      const li = this.needInt(l, op, x.line);
      const ri = this.needInt(r, op, x.line);
      switch (op) {
        case "&": return { t: "int", v: li & ri };
        case "|": return { t: "int", v: li | ri };
        case "^": return { t: "int", v: li ^ ri };
        case "<<": return { t: "int", v: li << ri };
        default: return { t: "int", v: li >> ri };
      }
    }

    switch (op) {
      case "+":
        // auto-string +: either side being str converts the other (per Gary spec)
        if (l.t === "str" || r.t === "str") {
          if (l.t !== "str" && !isNum(l) && l.t !== "bool") {
            throw new GaryError("runtime", `'+' cannot join ${typeName(l)} to a str`, x.line);
          }
          if (r.t !== "str" && !isNum(r) && r.t !== "bool") {
            throw new GaryError("runtime", `'+' cannot join ${typeName(r)} to a str`, x.line);
          }
          return { t: "str", v: this.display(l, false) + this.display(r, false) };
        }
        if (!isNum(l) || !isNum(r)) throw new GaryError("runtime", `'+' needs numbers, strings, or bools`, x.line);
        return { t: l.t === "float" || r.t === "float" ? "float" : "int", v: l.v + r.v } as GaryValue;
      case "-":
      case "*":
        if (!isNum(l) || !isNum(r)) throw new GaryError("runtime", `'${op}' needs numbers, got ${typeName(l)} and ${typeName(r)}`, x.line);
        return { t: l.t === "float" || r.t === "float" ? "float" : "int", v: op === "-" ? l.v - r.v : l.v * r.v } as GaryValue;
      case "/": {
        if (!isNum(l) || !isNum(r)) throw new GaryError("runtime", `'/' needs numbers, got ${typeName(l)} and ${typeName(r)}`, x.line);
        if (l.t === "int" && r.t === "int") {
          if (r.v === 0) throw new GaryError("runtime", "attempt to divide by zero", x.line);
          return { t: "int", v: Math.trunc(l.v / r.v) };
        }
        return { t: "float", v: l.v / r.v };
      }
      case "%": {
        if (!isNum(l) || !isNum(r)) throw new GaryError("runtime", `'%' needs numbers, got ${typeName(l)} and ${typeName(r)}`, x.line);
        if (l.t === "int" && r.t === "int") {
          if (r.v === 0) throw new GaryError("runtime", "attempt to take modulo by zero", x.line);
          return { t: "int", v: l.v % r.v };
        }
        return { t: "float", v: l.v % r.v };
      }
      case "==": case "!=": {
        let eq: boolean;
        if (isNum(l) && isNum(r)) eq = l.v === r.v;
        else if (l.t === "str" && r.t === "str") eq = l.v === r.v;
        else if (l.t === "bool" && r.t === "bool") eq = l.v === r.v;
        else if (l.t === "enumv" && r.t === "enumv") {
          eq = l.en === r.en && l.vname === r.vname &&
            JSON.stringify(l.vals.map((x) => this.display(x, true))) ===
            JSON.stringify(r.vals.map((x) => this.display(x, true)));
        } else if (l.t === "map" && r.t === "map") {
          eq = this.display(l, true) === this.display(r, true);
        } else {
          throw new GaryError("runtime", `'${op}' is not supported between ${typeName(l)} and ${typeName(r)}`, x.line);
        }
        return { t: "bool", v: op === "==" ? eq : !eq };
      }
      case "<": case "<=": case ">": case ">=": {
        if (!isNum(l) || !isNum(r)) {
          throw new GaryError("runtime", `'${op}' only works on numbers, got ${typeName(l)} and ${typeName(r)}`, x.line);
        }
        switch (op) {
          case "<": return { t: "bool", v: l.v < r.v };
          case "<=": return { t: "bool", v: l.v <= r.v };
          case ">": return { t: "bool", v: l.v > r.v };
          default: return { t: "bool", v: l.v >= r.v };
        }
      }
    }
    throw new GaryError("demo", `operator '${op}' is not supported in this demo`, x.line);
  }

  // ---------- calls ----------

  private evalCall(x: Ast & { e: "call" }, env: Env): GaryValue {
    const name = x.name;

    if (name === "len") {
      if (x.args.length !== 1 || x.args[0].name) throw new GaryError("runtime", "len() takes exactly one argument", x.line);
      const v = this.eval(x.args[0].expr, env);
      if (v.t === "str") return { t: "int", v: [...v.v].length };
      if (v.t === "list") return { t: "int", v: v.v.length };
      if (v.t === "map") return { t: "int", v: v.v.size };
      throw new GaryError("runtime", `len() needs a str or a list, got ${typeName(v)}`, x.line);
    }
    if (name === "range") {
      if (x.args.length < 1 || x.args.length > 2 || x.args.some((a) => a.name)) {
        throw new GaryError("runtime", "range() takes one or two int arguments", x.line);
      }
      const a = this.needInt(this.eval(x.args[0].expr, env), "range()", x.line);
      if (x.args.length === 1) return { t: "range", from: 0, to: a };
      const b = this.needInt(this.eval(x.args[1].expr, env), "range()", x.line);
      return { t: "range", from: a, to: b };
    }

    if (name === "f32x4") {
      if (x.args.length === 1) {
        const v = this.eval(x.args[0].expr, env);
        if (v.t !== "int" && v.t !== "float") {
          throw new GaryError("runtime", "f32x4 splat needs a number", x.line);
        }
        return { t: "f32x4", v: [v.v, v.v, v.v, v.v] };
      }
      if (x.args.length !== 4) throw new GaryError("runtime", "f32x4() takes 1 or 4 arguments", x.line);
      const lanes = x.args.map((a) => {
        const v = this.eval(a.expr, env);
        if (v.t !== "int" && v.t !== "float") {
          throw new GaryError("runtime", "f32x4() lanes need numbers", x.line);
        }
        return v.v;
      });
      return { t: "f32x4", v: lanes };
    }
    if (name === "assert") {
      if (x.args.length < 1 || x.args.length > 2) {
        throw new GaryError("runtime", "assert() takes a condition and an optional message", x.line);
      }
      const c = this.eval(x.args[0].expr, env);
      this.needBool(c, "assert", x.line);
      if (!c.v) {
        const msg = x.args.length === 2
          ? this.eval(x.args[1].expr, env)
          : ({ t: "str", v: "assertion failed" } as GaryValue);
        if (msg.t !== "str") throw new GaryError("runtime", "assert message must be a str", x.line);
        throw new PanicSignal(`Runtime panic: ${msg.v}`);
      }
      return VOID;
    }
    const builtin = this.builtins.get(name);
    if (builtin) return this.moduleMethod(builtin.mod, builtin.name, x.args, env, x.line);

    const def = this.structs.get(name);
    if (def) return this.construct(def, x.args, env, x.line);

    const fn = this.funcs.get(name);
    if (fn) return this.callFunc(fn, x.args, env, null);

    throw new GaryError(
      "runtime",
      `undefined function '${name}' (note: this demo only knows fx functions defined in the same script)`,
      x.line
    );
  }

  private callFunc(fn: FuncDef, args: Arg[], env: Env, selfVal: GaryValue | null): GaryValue {
    if (++this.depth > MAX_DEPTH) {
      this.depth--;
      throw new GaryError("runtime", "recursion limit exceeded in the demo sandbox", fn.line);
    }
    try {
      const callEnv = new Env(this.globals);
      let params: Param[] = fn.params;
      if (selfVal !== null) {
        if (!params.length || params[0].name !== "self") {
          throw new GaryError("runtime", `method '${fn.name}' is missing its 'self' parameter`, fn.line);
        }
        callEnv.declare("self", { v: selfVal, imut: true });
        params = params.slice(1);
      }

      const named = new Map<string, Arg>();
      const pos: Arg[] = [];
      for (const a of args) {
        if (a.name) {
          if (named.has(a.name)) throw new GaryError("runtime", `duplicate named argument '${a.name}'`, fn.line);
          named.set(a.name, a);
        } else {
          pos.push(a);
        }
      }
      if (pos.length > params.length) {
        throw new GaryError("runtime", `too many arguments for '${fn.name}()' (expected ${params.length})`, fn.line);
      }

      for (let i = 0; i < params.length; i++) {
        const p = params[i];
        let v: GaryValue;
        if (p.inout) {
          // Explicit in-place mutation: share the caller's variable cell so
          // assignments inside the callee are visible after the call returns.
          const argExpr = i < pos.length ? pos[i].expr : named.get(p.name)?.expr;
          named.delete(p.name);
          if (!argExpr || argExpr.e !== "var") {
            throw new GaryError("runtime", `inout parameter '${p.name}' needs a variable argument`, fn.line);
          }
          const cell = env.find(argExpr.name);
          if (!cell) {
            throw new GaryError("runtime", `undefined variable '${argExpr.name}'`, fn.line);
          }
          if (p.type) this.checkType(p.type, cell.v, fn.line, `parameter '${p.name}'`);
          callEnv.declare(p.name, cell);
          continue;
        }
        if (i < pos.length) {
          v = this.eval(pos[i].expr, env);
        } else if (named.has(p.name)) {
          v = this.eval(named.get(p.name)!.expr, env);
          named.delete(p.name);
        } else if (p.def) {
          v = this.eval(p.def, callEnv);
        } else {
          throw new GaryError("runtime", `missing argument '${p.name}' for '${fn.name}()'`, fn.line);
        }
        v = this.copy(v);
        if (p.type) this.checkType(p.type, v, fn.line, `parameter '${p.name}'`);
        callEnv.declare(p.name, { v, imut: false });
      }
      if (named.size > 0) {
        const bad = [...named.keys()][0];
        throw new GaryError("runtime", `unknown argument '${bad}' for '${fn.name}()'`, fn.line);
      }

      try {
        this.execStmts(fn.body, callEnv);
      } catch (e) {
        if (e instanceof RetSignal) return e.v;
        throw e;
      }
      return VOID;
    } finally {
      this.depth--;
    }
  }

  private construct(def: StructDefRT, args: Arg[], env: Env, line: number): GaryValue {
    const inst: GaryValue = {
      t: "struct", name: def.name, fields: new Map(), def,
    };
    const named = new Map<string, Arg>();
    const pos: GaryValue[] = [];
    for (const a of args) {
      if (a.name) {
        if (named.has(a.name)) throw new GaryError("runtime", `duplicate named argument '${a.name}'`, line);
        named.set(a.name, a);
      } else {
        pos.push(this.eval(a.expr, env));
      }
    }
    if (pos.length > def.fields.length) {
      throw new GaryError("runtime", `too many fields for struct '${def.name}' (expected ${def.fields.length})`, line);
    }
    for (let i = 0; i < def.fields.length; i++) {
      const f = def.fields[i];
      let v: GaryValue;
      if (i < pos.length) {
        v = pos[i];
      } else if (named.has(f.name)) {
        v = this.eval(named.get(f.name)!.expr, env);
        named.delete(f.name);
      } else if (f.def) {
        v = this.eval(f.def, this.globals);
      } else {
        continue;
      }
      v = this.copy(v);
      this.checkType(f.type, v, line, `field '${f.name}'`);
      inst.fields.set(f.name, v);
    }
    for (const f of def.fields) {
      if (!inst.fields.has(f.name)) {
        if (f.def) continue; // filled below
        throw new GaryError("runtime", `missing field '${f.name}' for struct '${def.name}'`, line);
      }
    }
    for (const f of def.fields) {
      if (!inst.fields.has(f.name)) {
        inst.fields.set(f.name, this.copy(this.eval(f.def!, this.globals)));
      }
    }
    if (named.size > 0) {
      const bad = [...named.keys()][0];
      throw new GaryError("runtime", `struct '${def.name}' has no field '${bad}'`, line);
    }
    return inst;
  }

  // ---------- methods & built-ins on values ----------

  private evalMethod(x: Ast & { e: "method" }, env: Env): GaryValue {
    const name = x.name;

    // Enum payload constructor: Variant.Rect(4, 5) — the receiver is the
    // enum's NAME (a bare identifier), never a value.
    if (x.obj.e === "var" && this.enums.has(x.obj.name)) {
      const edef = this.enums.get(x.obj.name)!;
      const variant = edef.variants.find((v) => v.name === x.name);
      if (!variant) {
        throw new GaryError("runtime", `enum '${edef.name}' has no variant '${x.name}'`, x.line);
      }
      if (x.args.length !== variant.arity) {
        throw new GaryError(
          "runtime",
          `variant '${edef.name}.${x.name}' needs ${variant.arity} payload value(s), got ${x.args.length}`,
          x.line
        );
      }
      const vals = x.args.map((a) => this.copy(this.eval(a.expr, env)));
      return { t: "enumv", en: edef.name, vname: variant.name, vals };
    }

    const obj = this.eval(x.obj, env);

    // Module functions: math.floor(3.7), rand.int(1, 6), fs.write(...), ...
    if (obj.t === "module") return this.moduleMethod(obj.name, name, x.args, env, x.line);

    // Completed task: .join() returns the spawn result
    if (obj.t === "task") {
      if (name !== "join") throw new GaryError("runtime", `tasks have no method '${name}' (try join)`, x.line);
      return obj.v;
    }

    // f32x4 methods
    if (obj.t === "f32x4") return this.f32x4Method(obj, name, x.args, env, x.line);

    // Map methods
    if (obj.t === "map") return this.mapMethod(obj, name, x.args, env, x.line);

    if (obj.t === "struct") {
      const m = obj.def.methods.get(name);
      if (!m) {
        throw new GaryError("runtime", `struct '${obj.name}' has no method '${name}'`, x.line);
      }
      return this.callFunc(m, x.args, env, obj);
    }

    if (obj.t === "list") {
      switch (name) {
        case "push": case "append": {
          if (x.args.length !== 1) throw new GaryError("runtime", `${name}() takes exactly one value`, x.line);
          obj.v.push(this.copy(this.eval(x.args[0].expr, env)));
          return VOID;
        }
        case "pop": {
          if (x.args.length !== 0) throw new GaryError("runtime", "pop() takes no arguments", x.line);
          if (obj.v.length === 0) throw new GaryError("runtime", "pop from an empty list", x.line);
          return obj.v.pop()!;
        }
        case "len": {
          if (x.args.length !== 0) throw new GaryError("runtime", "len() takes no arguments", x.line);
          return { t: "int", v: obj.v.length };
        }
        default:
          throw new GaryError("runtime", `lists have no method '${name}' (try push, append, pop, len)`, x.line);
      }
    }

    if (obj.t === "str") return this.strMethod(obj.v, name, x.args, env, x.line);

    throw new GaryError("runtime", `${typeName(obj)} has no method '${name}'`, x.line);
  }

  private mapMethod(m: GaryValue & { t: "map" }, name: string, args: Arg[], env: Env, line: number): GaryValue {
    const argVal = (i: number, fn: string): GaryValue => {
      if (args.length <= i) throw new GaryError("runtime", `${fn}() is missing an argument`, line);
      return this.eval(args[i].expr, env);
    };
    const expectArgs = (n: number): void => {
      if (args.length !== n) {
        throw new GaryError("runtime", `${name}() takes ${n} argument${n === 1 ? "" : "s"}`, line);
      }
    };
    switch (name) {
      case "get": {
        expectArgs(1);
        const key = this.mapKey(argVal(0, "get"), line);
        const hit = m.v.get(key);
        // Missing key = recoverable error, exactly like the real compiler:
        // `map.get(k) ?? fallback` catches it, bare use fails the run.
        if (hit === undefined) throw new FailSignal(`key not found: ${key.slice(2)}`);
        return hit;
      }
      case "has": {
        expectArgs(1);
        return { t: "bool", v: m.v.has(this.mapKey(argVal(0, "has"), line)) };
      }
      case "remove": {
        expectArgs(1);
        return { t: "bool", v: m.v.delete(this.mapKey(argVal(0, "remove"), line)) };
      }
      case "keys": {
        expectArgs(0);
        const keys: GaryValue[] = [];
        m.v.forEach((_, k) =>
          keys.push(k.startsWith("s:") ? { t: "str", v: k.slice(2) } : { t: "int", v: Number(k.slice(2)) })
        );
        return { t: "list", v: keys, elem: null };
      }
      case "values": {
        expectArgs(0);
        const vals: GaryValue[] = [];
        m.v.forEach((v) => vals.push(this.copy(v)));
        return { t: "list", v: vals, elem: null };
      }
      case "len": {
        expectArgs(0);
        return { t: "int", v: m.v.size };
      }
      default:
        throw new GaryError("runtime", `maps have no method '${name}' (try get, has, remove, keys, values, len)`, line);
    }
  }

  private f32x4Method(v: GaryValue & { t: "f32x4" }, name: string, args: Arg[], env: Env, line: number): GaryValue {
    const argx4 = (i: number): GaryValue & { t: "f32x4" } => {
      if (args.length <= i) throw new GaryError("runtime", `${name}() is missing an argument`, line);
      const r = this.eval(args[i].expr, env);
      if (r.t !== "f32x4") throw new GaryError("runtime", `${name}() needs an f32x4, got ${typeName(r)}`, line);
      return r;
    };
    switch (name) {
      case "sum": {
        if (args.length !== 0) throw new GaryError("runtime", "sum() takes no arguments", line);
        return { t: "float", v: v.v[0] + v.v[1] + v.v[2] + v.v[3] };
      }
      case "dot": {
        const o = argx4(0);
        return {
          t: "float",
          v: v.v[0] * o.v[0] + v.v[1] * o.v[1] + v.v[2] * o.v[2] + v.v[3] * o.v[3],
        };
      }
      case "sqrt":
        return { t: "f32x4", v: v.v.map((x) => Math.sqrt(x)) };
      case "min": {
        const o = argx4(0);
        return { t: "f32x4", v: [0, 1, 2, 3].map((i) => Math.min(v.v[i], o.v[i])) };
      }
      case "max": {
        const o = argx4(0);
        return { t: "f32x4", v: [0, 1, 2, 3].map((i) => Math.max(v.v[i], o.v[i])) };
      }
      default:
        throw new GaryError("runtime", `f32x4 has no method '${name}' (try sum, dot, sqrt, min, max)`, line);
    }
  }

  private moduleMethod(mod: string, name: string, args: Arg[], env: Env, line: number): GaryValue {
    const num = (i: number): number => {
      if (args.length <= i) throw new GaryError("runtime", `${mod}.${name}() is missing an argument`, line);
      const v = this.eval(args[i].expr, env);
      if (v.t !== "int" && v.t !== "float") {
        throw new GaryError("runtime", `${mod}.${name}() needs a number, got ${typeName(v)}`, line);
      }
      return v.v;
    };
    const f = (r: number): GaryValue => ({ t: "float", v: r });
    switch (`${mod}.${name}`) {
      case "time.now_ms":
        if (args.length !== 0) throw new GaryError("runtime", "time.now_ms() takes no arguments", line);
        return { t: "int", v: Date.now() };
      case "math.sqrt": return f(Math.sqrt(num(0)));
      case "math.sin": return f(Math.sin(num(0)));
      case "math.cos": return f(Math.cos(num(0)));
      case "math.abs": return f(Math.abs(num(0)));
      case "math.floor": return f(Math.floor(num(0)));
      case "math.ceil": return f(Math.ceil(num(0)));
      case "math.pow": return f(Math.pow(num(0), num(1)));
      case "math.min": return f(Math.min(num(0), num(1)));
      case "math.max": return f(Math.max(num(0), num(1)));
      case "math.clamp": return f(Math.min(Math.max(num(0), num(1)), num(2)));
      case "math.lerp": return f(num(0) + (num(1) - num(0)) * num(2));
      case "rand.seed": {
        if (args.length !== 1) throw new GaryError("runtime", "rand.seed() takes one int", line);
        this.randState = this.needInt(this.eval(args[0].expr, env), "rand.seed", line) >>> 0 || 1;
        return VOID;
      }
      case "rand.int": {
        if (args.length !== 2) throw new GaryError("runtime", "rand.int() takes two ints", line);
        const lo = this.needInt(this.eval(args[0].expr, env), "rand.int", line);
        const hi = this.needInt(this.eval(args[1].expr, env), "rand.int", line);
        if (hi < lo) throw new GaryError("runtime", "rand.int: hi is below lo", line);
        return { t: "int", v: lo + (this.randNext() % (hi - lo + 1)) };
      }
      case "rand.float":
        return { t: "float", v: this.randNext() / 4294967296 };
      case "fs.write": {
        if (args.length !== 2) throw new GaryError("runtime", "fs.write() takes a path and content", line);
        const p = this.eval(args[0].expr, env);
        const c = this.eval(args[1].expr, env);
        if (p.t !== "str" || c.t !== "str") throw new GaryError("runtime", "fs.write() needs strs", line);
        this.fsFiles.set(p.v, c.v);
        return VOID;
      }
      case "fs.read": {
        if (args.length !== 1) throw new GaryError("runtime", "fs.read() takes a path", line);
        const p = this.eval(args[0].expr, env);
        if (p.t !== "str") throw new GaryError("runtime", "fs.read() needs a str path", line);
        const content = this.fsFiles.get(p.v);
        if (content === undefined) throw new FailSignal(`file not found: ${p.v}`);
        return { t: "str", v: content };
      }
      case "fs.exists": {
        if (args.length !== 1) throw new GaryError("runtime", "fs.exists() takes a path", line);
        const p = this.eval(args[0].expr, env);
        if (p.t !== "str") throw new GaryError("runtime", "fs.exists() needs a str path", line);
        return { t: "bool", v: this.fsFiles.has(p.v) };
      }
      case "fs.remove": {
        if (args.length !== 1) throw new GaryError("runtime", "fs.remove() takes a path", line);
        const p = this.eval(args[0].expr, env);
        if (p.t !== "str") throw new GaryError("runtime", "fs.remove() needs a str path", line);
        this.fsFiles.delete(p.v);
        return VOID;
      }
      case "sys.platform": return { t: "str", v: "browser" };
      case "sys.cwd": return { t: "str", v: "/sandbox" };
      case "sys.args": return { t: "list", v: [], elem: null };
      case "sys.env": {
        if (args.length !== 1) throw new GaryError("runtime", "sys.env() takes a name", line);
        const n = this.eval(args[0].expr, env);
        if (n.t !== "str") throw new GaryError("runtime", "sys.env() needs a str name", line);
        return { t: "str", v: "" };
      }
      case "sys.exit": {
        const c = args.length > 0 ? this.needInt(this.eval(args[0].expr, env), "sys.exit", line) : 0;
        throw new ExitSignal(c);
      }
      case "thread.cpus": return { t: "int", v: 4 };
      case "thread.warm": return VOID;
      case "thread.sleep_ms": return VOID;
      default:
        throw new GaryError("runtime", `module '${mod}' has no function '${name}'`, line);
    }
  }

  private strMethod(s: string, name: string, args: Arg[], env: Env, line: number): GaryValue {
    const argStr = (i: number, fn: string): string => {
      if (args.length <= i) throw new GaryError("runtime", `${fn}() is missing an argument`, line);
      const v = this.eval(args[i].expr, env);
      if (v.t !== "str") throw new GaryError("runtime", `${fn}() needs a str, got ${typeName(v)}`, line);
      return v.v;
    };
    const expectArgs = (n: number): void => {
      if (args.length !== n) {
        throw new GaryError("runtime", `${name}() takes ${n} argument${n === 1 ? "" : "s"}`, line);
      }
    };
    switch (name) {
      case "len": expectArgs(0); return { t: "int", v: [...s].length };
      case "contains": expectArgs(1); return { t: "bool", v: s.includes(argStr(0, "contains")) };
      case "starts_with": expectArgs(1); return { t: "bool", v: s.startsWith(argStr(0, "starts_with")) };
      case "ends_with": expectArgs(1); return { t: "bool", v: s.endsWith(argStr(0, "ends_with")) };
      case "trim": expectArgs(0); return { t: "str", v: s.trim() };
      case "upper": expectArgs(0); return { t: "str", v: s.toUpperCase() };
      case "lower": expectArgs(0); return { t: "str", v: s.toLowerCase() };
      case "replace": {
        expectArgs(2);
        return { t: "str", v: s.split(argStr(0, "replace")).join(argStr(1, "replace")) };
      }
      case "split": {
        expectArgs(1);
        const sep = argStr(0, "split");
        if (!sep) throw new GaryError("runtime", "split() needs a non-empty separator in this demo", line);
        const parts = s.split(sep).map((p) => ({ t: "str", v: p }) as GaryValue);
        return { t: "list", v: parts, elem: null };
      }
      case "slice": {
        expectArgs(2);
        const a = this.needInt(this.eval(args[0].expr, env), "slice", line);
        const b = this.needInt(this.eval(args[1].expr, env), "slice", line);
        return { t: "str", v: s.slice(a, b) };
      }
      case "parse_int": {
        expectArgs(0);
        const n = Number(s);
        if (s.trim() === "" || Number.isNaN(n)) throw new FailSignal(`cannot parse '${s}' as int`);
        return { t: "int", v: Math.trunc(n) };
      }
      case "parse_float": {
        expectArgs(0);
        const n = Number(s);
        if (s.trim() === "" || Number.isNaN(n)) throw new FailSignal(`cannot parse '${s}' as float`);
        return { t: "float", v: n };
      }
      case "byte_len": {
        expectArgs(0);
        return { t: "int", v: s.length };
      }
      default:
        throw new GaryError(
          "runtime",
          `strs have no method '${name}' (try len, contains, starts_with, ends_with, trim, upper, lower, replace, split, slice)`,
          line
        );
    }
  }

  // ---------- helpers ----------

  private needBool(v: GaryValue, ctx: string, line: number): asserts v is GaryValue & { t: "bool"; v: boolean } {
    if (v.t !== "bool") {
      throw new GaryError("runtime", `${ctx} needs a bool condition, got ${typeName(v)}`, line);
    }
  }

  private needInt(v: GaryValue, ctx: string, line: number): number {
    if (v.t !== "int") {
      throw new GaryError("runtime", `${ctx} needs an int, got ${typeName(v)}`, line);
    }
    return v.v;
  }

  private checkType(t: GaryType, v: GaryValue, line: number, what: string): void {
    if (t.kind === "list") {
      if (v.t !== "list") throw new GaryError("runtime", `type mismatch: ${what} expects a list, got ${typeName(v)}`, line);
      return;
    }
    if (t.kind === "array") {
      if (v.t !== "list") throw new GaryError("runtime", `type mismatch: ${what} expects a fixed array, got ${typeName(v)}`, line);
      return;
    }
    const n = t.name!;
    if (n === "int" || n === "i64" || n === "i32") {
      if (v.t !== "int") throw new GaryError("runtime", `type mismatch: ${what} expects ${n}, got ${typeName(v)}`, line);
      if (n === "i32" && (v.v < -2147483648 || v.v > 2147483647)) {
        throw new GaryError("runtime", `value ${v.v} is out of range for i32`, line);
      }
      return;
    }
    if (n === "u8") {
      if (v.t !== "int") throw new GaryError("runtime", `type mismatch: ${what} expects u8, got ${typeName(v)}`, line);
      if (v.v < 0 || v.v > 255) {
        throw new GaryError("runtime", `value ${v.v} is out of range for u8 — real Gary rejects this at compile time`, line);
      }
      return;
    }
    if (n === "float" || n === "f64" || n === "f32") {
      if (v.t !== "float") throw new GaryError("runtime", `type mismatch: ${what} expects ${n}, got ${typeName(v)}`, line);
      return;
    }
    if (n === "str") {
      if (v.t !== "str") throw new GaryError("runtime", `type mismatch: ${what} expects str, got ${typeName(v)}`, line);
      return;
    }
    if (n === "bool") {
      if (v.t !== "bool") throw new GaryError("runtime", `type mismatch: ${what} expects bool, got ${typeName(v)}`, line);
      return;
    }
    // user enum type
    const edef = this.enums.get(n);
    if (edef) {
      if (v.t === "enumv" && v.en === n) return;
      throw new GaryError("runtime", `type mismatch: ${what} expects ${n}, got ${typeName(v)}`, line);
    }
    // user struct type
    if (v.t === "struct" && v.name === n) return;
    throw new GaryError("runtime", `type mismatch: ${what} expects ${n}, got ${typeName(v)}`, line);
  }

  private copy(v: GaryValue): GaryValue {
    switch (v.t) {
      case "int": case "float": case "str": case "bool": case "range": case "void":
        return v;
      case "list":
        return { t: "list", v: v.v.map((x) => this.copy(x)), elem: v.elem };
      case "map": {
        const m = new Map<string, GaryValue>();
        v.v.forEach((val, k) => m.set(k, this.copy(val)));
        return { t: "map", v: m };
      }
      case "enumv":
        return { t: "enumv", en: v.en, vname: v.vname, vals: v.vals.map((x) => this.copy(x)) };
      case "task":
        return { t: "task", v: this.copy(v.v) };
      case "f32x4":
        return { t: "f32x4", v: [...v.v] };
      case "module":
        return v;
      case "struct": {
        const fields = new Map<string, GaryValue>();
        for (const [k, val] of v.fields) fields.set(k, this.copy(val));
        return { t: "struct", name: v.name, fields, def: v.def };
      }
    }
  }

  display(v: GaryValue, nested: boolean): string {
    switch (v.t) {
      case "int": return String(v.v);
      case "float": return Number.isInteger(v.v) ? v.v.toFixed(1) : String(v.v);
      case "str": return nested ? `"${v.v}"` : v.v;
      case "bool": return v.v ? "true" : "false";
      case "list": return `[${v.v.map((x) => this.display(x, true)).join(", ")}]`;
      case "map":
        return `{${[...v.v.entries()]
          .map(([k, val]) => {
            const key = k.startsWith("s:") ? `"${k.slice(2)}"` : k.slice(2);
            return `${key}: ${this.display(val, true)}`;
          })
          .join(", ")}}`;
      case "enumv": {
        if (v.vals.length === 0) return `${v.en}.${v.vname}`;
        return `${v.en}.${v.vname}(${v.vals.map((x) => this.display(x, true)).join(", ")})`;
      }
      case "task": return "<task>";
      case "f32x4": return `f32x4(${v.v.map((x) => this.display({ t: "float", v: x }, false)).join(", ")})`;
      case "module": return `<module ${v.name}>`;
      case "struct":
        return `${v.name}(${v.def.fieldOrder
          .map((f) => `${f}=${this.display(v.fields.get(f)!, true)}`)
          .join(", ")})`;
      case "range": return `${v.from}..${v.to}`;
      case "void": return "<void>";
    }
  }
}
