// Gary demo interpreter — a faithful subset of the real Gary semantics:
//   - value semantics with deep copies (b = a never aliases; `inout` not modeled)
//   - Gary arithmetic: int/int = truncated integer division, auto-string `+`
//   - imut / remut, bounds-checked indexing, checked integer division
//   - fx functions with typed params, defaults, named args, recursion
//   - structs with fields, defaults, methods and explicit `self`
//   - f-strings, if/elif/else, while, for (ranges, range(), for-in), arena blocks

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

export type GaryValue =
  | { t: "int"; v: number }
  | { t: "float"; v: number }
  | { t: "str"; v: string }
  | { t: "bool"; v: boolean }
  | { t: "list"; v: GaryValue[]; elem: GaryType | null }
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
  private globals = new Env(null);

  run(stmts: Stmt[]): void {
    try {
      this.execStmts(stmts, this.globals);
    } catch (e) {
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
        const obj = this.eval(x.obj, env);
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
        else {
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
      const pos: GaryValue[] = [];
      for (const a of args) {
        if (a.name) {
          if (named.has(a.name)) throw new GaryError("runtime", `duplicate named argument '${a.name}'`, fn.line);
          named.set(a.name, a);
        } else {
          pos.push(this.eval(a.expr, env));
        }
      }
      if (pos.length > params.length) {
        throw new GaryError("runtime", `too many arguments for '${fn.name}()' (expected ${params.length})`, fn.line);
      }

      for (let i = 0; i < params.length; i++) {
        const p = params[i];
        let v: GaryValue;
        if (i < pos.length) {
          v = pos[i];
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
    const obj = this.eval(x.obj, env);
    const name = x.name;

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
      default:
        throw new GaryError(
          "runtime",
          `strs have no method '${name}' (try len, contains, starts_with, ends_with, trim, upper, lower, replace, split)`,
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
      case "struct":
        return `${v.name}(${v.def.fieldOrder
          .map((f) => `${f}=${this.display(v.fields.get(f)!, true)}`)
          .join(", ")})`;
      case "range": return `${v.from}..${v.to}`;
      case "void": return "<void>";
    }
  }
}
