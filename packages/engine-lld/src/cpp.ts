/**
 * The C++ reader for LLD: the learner's `.cpp` / `.hpp` files → `CodeClass` facts for `fromCode`,
 * the structural checks and the pattern checks. Imported as `@odyssey/engine-lld/cpp`.
 *
 * No dependencies: a hand-written tokenizer (comments, string, char and raw-string literals,
 * preprocessor lines) and a recursive-descent parser for the C++ the bank uses (namespaces,
 * classes and structs, access specifiers, base lists, templates, out-of-class definitions,
 * constructors with member initialiser lists, lambdas, range-for). It is modelled on java.ts: the
 * facts are the ones `readJava` reports, with the same meaning (see `CodeMethod` in fromCode.ts).
 *
 * Judgement calls, stated once:
 * - Lines are 1-based within each file; `fileOf` maps each class (and creator table) to its file.
 * - A `struct` or `class` is a class under its simple name (nested ones too). An `enum` is not a
 *   class (it has no members or methods); its enumerators count as literals in type checks.
 * - Interfaces: a class with at least one method, every method pure virtual (`= 0`), and no
 *   instance data fields is an interface (`isInterface`). In a base list, interface bases go to
 *   `interfaces`; the first other base is `parent`; further non-interface bases go to `interfaces`.
 *   A class with an own pure virtual method that is not an interface is `isAbstract`.
 * - Declared types are normalised to what the object refers to: `const`, `&`, `&&`, `*` and the
 *   smart pointers `std::unique_ptr<T>`, `std::shared_ptr<T>`, `std::weak_ptr<T>` are stripped, and
 *   `using`/`typedef` aliases are expanded, so `std::unique_ptr<Shape>`, `Shape*` and `const Shape&`
 *   are all declared `Shape`, as a Java `Shape` reference would be. Containers keep their text
 *   (`std::vector<std::unique_ptr<Shape>>`). `auto` is no declared type (as Java's `var`).
 * - Creates: `new X`, `std::make_unique<X>`, `std::make_shared<X>`, `X{…}` and `X(…)` of a learner
 *   class, a local declared as a value of a learner class without `= expr` (`Board b;`,
 *   `X x(1);`), and a value data member of a learner class with no initialiser (the class builds
 *   its own; it is that field's `newOf` unless a constructor stores it from a parameter).
 * - Destructors and `= delete` functions are not methods. `= default` constructors are listed.
 *   A method's line is its declaration line in the class; facts inside an out-of-class
 *   definition keep the lines where they are written.
 * - Default member initialisers run in every constructor that does not initialise that member
 *   in its initialiser list and does not delegate; when no constructor is declared and they do
 *   work, the implicit constructor is listed at the first initialiser line (as in java.ts).
 * - Static data members are not listed in `fields` (as in java.ts). `staticSelf`: a static data
 *   member (or a function-local `static` in a static method) holding the class itself
 *   (`X*`, `X`, `std::unique_ptr<X>`), used by a static method of the class (the accessor).
 * - `odyssey::refuse(…)` (or `refuse(…)`) is C++'s throw: as the only statement it makes a method
 *   `throwsOnly`, and an `if (…) refuse(…)` is an early exit for `guarded`.
 * - Bare calls `m()` are self calls only when `m` is a method of the class or of a learner base;
 *   otherwise they are free-function calls and not reported. `Base::m()` is like Java's `super`.
 * - A call of a field holding a callable (`f(x)`) is { via: 'field', method: '()' }; calling an
 *   item of a held collection (`for (auto& s : subs) s(e)`) is { via: 'each', method: '()' }.
 * - Lookups: `f[k]`, `f.at(k)`, `f.get(k)`, `f.find(k)->second`, an iterator local `it = f.find(k)`
 *   used as `it->second`, and locals bound to any of these. `f.get()` (no argument) is `f` itself.
 * - Free functions (including `simulate`) and global objects are not classes, as JavaScript
 *   top-level functions are not for readJs. Outside classes only creator tables are reported:
 *   a global or static map initialised (or filled with `[k] =`, `emplace`, `insert`) with lambdas
 *   that construct learner classes, and a free function that returns new objects of two or more
 *   learner classes depending on its input (a factory written as a function; named `fn()`).
 * - The harness files `odyssey.hpp` and `main.cpp` are not read (by file name).
 */

import type { CodeClass, CodeField, CodeMethod, CreatorMap } from './fromCode.js';

export type ReadCpp =
  | { readonly ok: true; readonly classes: CodeClass[]; readonly creatorMaps: CreatorMap[]; readonly fileOf: Readonly<Record<string, string>> }
  | { readonly ok: false; readonly message: string; readonly file?: string; readonly line?: number };

// ---------------------------------------------------------------------------------------------
// Tokenizer

type TokKind = 'id' | 'num' | 'str' | 'char' | 'op' | 'eof';
interface Tok {
  readonly k: TokKind;
  readonly v: string;
  readonly line: number;
  readonly start: number;
  readonly end: number;
}

class CppSyntaxError extends Error {
  constructor(
    message: string,
    readonly line: number,
  ) {
    super(message);
  }
}

// `>` is always its own token so `vector<unique_ptr<X>>` closes two lists; the expression parser
// joins touching `>` tokens back into `>>`, `>=` and `>>=`.
const OPS3 = ['...', '<=>', '<<=', '->*'];
const OPS2 = ['->', '::', '++', '--', '&&', '||', '==', '!=', '<=', '<<', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '.*', '##'];
const OPS1 = '(){}[];,.=<>!~?:+-*/&|^%#';
const NUM = /(?:0[xX][0-9a-fA-F']*(?:\.[0-9a-fA-F']*)?(?:[pP][+-]?\d+)?|0[bB][01']+|(?:\d[\d']*(?:\.[\d']*)?|\.\d[\d']*)(?:[eE][+-]?\d+)?)[A-Za-z_]*/y;

export function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  let line = 1;
  const n = src.length;
  let lineStart = true;
  while (i < n) {
    const c = src[i] ?? '';
    if (c === '\n') {
      line++;
      i++;
      lineStart = true;
      continue;
    }
    if (c === ' ' || c === '\t' || c === '\r' || c === '\f' || c === '\v' || c === '﻿') {
      i++;
      continue;
    }
    if (c === '\\' && src[i + 1] === '\n') {
      i += 2;
      line++;
      continue;
    }
    if (c === '/' && src[i + 1] === '/') {
      while (i < n && src[i] !== '\n') i++;
      continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      const at = line;
      const close = src.indexOf('*/', i + 2);
      if (close === -1) throw new CppSyntaxError('A comment starting here is never closed with */', at);
      for (let k = i; k < close; k++) if (src[k] === '\n') line++;
      i = close + 2;
      continue;
    }
    if (c === '#' && lineStart) {
      // A preprocessor line, with its continuations: skipped.
      while (i < n && src[i] !== '\n') {
        if (src[i] === '\\' && src[i + 1] === '\n') {
          line++;
          i += 2;
          continue;
        }
        if (src[i] === '/' && src[i + 1] === '*') {
          const close = src.indexOf('*/', i + 2);
          if (close === -1) throw new CppSyntaxError('A comment starting here is never closed with */', line);
          for (let k = i; k < close; k++) if (src[k] === '\n') line++;
          i = close + 2;
          continue;
        }
        i++;
      }
      continue;
    }
    lineStart = false;
    const start = i;
    const at = line;
    // Encoding prefixes and raw strings: u8"…", L'x', R"d(…)d".
    const pre = /^(u8|u|U|L)?(R)?(["'])/.exec(src.slice(i, i + 4));
    if (pre !== null && (pre[1] !== undefined || pre[2] !== undefined || true) && (i === 0 || !/[A-Za-z0-9_]/.test(src[i - 1] ?? ''))) {
      const quote = pre[3] ?? '"';
      const raw = pre[2] === 'R' && quote === '"';
      let k = i + pre[0].length;
      if (raw) {
        const open = src.indexOf('(', k);
        const delim = open === -1 ? '' : src.slice(k, open);
        if (open === -1 || delim.length > 16 || /[\s\\)]/.test(delim)) throw new CppSyntaxError('A raw string starting here has no "(" after its delimiter', at);
        const close = src.indexOf(`)${delim}"`, open + 1);
        if (close === -1) throw new CppSyntaxError('A raw string starting here is never closed', at);
        for (let q = i; q < close; q++) if (src[q] === '\n') line++;
        k = close + delim.length + 2;
        while (k < n && /[A-Za-z0-9_]/.test(src[k] ?? '')) k++;
        out.push({ k: 'str', v: src.slice(open + 1, close), line: at, start, end: k });
        i = k;
        continue;
      }
      if (pre[2] !== 'R') {
        for (;;) {
          const d = src[k];
          if (d === undefined || d === '\n') throw new CppSyntaxError(quote === '"' ? 'A string starting here is not closed on the same line' : 'A character literal starting here is not closed', at);
          if (d === '\\') {
            if (src[k + 1] === '\n') line++;
            k += 2;
            continue;
          }
          if (d === quote) break;
          k++;
        }
        const body = src.slice(i + pre[0].length, k);
        k++;
        while (k < n && /[A-Za-z0-9_]/.test(src[k] ?? '')) k++;
        out.push({ k: quote === '"' ? 'str' : 'char', v: body, line: at, start, end: k });
        i = k;
        continue;
      }
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] ?? ''))) {
      NUM.lastIndex = i;
      const m = NUM.exec(src);
      const len = m?.[0].length ?? 1;
      out.push({ k: 'num', v: src.slice(i, i + len), line: at, start, end: i + len });
      i += len;
      continue;
    }
    if (/[A-Za-z_$]/.test(c) || c.charCodeAt(0) > 127) {
      let k = i + 1;
      while (k < n && (/[A-Za-z0-9_$]/.test(src[k] ?? '') || (src.charCodeAt(k) > 127 && !/\s/.test(src[k] ?? '')))) k++;
      out.push({ k: 'id', v: src.slice(i, k), line: at, start, end: k });
      i = k;
      continue;
    }
    const op = OPS3.find((o) => src.startsWith(o, i)) ?? OPS2.find((o) => src.startsWith(o, i)) ?? (OPS1.includes(c) ? c : null);
    if (op === null) throw new CppSyntaxError(`Unexpected character "${c}"`, at);
    out.push({ k: 'op', v: op, line: at, start, end: i + op.length });
    i += op.length;
  }
  out.push({ k: 'eof', v: '', line, start: n, end: n });
  return out;
}

// ---------------------------------------------------------------------------------------------
// Syntax tree

interface TypeRef {
  /** As written, normalised spacing: `std::vector<std::unique_ptr<Shape>>`, `const Shape&`. */
  readonly text: string;
  /** The named type without qualifier or arguments: `std::map<K, V>` → 'map'. */
  readonly simple: string;
  /** The qualifier: `std::map` → 'std'. */
  readonly qual: string;
  readonly args: ReadonlyArray<TypeRef>;
  readonly ptr: number;
  readonly ref: boolean;
  readonly builtin: boolean;
}

type Expr =
  | { readonly k: 'name'; readonly line: number; readonly name: string; readonly qual: string | null }
  | { readonly k: 'this'; readonly line: number }
  | { readonly k: 'lit'; readonly line: number; readonly lit: 'str' | 'num' | 'char' | 'bool' | 'null'; readonly value: string }
  | { readonly k: 'get'; readonly line: number; readonly obj: Expr; readonly name: string; readonly arrow: boolean }
  /** `f(x)`, `ns::f<T>(x)`, `o.m(x)`; a call of any other expression has name '()' and obj the callee. */
  | { readonly k: 'call'; readonly line: number; readonly obj: Expr | null; readonly name: string; readonly qual: string | null; readonly targs: ReadonlyArray<TypeRef> | null; readonly args: ReadonlyArray<Expr>; readonly callee: boolean }
  | { readonly k: 'new'; readonly line: number; readonly type: TypeRef; readonly args: ReadonlyArray<Expr> }
  /** `X{…}` or `std::vector<int>{…}`: construction with braces. */
  | { readonly k: 'construct'; readonly line: number; readonly type: TypeRef; readonly args: ReadonlyArray<Expr> }
  | { readonly k: 'init'; readonly line: number; readonly items: ReadonlyArray<Expr> }
  | { readonly k: 'index'; readonly line: number; readonly obj: Expr; readonly index: Expr }
  | { readonly k: 'assign'; readonly line: number; readonly op: string; readonly left: Expr; readonly right: Expr }
  | { readonly k: 'binary'; readonly line: number; readonly op: string; readonly left: Expr; readonly right: Expr }
  | { readonly k: 'unary'; readonly line: number; readonly op: string; readonly expr: Expr }
  | { readonly k: 'cond'; readonly line: number; readonly test: Expr; readonly then: Expr; readonly else: Expr }
  | { readonly k: 'lambda'; readonly line: number; readonly params: ReadonlyArray<Param>; readonly body: Stmt }
  | { readonly k: 'cast'; readonly line: number; readonly type: TypeRef; readonly expr: Expr; readonly how: string }
  | { readonly k: 'typeid'; readonly line: number; readonly arg: Expr | null }
  | { readonly k: 'delete'; readonly line: number; readonly expr: Expr };

type CallExpr = Extract<Expr, { k: 'call' }>;
type LambdaExpr = Extract<Expr, { k: 'lambda' }>;

interface Param {
  readonly name: string;
  readonly type: TypeRef | null;
}

interface LocalVar {
  readonly name: string;
  readonly line: number;
  /** `= expr`, or null. */
  readonly init: Expr | null;
  /** Direct initialisation `x(…)` / `x{…}`: the arguments, or null. */
  readonly direct: ReadonlyArray<Expr> | null;
  readonly type: TypeRef | null;
}

type Stmt =
  | { readonly k: 'block'; readonly line: number; readonly stmts: ReadonlyArray<Stmt> }
  | { readonly k: 'local'; readonly line: number; readonly isStatic: boolean; readonly vars: ReadonlyArray<LocalVar> }
  | { readonly k: 'expr'; readonly line: number; readonly expr: Expr }
  | { readonly k: 'if'; readonly line: number; readonly init: Stmt | null; readonly test: Expr; readonly then: Stmt; readonly else: Stmt | null }
  | { readonly k: 'for'; readonly line: number; readonly init: ReadonlyArray<Stmt>; readonly test: Expr | null; readonly update: ReadonlyArray<Expr>; readonly body: Stmt }
  | { readonly k: 'foreach'; readonly line: number; readonly names: ReadonlyArray<string>; readonly type: TypeRef | null; readonly iter: Expr; readonly body: Stmt }
  | { readonly k: 'while'; readonly line: number; readonly test: Expr; readonly body: Stmt }
  | { readonly k: 'do'; readonly line: number; readonly test: Expr; readonly body: Stmt }
  | { readonly k: 'switch'; readonly line: number; readonly disc: Expr; readonly cases: ReadonlyArray<SwitchCase> }
  | { readonly k: 'return'; readonly line: number; readonly expr: Expr | null }
  | { readonly k: 'throw'; readonly line: number; readonly expr: Expr | null }
  | { readonly k: 'break'; readonly line: number }
  | { readonly k: 'continue'; readonly line: number }
  | { readonly k: 'try'; readonly line: number; readonly block: Stmt; readonly catches: ReadonlyArray<Stmt> }
  | { readonly k: 'class'; readonly line: number }
  | { readonly k: 'empty'; readonly line: number };

interface SwitchCase {
  readonly line: number;
  readonly labels: ReadonlyArray<Expr>;
  readonly body: ReadonlyArray<Stmt>;
}

interface MemInit {
  readonly name: string;
  readonly line: number;
  readonly args: ReadonlyArray<Expr>;
}

interface FieldDecl {
  readonly name: string;
  readonly line: number;
  readonly type: TypeRef;
  readonly isStatic: boolean;
  readonly isPrivate: boolean;
  init: Expr | null;
  /** `T f{…}` / `T f(…)` in the class, or null. */
  direct: ReadonlyArray<Expr> | null;
  readonly array: boolean;
}

interface MethodDecl {
  readonly name: string;
  readonly line: number;
  readonly kind: 'method' | 'constructor';
  readonly isStatic: boolean;
  readonly isPrivate: boolean;
  readonly pure: boolean;
  params: ReadonlyArray<Param>;
  body: Stmt | null;
  inits: ReadonlyArray<MemInit>;
  defined: boolean;
}

interface ClassDecl {
  readonly name: string;
  readonly line: number;
  readonly bases: TypeRef[];
  readonly fields: FieldDecl[];
  readonly methods: MethodDecl[];
  readonly nested: ClassDecl[];
}

/** An out-of-class definition: `R C::m(…) { … }`, `C::C(…) : … { … }`, or a free function. */
interface FuncDef {
  readonly qual: ReadonlyArray<string>;
  readonly name: string;
  readonly line: number;
  readonly kind: 'method' | 'constructor';
  readonly params: ReadonlyArray<Param>;
  readonly body: Stmt;
  readonly inits: ReadonlyArray<MemInit>;
}

interface GlobalVar {
  readonly qual: ReadonlyArray<string>;
  readonly name: string;
  readonly line: number;
  readonly type: TypeRef;
  readonly init: Expr | null;
  readonly direct: ReadonlyArray<Expr> | null;
}

interface Unit {
  classes: ClassDecl[];
  funcs: FuncDef[];
  globals: GlobalVar[];
  aliases: Map<string, TypeRef>;
  enums: Map<string, string[]>;
}

// ---------------------------------------------------------------------------------------------
// Parser

const KEYWORDS = new Set(
  'alignas alignof and asm auto bool break case catch char char8_t char16_t char32_t class const consteval constexpr constinit const_cast continue co_await co_return co_yield decltype default delete do double dynamic_cast else enum explicit export extern false float for friend goto if inline int long mutable namespace new noexcept not nullptr operator or private protected public register reinterpret_cast requires return short signed sizeof static static_assert static_cast struct switch template this thread_local throw true try typedef typeid typename union unsigned using virtual void volatile wchar_t while'.split(
    ' ',
  ),
);
const BUILTIN = new Set(['void', 'bool', 'char', 'char8_t', 'char16_t', 'char32_t', 'wchar_t', 'short', 'int', 'long', 'float', 'double', 'signed', 'unsigned', 'auto']);
const SPECS = new Set(['static', 'virtual', 'inline', 'explicit', 'constexpr', 'consteval', 'constinit', 'mutable', 'extern', 'thread_local', 'register', 'friend']);
const PREC: Readonly<Record<string, number>> = {
  '||': 1,
  '&&': 2,
  '|': 3,
  '^': 4,
  '&': 5,
  '==': 6,
  '!=': 6,
  '<': 7,
  '>': 7,
  '<=': 7,
  '>=': 7,
  '<=>': 7,
  '<<': 8,
  '>>': 8,
  '+': 9,
  '-': 9,
  '*': 10,
  '/': 10,
  '%': 10,
};
const ASSIGN_OPS = new Set(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=']);
const CASTS = new Set(['static_cast', 'dynamic_cast', 'reinterpret_cast', 'const_cast']);

const mkType = (text: string, simple: string, qual: string, args: TypeRef[], ptr: number, ref: boolean, builtin: boolean): TypeRef => ({ text, simple, qual, args, ptr, ref, builtin });

class Parser {
  private i = 0;
  readonly unit: Unit = { classes: [], funcs: [], globals: [], aliases: new Map(), enums: new Map() };

  constructor(private readonly toks: ReadonlyArray<Tok>) {}

  private peek(o = 0): Tok {
    return this.toks[Math.min(this.i + o, this.toks.length - 1)] ?? { k: 'eof', v: '', line: 0, start: 0, end: 0 };
  }
  private next(): Tok {
    const t = this.peek();
    if (t.k !== 'eof') this.i++;
    return t;
  }
  private is(v: string, o = 0): boolean {
    const t = this.peek(o);
    return (t.k === 'op' || t.k === 'id') && t.v === v;
  }
  private isId(o = 0): boolean {
    const t = this.peek(o);
    return t.k === 'id' && !KEYWORDS.has(t.v);
  }
  private eat(v: string): boolean {
    if (!this.is(v)) return false;
    this.next();
    return true;
  }
  private fail(msg: string): never {
    const t = this.peek();
    throw new CppSyntaxError(`${msg}, but found ${t.k === 'eof' ? 'the end of the file' : `"${t.v}"`}`, t.line);
  }
  private expect(v: string): Tok {
    if (!this.is(v)) this.fail(`Expected "${v}"`);
    return this.next();
  }
  private ident(): string {
    if (!this.isId()) this.fail('Expected a name');
    return this.next().v;
  }
  private attempt<T>(fn: () => T): T | null {
    const save = this.i;
    try {
      return fn();
    } catch (e) {
      if (!(e instanceof CppSyntaxError)) throw e;
      this.i = save;
      return null;
    }
  }
  private touching(o: number): boolean {
    return this.peek(o).end === this.peek(o + 1).start;
  }
  private skipBalanced(open: string, close: string): void {
    this.expect(open);
    let depth = 1;
    while (depth > 0) {
      const t = this.next();
      if (t.k === 'eof') this.fail(`Expected "${close}"`);
      if (t.k === 'op' && t.v === open) depth++;
      if (t.k === 'op' && t.v === close) depth--;
    }
  }
  /** Skips to the `;` that ends a declaration, over balanced brackets. */
  private skipToSemi(): void {
    let depth = 0;
    for (;;) {
      const t = this.next();
      if (t.k === 'eof') this.fail('Expected ";"');
      if (t.k === 'op' && (t.v === '(' || t.v === '{' || t.v === '[')) depth++;
      if (t.k === 'op' && (t.v === ')' || t.v === '}' || t.v === ']')) depth--;
      if (depth <= 0 && t.k === 'op' && t.v === ';') return;
    }
  }
  private skipAttributes(): void {
    for (;;) {
      if (this.is('[') && this.is('[', 1)) {
        this.next();
        this.skipBalanced('[', ']');
        this.expect(']');
        continue;
      }
      if (this.is('alignas') && this.is('(', 1)) {
        this.next();
        this.skipBalanced('(', ')');
        continue;
      }
      return;
    }
  }
  private skipTemplateParams(): void {
    this.expect('<');
    let depth = 1;
    let paren = 0;
    while (depth > 0) {
      const t = this.next();
      if (t.k === 'eof') this.fail('Expected ">"');
      if (t.v === '(') paren++;
      if (t.v === ')') paren--;
      if (paren === 0 && t.v === '<') depth++;
      if (paren === 0 && t.v === '>') depth--;
    }
  }

  // --- types ---

  /** A type: cv, builtin words or a qualified name with arguments, then `*`, `&`, `&&`, cv. */
  type(): TypeRef {
    let isConst = false;
    for (;;) {
      if (this.eat('const') || this.eat('volatile') || this.eat('typename')) {
        isConst = true;
        continue;
      }
      if (this.is('struct') || this.is('class') || this.is('enum') || this.is('union')) {
        if (this.isId(1)) {
          this.next();
          continue;
        }
      }
      break;
    }
    let base: TypeRef;
    const t = this.peek();
    if (t.k === 'id' && BUILTIN.has(t.v)) {
      const words: string[] = [];
      while (this.peek().k === 'id' && BUILTIN.has(this.peek().v)) words.push(this.next().v);
      const text = words.join(' ');
      base = mkType(text, text, '', [], 0, false, true);
    } else if (this.is('decltype')) {
      this.next();
      this.skipBalanced('(', ')');
      base = mkType('decltype(…)', 'decltype', '', [], 0, false, true);
    } else {
      const segs: string[] = [];
      let args: TypeRef[] = [];
      let text = '';
      if (this.eat('::')) text = '::';
      for (;;) {
        const name = this.ident();
        args = this.is('<') ? this.templateArgs() : [];
        segs.push(name);
        text += name + (args.length > 0 || this.lastEmptyArgs ? `<${args.map((a) => a.text).join(', ')}>` : '');
        this.lastEmptyArgs = false;
        if (this.is('::') && (this.isId(1) || this.is('template', 1))) {
          this.next();
          this.eat('template');
          text += '::';
          continue;
        }
        break;
      }
      base = mkType(text, segs[segs.length - 1] ?? '', segs.slice(0, -1).join('::'), args, 0, false, false);
    }
    let text = (isConst ? 'const ' : '') + base.text;
    let ptr = 0;
    let ref = false;
    for (;;) {
      if (this.eat('const') || this.eat('volatile')) {
        text += ' const';
        continue;
      }
      if (this.is('*')) {
        this.next();
        ptr++;
        text += '*';
        continue;
      }
      if (this.is('&') || this.is('&&')) {
        text += this.next().v;
        ref = true;
        continue;
      }
      break;
    }
    return { ...base, text, ptr, ref };
  }

  private lastEmptyArgs = false;

  /** `<…>`: each argument a type (a function type allowed) or a constant expression. */
  private templateArgs(): TypeRef[] {
    this.expect('<');
    const out: TypeRef[] = [];
    if (this.eat('>')) {
      this.lastEmptyArgs = true;
      return out;
    }
    do {
      const ty = this.attempt(() => {
        const ty = this.type();
        let text = ty.text;
        if (this.is('(')) {
          // A function type: `long long(const string&)`.
          const ps = this.params();
          text += `(${ps.map((p) => p.type?.text ?? '').join(', ')})`;
        }
        this.eat('...');
        if (!this.is(',') && !this.is('>')) this.fail('Expected "," or ">"');
        return { ...ty, text };
      });
      if (ty !== null) {
        out.push(ty);
        continue;
      }
      // A constant expression: up to the next top-level `,` or `>`.
      const from = this.peek();
      let depth = 0;
      let text = '';
      for (;;) {
        const t = this.peek();
        if (t.k === 'eof' || (depth === 0 && (t.v === ',' || t.v === '>'))) break;
        if (t.k === 'op' && (t.v === ';' || t.v === '{' || t.v === '}')) this.fail('Expected ">"');
        if (t.v === '(' || t.v === '[') depth++;
        if (t.v === ')' || t.v === ']') {
          depth--;
          if (depth < 0) this.fail('Expected ">"');
        }
        text += t.v;
        this.next();
      }
      if (text === '') this.fail('Expected a template argument');
      out.push(mkType(text, text, '', [], 0, false, from.k === 'num'));
    } while (this.eat(','));
    this.expect('>');
    return out;
  }

  // --- declarations ---

  translationUnit(): Unit {
    this.declarations(null, []);
    if (this.peek().k !== 'eof') this.fail('Expected a declaration');
    return this.unit;
  }

  /** Declarations at namespace scope until `}` or the end. */
  private declarations(owner: null, ns: string[]): void {
    while (this.peek().k !== 'eof' && !this.is('}')) this.declaration(owner, ns);
  }

  private declaration(_owner: null, ns: string[]): void {
    this.skipAttributes();
    if (this.eat(';')) return;
    if (this.is('namespace')) {
      this.next();
      const names: string[] = [];
      while (this.isId()) {
        names.push(this.next().v);
        if (!this.eat('::')) break;
      }
      if (this.eat('=')) {
        this.skipToSemi();
        return;
      }
      this.expect('{');
      this.declarations(null, [...ns, ...names]);
      this.expect('}');
      return;
    }
    if (this.is('extern') && this.peek(1).k === 'str') {
      this.next();
      this.next();
      if (this.eat('{')) {
        this.declarations(null, ns);
        this.expect('}');
      }
      return;
    }
    if (this.is('template')) {
      this.next();
      if (this.is('<')) this.skipTemplateParams();
      this.declaration(null, ns);
      return;
    }
    if (this.is('using') || this.is('typedef')) {
      this.aliasDecl(this.unit.aliases);
      return;
    }
    if (this.is('static_assert')) {
      this.skipToSemi();
      return;
    }
    const line = this.peek().line;
    const specs = this.specifiers();
    if (this.typeDeclStart()) {
      const declared = this.typeDecl(null);
      if (declared !== null) this.unit.classes.push(declared);
      this.trailingDeclarators(declared?.name ?? null, line);
      return;
    }
    // Out-of-class constructor or destructor: `A::B::C(…)`, `C::~C(…)`.
    const ctor = this.attempt(() => {
      const segs: string[] = [this.ident()];
      if (this.is('<')) this.templateArgs();
      while (this.eat('::')) {
        if (this.eat('~')) {
          segs.push(`~${this.ident()}`);
          break;
        }
        segs.push(this.ident());
        if (this.is('<') && !this.is('(', 1)) this.templateArgs();
      }
      const last = segs[segs.length - 1] ?? '';
      const owner = segs[segs.length - 2];
      if (owner === undefined || !(last === owner || last === `~${owner}`) || !this.is('(')) this.fail('Not a constructor');
      return segs;
    });
    if (ctor !== null) {
      const name = ctor[ctor.length - 1] ?? '';
      const params = this.params();
      this.functionSuffix();
      const inits = this.memInits();
      if (this.eat('=')) {
        this.next();
        this.expect(';');
        return;
      }
      if (!this.is('{')) {
        this.expect(';');
        return;
      }
      const body = this.block();
      if (!name.startsWith('~')) this.unit.funcs.push({ qual: ctor.slice(0, -1), name: 'constructor', line, kind: 'constructor', params, body, inits });
      return;
    }
    if (this.is('operator')) {
      // A conversion operator defined at namespace scope: skipped.
      this.skipFunctionOrDecl();
      return;
    }
    const type = this.type();
    this.declaratorList(type, specs, line, ns);
  }

  private skipFunctionOrDecl(): void {
    let depth = 0;
    for (;;) {
      const t = this.next();
      if (t.k === 'eof') this.fail('Expected ";" or "}"');
      if (t.v === '(') depth++;
      if (t.v === ')') depth--;
      if (depth === 0 && t.v === ';') return;
      if (depth === 0 && t.v === '{') {
        this.i--;
        this.skipBalanced('{', '}');
        return;
      }
    }
  }

  /** Declarators at namespace scope after a type: functions, out-of-class methods, variables. */
  private declaratorList(type: TypeRef, specs: ReadonlySet<string>, line: number, _ns: string[]): void {
    for (let first = true; ; first = false) {
      let t = type;
      if (!first) {
        let ptr = 0;
        while (this.is('*') || this.is('&') || this.is('&&') || this.is('const')) if (this.next().v === '*') ptr++;
        t = { ...type, ptr };
      }
      const segs: string[] = [];
      if (this.is('operator')) {
        segs.push(this.operatorName());
      } else {
        if (this.eat('(')) {
          // A function pointer declarator: skipped.
          this.i--;
          this.skipToSemi();
          return;
        }
        segs.push(this.ident());
        while (this.is('::') || this.is('<')) {
          if (this.is('<')) {
            this.templateArgs();
            continue;
          }
          this.next();
          if (this.is('operator')) segs.push(this.operatorName());
          else segs.push(this.ident());
        }
      }
      const name = segs[segs.length - 1] ?? '';
      const qual = segs.slice(0, -1);
      if (this.is('(')) {
        const params = this.attempt(() => {
          const p = this.params();
          if (!(this.is('{') || this.is(';') || this.is('const') || this.is('noexcept') || this.is('->') || this.is('override') || this.is('final') || this.is('=') || this.is('&') || this.is('&&') || this.is('requires') || this.is('volatile'))) this.fail('Not a function');
          return p;
        });
        if (params !== null) {
          this.functionSuffix();
          if (this.eat('=')) {
            this.next();
            this.expect(';');
            return;
          }
          if (this.eat(';')) return;
          const body = this.block();
          if (!name.startsWith('operator')) this.unit.funcs.push({ qual, name, line, kind: 'method', params, body, inits: [] });
          return;
        }
      }
      // A variable.
      while (this.is('[')) this.skipBalanced('[', ']');
      let init: Expr | null = null;
      let direct: Expr[] | null = null;
      if (this.eat('=')) init = this.initializer();
      else if (this.is('{')) direct = this.braceItems();
      else if (this.is('(')) direct = this.args();
      if (!specs.has('extern') || init !== null) this.unit.globals.push({ qual, name, line, type: t, init, direct });
      if (this.eat(',')) continue;
      this.expect(';');
      return;
    }
  }

  private operatorName(): string {
    this.expect('operator');
    if (this.is('(') && this.is(')', 1)) {
      this.next();
      this.next();
      return 'operator()';
    }
    if (this.is('[') && this.is(']', 1)) {
      this.next();
      this.next();
      return 'operator[]';
    }
    if (this.is('new') || this.is('delete')) return `operator ${this.next().v}`;
    const t = this.peek();
    if (t.k === 'op') {
      let v = this.next().v;
      // `>`, `>=`, `>>`, `>>=` are split into `>` tokens.
      while (v.startsWith('>') && (this.is('>') || this.is('=')) && this.peek().start === this.peek(-1).end) v += this.next().v;
      return `operator${v}`;
    }
    if (t.k === 'str') {
      this.next();
      return `operator""${this.ident()}`;
    }
    // A conversion operator: `operator bool`.
    return `operator ${this.type().text}`;
  }

  /** `using X = T;`, `typedef T X;`, `using ns::name;`, `using namespace ns;`. */
  private aliasDecl(into: Map<string, TypeRef>): void {
    if (this.eat('typedef')) {
      const t = this.attempt(() => {
        const ty = this.type();
        const name = this.ident();
        this.expect(';');
        return { ty, name };
      });
      if (t !== null) into.set(t.name, t.ty);
      else this.skipToSemi();
      return;
    }
    this.expect('using');
    if (this.isId() && this.is('=', 1)) {
      const name = this.next().v;
      this.next();
      const ty = this.attempt(() => {
        const ty = this.type();
        if (this.is('(')) this.params();
        this.expect(';');
        return ty;
      });
      if (ty !== null) into.set(name, ty);
      else this.skipToSemi();
      return;
    }
    this.skipToSemi();
  }

  private specifiers(): Set<string> {
    const out = new Set<string>();
    for (;;) {
      this.skipAttributes();
      const t = this.peek();
      if (t.k === 'id' && SPECS.has(t.v)) {
        out.add(t.v);
        this.next();
        continue;
      }
      return out;
    }
  }

  private typeDeclStart(): boolean {
    if (this.is('enum')) return true;
    if (!(this.is('class') || this.is('struct') || this.is('union'))) return false;
    // `class X {`, `class X : …`, `class X final`, `class X;`, `struct {`, `class X<…> {`.
    let o = 1;
    while (this.is('[', o) && this.is('[', o + 1)) {
      let depth = 0;
      for (; ; o++) {
        const t = this.peek(o);
        if (t.k === 'eof') return false;
        if (t.v === '[') depth++;
        if (t.v === ']') depth--;
        if (depth === 0) break;
      }
      o++;
    }
    if (this.is('{', o)) return true;
    if (!this.isId(o)) return false;
    const after = this.peek(o + 1);
    return after.v === '{' || after.v === ':' || after.v === ';' || after.v === 'final' || after.v === '<';
  }

  /** A class, struct, union or enum declaration up to and including its `}` (or `;`). */
  private typeDecl(outer: ClassDecl | null): ClassDecl | null {
    const line = this.peek().line;
    const kw = this.next().v;
    if (kw === 'enum') {
      this.eat('class') || this.eat('struct');
      this.skipAttributes();
      const name = this.isId() ? this.next().v : '';
      if (this.eat(':')) this.type();
      if (this.is('{')) {
        this.next();
        const values: string[] = [];
        while (!this.eat('}')) {
          this.skipAttributes();
          values.push(this.ident());
          if (this.eat('=')) this.ternary();
          if (!this.eat(',')) {
            this.expect('}');
            break;
          }
        }
        this.unit.enums.set(name, values);
      }
      return null;
    }
    this.skipAttributes();
    const name = this.isId() ? this.next().v : '';
    if (this.is('<')) {
      // An explicit specialisation: not one of the learner's classes.
      this.templateArgs();
      if (this.eat(':')) while (!this.is('{')) this.next();
      if (this.is('{')) this.skipBalanced('{', '}');
      return null;
    }
    this.eat('final');
    const c: ClassDecl = { name, line, bases: [], fields: [], methods: [], nested: [] };
    if (this.eat(':')) {
      do {
        for (;;) {
          if (this.eat('virtual') || this.eat('public') || this.eat('protected') || this.eat('private')) continue;
          break;
        }
        c.bases.push(this.type());
        this.eat('...');
      } while (this.eat(','));
    }
    if (!this.is('{')) return null; // a forward declaration
    this.classBody(c, kw === 'class' ? 'private' : 'public');
    if (outer !== null) outer.nested.push(c);
    return name === '' ? null : c;
  }

  /** After `}` of a class at namespace scope: `} x, *y;` or `};`. */
  private trailingDeclarators(name: string | null, line: number): void {
    if (this.eat(';')) return;
    const type = mkType(name ?? '?', name ?? '?', '', [], 0, false, name === null);
    this.declaratorList(type, new Set(), line, []);
  }

  private classBody(c: ClassDecl, initial: 'public' | 'private'): void {
    let access: string = initial;
    this.expect('{');
    const aliases = new Map<string, TypeRef>();
    while (!this.eat('}')) {
      if (this.peek().k === 'eof') this.fail('Expected "}" to close the class');
      this.skipAttributes();
      if (this.eat(';')) continue;
      if ((this.is('public') || this.is('private') || this.is('protected')) && this.is(':', 1)) {
        access = this.next().v;
        this.next();
        continue;
      }
      if (this.is('template')) {
        this.next();
        if (this.is('<')) this.skipTemplateParams();
        continue;
      }
      if (this.is('using') || this.is('typedef')) {
        this.aliasDecl(aliases);
        continue;
      }
      if (this.is('static_assert')) {
        this.skipToSemi();
        continue;
      }
      if (this.is('friend')) {
        this.skipFunctionOrDecl();
        continue;
      }
      this.member(c, access === 'private');
    }
    for (const [k, v] of aliases) if (!this.unit.aliases.has(k)) this.unit.aliases.set(k, v);
    // `struct X { … } x;` inside a class declares a field; plain `};` ends it.
  }

  private member(c: ClassDecl, isPrivate: boolean): void {
    const line = this.peek().line;
    const specs = this.specifiers();
    if (this.typeDeclStart()) {
      const startLine = this.peek().line;
      const n = this.typeDecl(c);
      if (this.eat(';')) return;
      // Declarators after a nested type: fields of that type.
      const type = mkType(n?.name ?? '?', n?.name ?? '?', '', [], 0, false, n === null);
      this.fieldDeclarators(c, type, specs, startLine, isPrivate);
      return;
    }
    if (this.is('~') || (this.is(c.name) && this.is('::', 1) && this.is('~', 2))) {
      this.skipFunctionOrDecl();
      return;
    }
    const isStatic = specs.has('static');
    if (this.is(c.name) && this.is('(', 1)) {
      this.next();
      const params = this.params();
      this.functionSuffix();
      const inits = this.memInits();
      if (this.eat('=')) {
        const what = this.next().v;
        this.expect(';');
        if (what === 'delete') return;
        c.methods.push({ name: 'constructor', line, kind: 'constructor', isStatic: false, isPrivate, pure: false, params, body: null, inits: [], defined: true });
        return;
      }
      const body = this.is('{') ? this.block() : (this.expect(';'), null);
      c.methods.push({ name: 'constructor', line, kind: 'constructor', isStatic: false, isPrivate, pure: false, params, body, inits, defined: body !== null });
      return;
    }
    let name: string;
    let type: TypeRef | null = null;
    if (this.is('operator')) name = this.operatorName();
    else {
      type = this.type();
      if (this.is('operator')) name = this.operatorName();
      else if (this.is('(') && type.ptr === 0 && !type.ref) {
        this.fail('Expected a member name');
      } else {
        if (!this.isId()) {
          // `int : 3;` an unnamed bit-field, or something unexpected.
          this.skipToSemi();
          return;
        }
        name = this.next().v;
      }
    }
    if (this.is('(')) {
      const params = this.attempt(() => this.params());
      if (params !== null) {
        this.functionSuffix();
        let pure = false;
        let body: Stmt | null = null;
        if (this.eat('=')) {
          const what = this.next().v;
          this.expect(';');
          if (what === 'delete') return;
          pure = what === '0';
          if (what === 'default') return;
        } else if (this.is('{')) body = this.block();
        else this.expect(';');
        c.methods.push({ name, line, kind: 'method', isStatic, isPrivate, pure, params, body, inits: [], defined: body !== null || pure });
        return;
      }
    }
    if (type === null) this.fail('Expected a member');
    this.fieldDeclarators(c, type, specs, line, isPrivate, name);
  }

  private fieldDeclarators(c: ClassDecl, type: TypeRef, specs: ReadonlySet<string>, line: number, isPrivate: boolean, firstName?: string): void {
    let name = firstName;
    let fline = line;
    let t = type;
    for (;;) {
      if (name === undefined) {
        let ptr = 0;
        while (this.is('*') || this.is('&') || this.is('&&') || this.is('const')) if (this.next().v === '*') ptr++;
        t = { ...type, ptr };
        fline = this.peek().line;
        name = this.ident();
      }
      let array = false;
      while (this.is('[')) {
        this.skipBalanced('[', ']');
        array = true;
      }
      if (this.eat(':')) this.ternary(); // a bit-field width
      let init: Expr | null = null;
      let direct: Expr[] | null = null;
      if (this.eat('=')) init = this.initializer();
      else if (this.is('{')) direct = this.braceItems();
      c.fields.push({ name, line: fline, type: t, isStatic: specs.has('static'), isPrivate, init, direct, array });
      name = undefined;
      if (this.eat(',')) continue;
      this.expect(';');
      return;
    }
  }

  /** After a parameter list: cv, ref-qualifiers, noexcept, override, final, trailing return. */
  private functionSuffix(): void {
    for (;;) {
      if (this.eat('const') || this.eat('volatile') || this.eat('&') || this.eat('&&') || this.eat('override') || this.eat('final')) continue;
      if (this.eat('noexcept') || this.eat('throw')) {
        if (this.is('(')) this.skipBalanced('(', ')');
        continue;
      }
      if (this.eat('->')) {
        this.type();
        continue;
      }
      if (this.eat('requires')) {
        while (!this.is('{') && !this.is(';') && !this.is('=')) this.next();
        continue;
      }
      if (this.is('[') && this.is('[', 1)) {
        this.skipAttributes();
        continue;
      }
      return;
    }
  }

  /** `: base(…), member{…}` before a constructor body. */
  private memInits(): MemInit[] {
    const out: MemInit[] = [];
    if (!this.eat(':')) return out;
    do {
      const line = this.peek().line;
      let name = this.ident();
      while (this.is('::') || this.is('<')) {
        if (this.is('<')) this.templateArgs();
        else {
          this.next();
          name = this.ident();
        }
      }
      const args = this.is('{') ? this.braceItems() : this.args();
      this.eat('...');
      out.push({ name, line, args });
    } while (this.eat(','));
    return out;
  }

  private params(): Param[] {
    this.expect('(');
    const out: Param[] = [];
    if (this.eat(')')) return out;
    if (this.is('void') && this.is(')', 1)) {
      this.next();
      this.next();
      return out;
    }
    do {
      if (this.eat('...')) break;
      this.skipAttributes();
      this.specifiers();
      const type = this.type();
      this.eat('...');
      let name = '';
      if (this.isId()) name = this.next().v;
      else if (this.is('(') && (this.is('*', 1) || this.is('&', 1))) {
        // `void (*fp)(int)`
        this.next();
        this.next();
        if (this.isId()) name = this.next().v;
        this.expect(')');
        this.skipBalanced('(', ')');
      }
      while (this.is('[')) this.skipBalanced('[', ']');
      if (this.eat('=')) this.initializer();
      out.push({ name, type });
    } while (this.eat(','));
    this.expect(')');
    return out;
  }

  // --- statements ---

  block(): Stmt {
    const line = this.expect('{').line;
    const stmts: Stmt[] = [];
    while (!this.eat('}')) {
      if (this.peek().k === 'eof') this.fail('Expected "}" to close the block');
      stmts.push(this.statement());
    }
    return { k: 'block', line, stmts };
  }

  private statement(): Stmt {
    this.skipAttributes();
    const t = this.peek();
    const line = t.line;
    if (this.is('{')) return this.block();
    if (this.eat(';')) return { k: 'empty', line };
    if (t.k === 'id') {
      switch (t.v) {
        case 'if': {
          this.next();
          this.eat('constexpr');
          this.eat('!');
          this.expect('(');
          const { init, test } = this.condition();
          this.expect(')');
          const then = this.statement();
          const otherwise = this.eat('else') ? this.statement() : null;
          return { k: 'if', line, init, test, then, else: otherwise };
        }
        case 'while': {
          this.next();
          this.expect('(');
          const { test } = this.condition();
          this.expect(')');
          return { k: 'while', line, test, body: this.statement() };
        }
        case 'do': {
          this.next();
          const body = this.statement();
          this.expect('while');
          this.expect('(');
          const test = this.expr();
          this.expect(')');
          this.expect(';');
          return { k: 'do', line, test, body };
        }
        case 'for':
          return this.forStatement();
        case 'switch':
          return this.switchStatement();
        case 'return': {
          this.next();
          const expr = this.is(';') ? null : this.is('{') ? this.initList() : this.expr();
          this.expect(';');
          return { k: 'return', line, expr };
        }
        case 'co_return': {
          this.next();
          const expr = this.is(';') ? null : this.expr();
          this.expect(';');
          return { k: 'return', line, expr };
        }
        case 'throw': {
          this.next();
          const expr = this.is(';') ? null : this.expr();
          this.expect(';');
          return { k: 'throw', line, expr };
        }
        case 'break':
          this.next();
          this.expect(';');
          return { k: 'break', line };
        case 'continue':
          this.next();
          this.expect(';');
          return { k: 'continue', line };
        case 'goto':
          this.skipToSemi();
          return { k: 'empty', line };
        case 'try': {
          this.next();
          const block = this.block();
          const catches: Stmt[] = [];
          while (this.eat('catch')) {
            this.skipBalanced('(', ')');
            catches.push(this.block());
          }
          return { k: 'try', line, block, catches };
        }
        case 'using':
        case 'typedef':
          this.aliasDecl(this.unit.aliases);
          return { k: 'empty', line };
        case 'static_assert':
          this.skipToSemi();
          return { k: 'empty', line };
        default:
          break;
      }
      if (this.isId() && this.is(':', 1)) {
        this.next();
        this.next();
        return this.statement();
      }
    }
    if (this.typeDeclStart()) {
      // A local class: read and kept like a nested one, under its own name.
      const c = this.typeDecl(null);
      if (c !== null) this.unit.classes.push(c);
      if (!this.eat(';')) {
        const type = mkType(c?.name ?? '?', c?.name ?? '?', '', [], 0, false, c === null);
        const vars = this.localVars(type, line);
        this.expect(';');
        return { k: 'local', line, isStatic: false, vars };
      }
      return { k: 'class', line };
    }
    const local = this.localDecl();
    if (local !== null) {
      this.expect(';');
      return local;
    }
    const expr = this.expr();
    this.expect(';');
    return { k: 'expr', line, expr };
  }

  /** `if (init; cond)`, `if (T x = e)`, `while (cond)`. */
  private condition(): { init: Stmt | null; test: Expr } {
    const line = this.peek().line;
    let init: Stmt | null = null;
    const decl = this.localDecl();
    if (decl !== null) {
      if (this.eat(';')) init = decl;
      else {
        // A declaration as the condition: its value is tested.
        const v = decl.vars[0];
        return { init: decl, test: v?.init ?? { k: 'name', line, name: v?.name ?? '', qual: null } };
      }
    } else {
      const e = this.attempt(() => {
        const x = this.expr();
        this.expect(';');
        return x;
      });
      if (e !== null) init = { k: 'expr', line, expr: e };
    }
    if (init !== null && this.localDecl !== undefined) {
      const d = this.localDecl();
      if (d !== null) {
        const v = d.vars[0];
        return { init: { k: 'block', line, stmts: [init, d] }, test: v?.init ?? { k: 'name', line, name: v?.name ?? '', qual: null } };
      }
    }
    return { init, test: this.expr() };
  }

  /** `T a = …, *b;` without the `;`, or null (nothing consumed) when the tokens are not one. */
  private localDecl(): Extract<Stmt, { k: 'local' }> | null {
    const save = this.i;
    const line = this.peek().line;
    const r = this.attempt(() => {
      const specs = this.specifiers();
      const type = this.type();
      const startsName = this.isId() || (this.is('[') && type.simple === 'auto');
      if (!startsName) this.fail('Not a declaration');
      if (this.isId()) {
        const after = this.peek(1);
        if (!['=', ';', ',', '(', '{', '[', ':'].includes(after.v) || after.k === 'str') this.fail('Not a declaration');
      }
      const vars = this.localVars(type, line);
      if (!(this.is(';') || this.is(':') || this.is(')'))) this.fail('Not a declaration');
      return { k: 'local' as const, line, isStatic: specs.has('static'), vars };
    });
    if (r === null) this.i = save;
    return r;
  }

  private localVars(type: TypeRef, _line: number): LocalVar[] {
    const vars: LocalVar[] = [];
    let first = true;
    do {
      let t = type;
      if (!first) {
        let ptr = 0;
        while (this.is('*') || this.is('&') || this.is('&&') || this.is('const')) if (this.next().v === '*') ptr++;
        t = { ...type, ptr };
      }
      first = false;
      const vline = this.peek().line;
      if (this.is('[')) {
        // Structured binding: `auto [a, b] = …`.
        this.next();
        const names: string[] = [];
        do names.push(this.ident());
        while (this.eat(','));
        this.expect(']');
        const init = this.eat('=') ? this.initializer() : this.is('{') ? this.initList() : null;
        for (const n of names) vars.push({ name: n, line: vline, init: n === names[names.length - 1] ? init : null, direct: null, type: null });
        continue;
      }
      const name = this.ident();
      while (this.is('[')) this.skipBalanced('[', ']');
      let init: Expr | null = null;
      let direct: Expr[] | null = null;
      if (this.eat('=')) init = this.initializer();
      else if (this.is('{')) direct = this.braceItems();
      else if (this.is('(')) direct = this.args();
      vars.push({ name, line: vline, init, direct, type: t });
    } while (this.eat(','));
    return vars;
  }

  private forStatement(): Stmt {
    const line = this.next().line;
    this.expect('(');
    const each = this.attempt(() => {
      this.specifiers();
      const type = this.type();
      let names: string[];
      if (this.eat('[')) {
        names = [];
        do names.push(this.ident());
        while (this.eat(','));
        this.expect(']');
      } else names = [this.ident()];
      this.expect(':');
      return { names, type };
    });
    if (each !== null) {
      const iter = this.is('{') ? this.initList() : this.expr();
      this.expect(')');
      return { k: 'foreach', line, names: each.names, type: each.names.length === 1 ? each.type : null, iter, body: this.statement() };
    }
    const init: Stmt[] = [];
    if (!this.is(';')) {
      const local = this.localDecl();
      if (local !== null) init.push(local);
      else {
        const l = this.peek().line;
        init.push({ k: 'expr', line: l, expr: this.expr() });
        while (this.eat(',')) init.push({ k: 'expr', line: l, expr: this.expr() });
      }
    }
    this.expect(';');
    const test = this.is(';') ? null : this.expr();
    this.expect(';');
    const update: Expr[] = [];
    if (!this.is(')')) {
      update.push(this.expr());
      while (this.eat(',')) update.push(this.expr());
    }
    this.expect(')');
    return { k: 'for', line, init, test, update, body: this.statement() };
  }

  private switchStatement(): Stmt {
    const line = this.next().line;
    this.expect('(');
    const { test: disc } = this.condition();
    this.expect(')');
    this.expect('{');
    const cases: SwitchCase[] = [];
    while (!this.eat('}')) {
      const cl = this.peek().line;
      const labels: Expr[] = [];
      if (this.eat('default')) this.expect(':');
      else {
        this.expect('case');
        labels.push(this.ternary());
        this.expect(':');
      }
      const body: Stmt[] = [];
      while (!this.is('case') && !this.is('default') && !this.is('}')) {
        if (this.peek().k === 'eof') this.fail('Expected "}" to close the switch');
        body.push(this.statement());
      }
      cases.push({ line: cl, labels, body });
    }
    return { k: 'switch', line, disc, cases };
  }

  // --- expressions ---

  private initializer(): Expr {
    return this.is('{') ? this.initList() : this.expr();
  }

  private initList(): Expr {
    const line = this.peek().line;
    return { k: 'init', line, items: this.braceItems() };
  }

  private braceItems(): Expr[] {
    this.expect('{');
    const items: Expr[] = [];
    while (!this.eat('}')) {
      if (this.is('.') && this.isId(1)) {
        // A designated initialiser `.x = 1`.
        this.next();
        this.next();
        this.expect('=');
      }
      items.push(this.initializer());
      this.eat('...');
      if (!this.eat(',')) {
        this.expect('}');
        break;
      }
    }
    return items;
  }

  private args(): Expr[] {
    this.expect('(');
    const out: Expr[] = [];
    if (this.eat(')')) return out;
    do {
      out.push(this.initializer());
      this.eat('...');
    } while (this.eat(','));
    this.expect(')');
    return out;
  }

  expr(): Expr {
    const left = this.ternary();
    const op = this.assignOp();
    if (op === null) return left;
    for (let n = op.n; n > 0; n--) this.next();
    return { k: 'assign', line: left.line, op: op.op, left, right: this.is('{') ? this.initList() : this.expr() };
  }

  private assignOp(): { op: string; n: number } | null {
    const t = this.peek();
    if (t.k === 'op' && ASSIGN_OPS.has(t.v)) return { op: t.v, n: 1 };
    if (this.is('>') && this.touching(0) && this.is('>', 1) && this.touching(1) && this.is('=', 2)) return { op: '>>=', n: 3 };
    return null;
  }

  private ternary(): Expr {
    const test = this.binary(1);
    if (!this.eat('?')) return test;
    const then = this.expr();
    this.expect(':');
    const otherwise = this.is('throw') ? (this.next(), this.ternary()) : this.ternary();
    // `a ? b : c = d` is rare; assignment inside the else branch is parsed by expr() callers.
    const elseExpr = this.assignOp() !== null ? this.finishAssign(otherwise) : otherwise;
    return { k: 'cond', line: test.line, test, then, else: elseExpr };
  }

  private finishAssign(left: Expr): Expr {
    const op = this.assignOp();
    if (op === null) return left;
    for (let n = op.n; n > 0; n--) this.next();
    return { k: 'assign', line: left.line, op: op.op, left, right: this.expr() };
  }

  private binaryOp(): { op: string; n: number } | null {
    const t = this.peek();
    if (t.k === 'id' && (t.v === 'and' || t.v === 'or')) return { op: t.v === 'and' ? '&&' : '||', n: 1 };
    if (t.k !== 'op') return null;
    if (t.v === '>') {
      if (this.touching(0) && this.is('=', 1)) return { op: '>=', n: 2 };
      if (this.touching(0) && this.is('>', 1)) {
        if (this.touching(1) && this.is('=', 2)) return null;
        return { op: '>>', n: 2 };
      }
      return { op: '>', n: 1 };
    }
    return PREC[t.v] !== undefined ? { op: t.v, n: 1 } : null;
  }

  private binary(min: number): Expr {
    let left = this.unary();
    for (;;) {
      const op = this.binaryOp();
      const prec = op === null ? undefined : PREC[op.op];
      if (op === null || prec === undefined || prec < min) return left;
      for (let n = op.n; n > 0; n--) this.next();
      const right = this.binary(prec + 1);
      left = { k: 'binary', line: left.line, op: op.op, left, right };
    }
  }

  private startsOperand(): boolean {
    const t = this.peek();
    if (t.k === 'num' || t.k === 'str' || t.k === 'char') return true;
    if (t.k === 'id') return true;
    return t.k === 'op' && (t.v === '!' || t.v === '~' || t.v === '*' || t.v === '&' || t.v === '[');
  }

  private unary(): Expr {
    const t = this.peek();
    if (t.k === 'op' && ['++', '--', '+', '-', '!', '~', '*', '&', '&&'].includes(t.v)) {
      this.next();
      return { k: 'unary', line: t.line, op: t.v, expr: this.unary() };
    }
    if (t.k === 'id' && t.v === 'not') {
      this.next();
      return { k: 'unary', line: t.line, op: '!', expr: this.unary() };
    }
    if (t.k === 'id' && (t.v === 'sizeof' || t.v === 'alignof')) {
      this.next();
      this.eat('...');
      if (this.is('(')) this.skipBalanced('(', ')');
      else this.unary();
      return { k: 'lit', line: t.line, lit: 'num', value: '0' };
    }
    if (t.k === 'id' && t.v === 'delete') {
      this.next();
      if (this.is('[')) {
        this.next();
        this.expect(']');
      }
      return { k: 'delete', line: t.line, expr: this.unary() };
    }
    if (t.k === 'id' && t.v === 'new') return this.postfix(this.creator());
    if (t.k === 'id' && (t.v === 'co_await' || t.v === 'throw')) {
      this.next();
      return this.unary();
    }
    if (this.is('(')) {
      const cast = this.attempt(() => {
        this.next();
        const type = this.type();
        this.expect(')');
        if (!type.builtin && type.ptr === 0 && !this.startsOperand()) this.fail('Not a cast');
        if (!type.builtin && type.ptr === 0 && this.peek().k === 'op' && this.peek().v !== '!' && this.peek().v !== '~') this.fail('Not a cast');
        const expr = this.unary();
        return { k: 'cast' as const, line: t.line, type, expr, how: 'c' };
      });
      if (cast !== null) return cast;
    }
    return this.postfix(this.primary());
  }

  private creator(): Expr {
    const line = this.expect('new').line;
    if (this.is('(')) this.skipBalanced('(', ')'); // placement
    const type = this.is('(') ? (this.next(), this.type()) : this.newType();
    if (this.is(')')) this.next();
    if (this.is('[')) {
      while (this.is('[')) this.skipBalanced('[', ']');
      const args = this.is('{') ? this.braceItems() : [];
      return { k: 'new', line, type: { ...type, text: `${type.text}[]` }, args };
    }
    const args = this.is('(') ? this.args() : this.is('{') ? this.braceItems() : [];
    return { k: 'new', line, type, args };
  }

  /** A type after `new`, without pointer suffixes taken from a following `*`. */
  private newType(): TypeRef {
    const save = this.i;
    const t = this.type();
    if (t.ptr > 0 && !this.is('(') && !this.is('{') && !this.is('[')) return t;
    if (t.ptr === 0) return t;
    this.i = save;
    return this.type();
  }

  private primary(): Expr {
    const t = this.peek();
    const line = t.line;
    if (t.k === 'num') return this.next(), { k: 'lit', line, lit: 'num', value: t.v };
    if (t.k === 'str') {
      this.next();
      let value = t.v;
      while (this.peek().k === 'str') value += this.next().v;
      return { k: 'lit', line, lit: 'str', value };
    }
    if (t.k === 'char') return this.next(), { k: 'lit', line, lit: 'char', value: t.v };
    if (this.is('[')) return this.lambda();
    if (this.is('{')) return this.initList();
    if (this.eat('(')) {
      const e = this.expr();
      // The comma operator: keep the last value.
      let last = e;
      while (this.eat(',')) last = this.expr();
      this.expect(')');
      return last;
    }
    if (t.k === 'id') {
      switch (t.v) {
        case 'true':
        case 'false':
          this.next();
          return { k: 'lit', line, lit: 'bool', value: t.v };
        case 'nullptr':
        case 'NULL':
          this.next();
          return { k: 'lit', line, lit: 'null', value: 'nullptr' };
        case 'this':
          this.next();
          return { k: 'this', line };
        case 'typeid': {
          this.next();
          this.expect('(');
          const arg = this.attempt(() => {
            const x = this.expr();
            if (!this.is(')')) this.fail('Expected ")"');
            return x;
          });
          if (arg === null) this.type();
          this.expect(')');
          return { k: 'typeid', line, arg };
        }
        default:
          break;
      }
      if (CASTS.has(t.v) && this.is('<', 1)) {
        this.next();
        this.expect('<');
        const type = this.type();
        this.expect('>');
        this.expect('(');
        const expr = this.expr();
        this.expect(')');
        return { k: 'cast', line, type, expr, how: t.v };
      }
      if (BUILTIN.has(t.v) && t.v !== 'auto') {
        const type = this.type();
        const args = this.is('{') ? this.braceItems() : this.args();
        return { k: 'cast', line, type, expr: args[0] ?? { k: 'lit', line, lit: 'num', value: '0' }, how: 'functional' };
      }
      if (t.v === 'typename') this.next();
    }
    if (t.k === 'id' || this.is('::')) return this.idExpr();
    return this.fail('Expected an expression');
  }

  /** A possibly qualified name, with template arguments when a call, braces or `::` follows. */
  private idExpr(): Expr {
    const line = this.peek().line;
    const segs: string[] = [];
    const lead = this.eat('::');
    let targs: TypeRef[] | null = null;
    let typeText = lead ? '::' : '';
    for (;;) {
      this.eat('template');
      if (this.is('operator')) {
        segs.push(this.operatorName());
        break;
      }
      if (this.is('~') && this.isId(1)) {
        this.next();
        segs.push(`~${this.next().v}`);
        break;
      }
      const name = this.ident();
      segs.push(name);
      targs = null;
      if (this.is('<')) {
        const save = this.i;
        const ta = this.attempt(() => {
          const a = this.templateArgs();
          if (!(this.is('(') || this.is('{') || this.is('::') || this.is(')') || this.is(',') || this.is(';') || this.is('>'))) this.fail('Not template arguments');
          return a;
        });
        if (ta === null) this.i = save;
        else targs = ta;
      }
      typeText += name + (targs !== null ? `<${targs.map((a) => a.text).join(', ')}>` : '');
      if (this.is('::') && (this.isId(1) || this.is('template', 1) || this.is('operator', 1) || this.is('~', 1))) {
        this.next();
        typeText += '::';
        continue;
      }
      break;
    }
    const name = segs[segs.length - 1] ?? '';
    const qual = segs.length > 1 ? segs.slice(0, -1).join('::') : lead ? '' : null;
    if (this.is('(')) return { k: 'call', line, obj: null, name, qual, targs, args: this.args(), callee: false };
    if (this.is('{')) {
      const type = mkType(typeText, name, qual ?? '', targs ?? [], 0, false, false);
      return { k: 'construct', line, type, args: this.braceItems() };
    }
    return { k: 'name', line, name, qual };
  }

  private lambda(): LambdaExpr {
    const line = this.peek().line;
    this.skipBalanced('[', ']');
    if (this.is('<')) this.skipTemplateParams();
    const params = this.is('(') ? this.params() : [];
    for (;;) {
      if (this.eat('mutable') || this.eat('constexpr') || this.eat('consteval') || this.eat('static')) continue;
      if (this.eat('noexcept')) {
        if (this.is('(')) this.skipBalanced('(', ')');
        continue;
      }
      if (this.eat('->')) {
        this.type();
        continue;
      }
      break;
    }
    return { k: 'lambda', line, params, body: this.block() };
  }

  private postfix(start: Expr): Expr {
    let e = start;
    for (;;) {
      if (this.is('.') || this.is('->')) {
        const arrow = this.next().v === '->';
        this.eat('template');
        if (this.is('~')) {
          this.next();
          this.ident();
          this.args();
          continue;
        }
        const name = this.is('operator') ? this.operatorName() : this.ident();
        let targs: TypeRef[] | null = null;
        if (this.is('<')) targs = this.attempt(() => {
          const a = this.templateArgs();
          if (!this.is('(')) this.fail('Not template arguments');
          return a;
        });
        e = this.is('(') ? { k: 'call', line: e.line, obj: arrow ? { k: 'unary', line: e.line, op: '->', expr: e } : e, name, qual: null, targs, args: this.args(), callee: false } : { k: 'get', line: e.line, obj: e, name, arrow };
        if (e.k === 'call' && arrow && e.obj?.k === 'unary') e = { ...e, obj: e.obj.expr, qual: '->' };
        continue;
      }
      if (this.is('[') && !this.is('[', 1)) {
        this.next();
        const index = this.is('{') ? this.initList() : this.expr();
        this.expect(']');
        e = { k: 'index', line: e.line, obj: e, index };
        continue;
      }
      if (this.is('(')) {
        e = { k: 'call', line: e.line, obj: e, name: '()', qual: null, targs: null, args: this.args(), callee: true };
        continue;
      }
      if (this.is('++') || this.is('--')) {
        e = { k: 'unary', line: e.line, op: this.next().v, expr: e };
        continue;
      }
      return e;
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Facts

type Call = NonNullable<CodeMethod['calls']>[number];

type Bind =
  | { readonly k: 'param'; readonly type: string | null }
  | { readonly k: 'local'; readonly type: string | null }
  | { readonly k: 'each'; readonly field: string; readonly stops: boolean; readonly pair: boolean }
  | { readonly k: 'alias'; readonly via: 'field' | 'lookup' | 'iter'; readonly field: string };

interface Ctx {
  readonly guarded: boolean;
  readonly returned: boolean;
  readonly env: Map<string, Bind>;
}

const COLLECT = new Set(['push_back', 'emplace_back', 'push_front', 'emplace_front', 'insert', 'push', 'emplace', 'insert_or_assign', 'try_emplace', 'emplace_hint', 'add']);
const FILL = COLLECT;
/** std algorithms that hand each item of a range to a callback; the ones that can stop early. */
const ALGOS = new Set(['for_each', 'find_if', 'find_if_not', 'any_of', 'all_of', 'none_of', 'count_if', 'remove_if', 'transform', 'copy_if', 'accumulate', 'partition', 'stable_partition', 'erase_if']);
const STOPS = new Set(['find_if', 'find_if_not', 'any_of', 'all_of', 'none_of']);
const SMART = new Set(['unique_ptr', 'shared_ptr', 'weak_ptr']);
const MAKERS = new Set(['make_unique', 'make_shared']);

const isCaps = (s: string): boolean => /^[A-Z][A-Z0-9_]*$/.test(s);

interface Types {
  readonly known: ReadonlySet<string>;
  readonly aliases: ReadonlyMap<string, TypeRef>;
  readonly enums: ReadonlyMap<string, ReadonlyArray<string>>;
}

/** What a declared type refers to: aliases expanded, cv/ref/pointers/smart pointers stripped. */
function referent(t: TypeRef, ty: Types, depth = 0): TypeRef {
  let cur = t;
  for (let n = 0; n < 8; n++) {
    const alias = cur.qual === '' && cur.args.length === 0 ? ty.aliases.get(cur.simple) : undefined;
    if (alias !== undefined && depth < 8) {
      cur = { ...alias, ptr: alias.ptr + cur.ptr };
      continue;
    }
    if (SMART.has(cur.simple) && (cur.qual === 'std' || cur.qual === '') && cur.args[0] !== undefined) {
      cur = cur.args[0];
      continue;
    }
    break;
  }
  return cur;
}

/** A declared type as `declaredType` reports it (see the header). */
function declared(t: TypeRef | null, ty: Types): string | null {
  if (t === null) return null;
  const r = referent(t, ty);
  if (r.simple === 'auto' || r.simple === 'decltype') return null;
  if (r.args.length === 0 && !r.builtin) return r.simple;
  return r.text.replace(/^const /, '').replace(/( const|[*&]+)+$/, '');
}

/** The class a type holds by value (not through a pointer or reference), when it is a learner class. */
function valueClass(t: TypeRef, ty: Types): string | null {
  let cur = t;
  for (let n = 0; n < 8; n++) {
    const alias = cur.qual === '' && cur.args.length === 0 ? ty.aliases.get(cur.simple) : undefined;
    if (alias === undefined) break;
    cur = { ...alias, ptr: alias.ptr + cur.ptr, ref: alias.ref || cur.ref };
  }
  if (cur.ptr > 0 || cur.ref || cur.args.length > 0) return null;
  return ty.known.has(cur.simple) ? cur.simple : null;
}

interface ClassFacts {
  readonly decl: ClassDecl;
  readonly instanceFields: ReadonlySet<string>;
  readonly staticFields: ReadonlySet<string>;
  readonly fieldTypes: ReadonlyMap<string, TypeRef>;
  /** Methods of the class and its learner bases: bare calls to these are self calls. */
  readonly methodNames: ReadonlySet<string>;
  readonly ancestors: ReadonlySet<string>;
  readonly getters: ReadonlyMap<string, string>;
}

interface Facts {
  params: string[];
  throwsOnly: boolean;
  calls: Call[];
  creates: Array<{ name: string; line: number; returned: boolean }>;
  stores: Array<{ field: string; param: string; line: number }>;
  builds: Array<{ field: string; classes: string[]; line: number }>;
  follows: Array<{ field: string; line: number }>;
  writes: Set<string>;
  paramWrites: Array<{ param: string; field: string; line: number }>;
  collects: Array<{ field: string; param: string; line: number; onThis: boolean }>;
  typeChecks: Array<{ line: number; text: string }>;
  fieldsUsed: Set<string>;
  newOf: Map<string, string>;
}

const emptyFacts = (): Facts => ({
  params: [],
  throwsOnly: false,
  calls: [],
  creates: [],
  stores: [],
  builds: [],
  follows: [],
  writes: new Set(),
  paramWrites: [],
  collects: [],
  typeChecks: [],
  fieldsUsed: new Set(),
  newOf: new Map(),
});

function visit(root: Stmt | Expr | null, fn: (n: Stmt | Expr) => void): void {
  if (root === null) return;
  fn(root);
  for (const k of children(root)) visit(k, fn);
}

function children(n: Stmt | Expr): Array<Stmt | Expr> {
  switch (n.k) {
    case 'block':
      return [...n.stmts];
    case 'local':
      return n.vars.flatMap((v) => [...(v.init === null ? [] : [v.init]), ...(v.direct ?? [])]);
    case 'expr':
      return [n.expr];
    case 'if':
      return [...(n.init === null ? [] : [n.init]), n.test, n.then, ...(n.else === null ? [] : [n.else])];
    case 'for':
      return [...n.init, ...(n.test === null ? [] : [n.test]), ...n.update, n.body];
    case 'foreach':
      return [n.iter, n.body];
    case 'while':
    case 'do':
      return [n.test, n.body];
    case 'switch':
      return [n.disc, ...n.cases.flatMap((c) => [...c.labels, ...c.body])];
    case 'return':
    case 'throw':
      return n.expr === null ? [] : [n.expr];
    case 'try':
      return [n.block, ...n.catches];
    case 'get':
      return [n.obj];
    case 'call':
      return [...(n.obj === null ? [] : [n.obj]), ...n.args];
    case 'new':
    case 'construct':
      return [...n.args];
    case 'init':
      return [...n.items];
    case 'index':
      return [n.obj, n.index];
    case 'assign':
    case 'binary':
      return [n.left, n.right];
    case 'unary':
    case 'cast':
    case 'delete':
      return [n.expr];
    case 'cond':
      return [n.test, n.then, n.else];
    case 'lambda':
      return [n.body];
    case 'typeid':
      return n.arg === null ? [] : [n.arg];
    default:
      return [];
  }
}

/** Names assigned anywhere in a body: such a local is not an alias. */
function reassigned(root: Stmt | Expr | null): Set<string> {
  const out = new Set<string>();
  visit(root, (n) => {
    if (n.k === 'assign' && n.left.k === 'name') out.add(n.left.name);
    if (n.k === 'unary' && (n.op === '++' || n.op === '--') && n.expr.k === 'name') out.add(n.expr.name);
  });
  return out;
}

const isRefuse = (e: Expr): boolean => e.k === 'call' && e.obj === null && e.name === 'refuse' && (e.qual === 'odyssey' || e.qual === null);
const isExit = (s: Stmt): boolean => s.k === 'return' || s.k === 'throw' || (s.k === 'expr' && isRefuse(s.expr));

/** Drops wrappers that leave the same object: `*x`, `x.get()`, `std::move(x)`, `(T&)x`, `&x`. */
function unwrap(e: Expr): Expr {
  if (e.k === 'unary' && (e.op === '*' || e.op === '&')) return unwrap(e.expr);
  if (e.k === 'call' && !e.callee && e.name === 'get' && e.args.length === 0 && e.obj !== null) return unwrap(e.obj);
  if (e.k === 'call' && e.obj === null && (e.name === 'move' || e.name === 'ref' || e.name === 'cref') && (e.qual === 'std' || e.qual === null) && e.args.length === 1 && e.args[0] !== undefined) return unwrap(e.args[0]);
  if (e.k === 'cast' && e.how !== 'dynamic') return unwrap(e.expr);
  return e;
}

/** The class a construction expression builds: `new X`, `make_unique<X>`, `X{…}`, `X(…)`. */
function constructed(e: Expr, known: ReadonlySet<string>, methodNames: ReadonlySet<string>): string | null {
  if (e.k === 'new') return known.has(e.type.simple) ? e.type.simple : null;
  if (e.k === 'construct') return known.has(e.type.simple) ? e.type.simple : null;
  if (e.k === 'call' && e.obj === null && MAKERS.has(e.name) && e.targs?.[0] !== undefined) return known.has(e.targs[0].simple) ? e.targs[0].simple : null;
  if (e.k === 'call' && e.obj === null && !e.callee && known.has(e.name) && (e.qual === null || e.qual === '') && !methodNames.has(e.name)) return e.name;
  return null;
}

type Setters = ReadonlyMap<string, ReadonlyArray<{ readonly field: string; readonly index: number }>> | null;

class MethodWalker {
  readonly f = emptyFacts();
  private readonly handled = new Set<LambdaExpr>();
  private readonly reassigned: Set<string>;

  constructor(
    private readonly cls: ClassFacts,
    private readonly ty: Types,
    body: Stmt | null,
    private readonly isStatic: boolean,
    private readonly setters: Setters = null,
  ) {
    this.reassigned = reassigned(body);
  }

  private get known(): ReadonlySet<string> {
    return this.ty.known;
  }

  private isField(name: string, env: ReadonlyMap<string, Bind>): boolean {
    return !env.has(name) && (this.cls.instanceFields.has(name) || this.cls.staticFields.has(name));
  }

  /** The field an expression is: `f`, `this->f`, `*f`, `f.get()`, `Own::s`, a field alias, a getter. */
  private field(e0: Expr, env: ReadonlyMap<string, Bind>): string | null {
    const e = unwrap(e0);
    if (e.k === 'name') {
      if (e.qual !== null) return e.qual === this.cls.decl.name && this.cls.staticFields.has(e.name) ? e.name : null;
      const b = env.get(e.name);
      if (b !== undefined) return b.k === 'alias' && b.via === 'field' ? b.field : null;
      return this.isField(e.name, env) && !(this.isStatic && this.cls.instanceFields.has(e.name)) ? e.name : null;
    }
    if (e.k === 'get' && e.obj.k === 'this' && !this.isStatic) return e.name;
    if (e.k === 'call' && !e.callee && e.args.length === 0 && (e.obj === null || e.obj.k === 'this') && e.qual !== '->' && !this.isStatic && (e.qual === null || e.obj !== null)) return this.cls.getters.get(e.name) ?? null;
    return null;
  }

  /** An item looked up in a held map: `f[k]`, `f.at(k)`, `f.get(k)`, `f.find(k)->second`, an alias. */
  private lookup(e0: Expr, env: ReadonlyMap<string, Bind>): string | null {
    const e = unwrap(e0);
    if (e.k === 'call' && !e.callee && (e.name === 'at' || e.name === 'get') && e.args.length === 1 && e.obj !== null) return this.container(this.field(e.obj, env));
    if (e.k === 'index') return this.container(this.field(e.obj, env));
    if (e.k === 'get' && e.name === 'second') {
      const it = this.iterOf(e.obj, env);
      if (it !== null) return it;
    }
    if (e.k === 'name' && e.qual === null) {
      const b = env.get(e.name);
      if (b?.k === 'alias' && b.via === 'lookup') return b.field;
      const picked = this.picked.get(e.name);
      if ((b?.k === 'local' || b === undefined) && picked !== undefined && picked !== null) return picked;
    }
    return null;
  }

  /** A field that holds a container (not one of the learner's classes, whose `at`/`get` are its own methods). */
  private container(f: string | null): string | null {
    if (f === null) return null;
    const t = this.cls.fieldTypes.get(f);
    return t !== undefined && this.known.has(referent(t, this.ty).simple) ? null : f;
  }

  /**
   * Locals assigned an item of a held collection inside a walk over it (`for (auto& s : f) if (…)
   * x = s.second.get();`): a lookup by key written as a search. null once assigned anything else.
   */
  private readonly picked = new Map<string, string | null>();

  /** An iterator into a held map: `f.find(k)` or a local bound to one. */
  private iterOf(e0: Expr, env: ReadonlyMap<string, Bind>): string | null {
    const e = e0.k === 'unary' && e0.op === '*' ? e0.expr : e0;
    if (e.k === 'call' && !e.callee && (e.name === 'find' || e.name === 'lower_bound' || e.name === 'upper_bound') && e.obj !== null) return this.field(e.obj, env);
    if (e.k === 'name' && e.qual === null) {
      const b = env.get(e.name);
      if (b?.k === 'alias' && b.via === 'iter') return b.field;
    }
    return null;
  }

  /** The held collection a range walks: `f`, `f.values`-like views, a copy of `f`. */
  private held(e0: Expr, env: ReadonlyMap<string, Bind>): string | null {
    const e = unwrap(e0);
    const direct = this.field(e, env);
    if (direct !== null) return direct;
    if (e.k === 'call' && !e.callee && e.obj === null && e.args.length === 1 && e.args[0] !== undefined && /^(vector|list|deque|set)$/.test(e.name)) return this.field(e.args[0], env);
    if (e.k === 'construct' && e.args.length === 1 && e.args[0] !== undefined && !this.known.has(e.type.simple)) return this.field(e.args[0], env);
    return null;
  }

  /** The learner classes constructed as items of a collection expression. */
  private made(e: Expr): string[] {
    const c = constructed(e, this.known, this.cls.methodNames);
    if (c !== null) return [c];
    if (e.k === 'init') return e.items.flatMap((a) => this.made(a));
    if (e.k === 'construct') return e.args.flatMap((a) => this.made(a));
    if (e.k === 'call' && !e.callee && e.obj === null && (e.name === 'make_pair' || e.name === 'pair' || e.name === 'move') && (e.qual === 'std' || e.qual === null)) return e.args.flatMap((a) => this.made(a));
    if (e.k === 'cast') return this.made(e.expr);
    return [];
  }

  private addBuild(field: string, classes: string[], line: number): void {
    if (classes.length === 0) return;
    const had = this.f.builds.find((b) => b.field === field);
    if (had !== undefined) had.classes.push(...classes);
    else this.f.builds.push({ field, classes: [...classes], line });
  }

  private typeField(e0: Expr, env: ReadonlyMap<string, Bind>): boolean {
    const e = unwrap(e0);
    if (e.k === 'get') return e.name === 'type' || e.name === 'kind';
    if (e.k === 'name' && e.qual === null) return (e.name === 'type' || e.name === 'kind') && this.isField(e.name, env);
    if (e.k === 'call' && !e.callee) return e.args.length === 0 && ['getType', 'getKind', 'type', 'kind'].includes(e.name) && e.obj !== null;
    return false;
  }

  private literal(e: Expr): boolean {
    if (e.k === 'lit') return e.lit === 'str' || e.lit === 'char';
    if (e.k === 'name') {
      if (e.qual !== null && e.qual !== '') {
        const q = e.qual.split('::').pop() ?? '';
        return this.ty.enums.get(q)?.includes(e.name) === true || isCaps(e.name);
      }
      return [...this.ty.enums.values()].some((v) => v.includes(e.name));
    }
    if (e.k === 'construct' || (e.k === 'call' && e.obj === null && e.qual === 'std' && e.name === 'string')) return e.args.length === 1 && e.args[0] !== undefined && this.literal(e.args[0]);
    return false;
  }

  walkBody(body: Stmt, params: ReadonlyArray<Param>): void {
    const env = new Map<string, Bind>(params.filter((p) => p.name !== '').map((p) => [p.name, { k: 'param', type: declared(p.type, this.ty) }]));
    this.stmt(body, { guarded: false, returned: false, env });
  }

  walkExpr(e: Expr, env: Map<string, Bind>): void {
    this.expr(e, { guarded: false, returned: false, env });
  }

  private declare(env: Map<string, Bind>, v: LocalVar, fromRange = false): void {
    let b: Bind = { k: 'local', type: fromRange ? null : declared(v.type, this.ty) };
    const init = v.init ?? (v.direct !== null && v.direct.length === 1 ? (v.direct[0] ?? null) : null);
    if (init !== null && !this.reassigned.has(v.name)) {
      const f = this.field(init, env);
      const it = f === null ? this.iterOf(init, env) : null;
      const l = f === null && it === null ? this.lookup(init, env) : null;
      if (f !== null) b = { k: 'alias', via: 'field', field: f };
      else if (it !== null) b = { k: 'alias', via: 'iter', field: it };
      else if (l !== null) b = { k: 'alias', via: 'lookup', field: l };
    }
    env.set(v.name, b);
  }

  private canStop(s: Stmt | Expr, depth = 0): boolean {
    if (s.k === 'return') return true;
    if (s.k === 'break') return depth === 0;
    if (s.k === 'lambda') return false;
    const inner = s.k === 'for' || s.k === 'foreach' || s.k === 'while' || s.k === 'do' || s.k === 'switch' ? depth + 1 : depth;
    return children(s).some((k) => this.canStop(k, inner));
  }

  /** `x = x->next` inside a loop: following a chain of objects. */
  private scanFollows(s: Stmt): void {
    visit(s, (n) => {
      if (n.k !== 'assign' || n.op !== '=' || n.left.k !== 'name') return;
      const r = unwrap(n.right);
      if (r.k === 'get' && unwrap(r.obj).k === 'name' && (unwrap(r.obj) as { name: string }).name === n.left.name) this.f.follows.push({ field: r.name, line: n.line });
    });
  }

  private earlyExit(s: Stmt): boolean {
    if (s.k !== 'if') return false;
    const exits = (b: Stmt | null): boolean => b !== null && (isExit(b) || (b.k === 'block' && b.stmts.some(isExit)));
    return exits(s.then) || exits(s.else);
  }

  private local(s: Extract<Stmt, { k: 'local' }>, ctx: Ctx, env: Map<string, Bind>): void {
    for (const v of s.vars) {
      if (v.init !== null) this.expr(v.init, { ...ctx, returned: false });
      for (const a of v.direct ?? []) this.expr(a, { ...ctx, returned: false });
      // A value of a learner class declared without `= expr` is constructed here.
      if (v.type !== null && v.init === null) {
        const c = valueClass(v.type, this.ty);
        if (c !== null) this.f.creates.push({ name: c, line: v.line, returned: false });
      }
      if (v.type !== null && v.init?.k === 'init') {
        const c = valueClass(v.type, this.ty);
        if (c !== null) this.f.creates.push({ name: c, line: v.line, returned: false });
      }
      this.declare(env, v);
    }
  }

  private stmt(s: Stmt, ctx: Ctx): void {
    const g = ctx.guarded;
    const base = { ...ctx, returned: false };
    switch (s.k) {
      case 'block': {
        const env = new Map(ctx.env);
        let after = false;
        for (const st of s.stmts) {
          const inner = { ...base, guarded: g || after, env };
          if (st.k === 'local') this.local(st, inner, env);
          else this.stmt(st, inner);
          if (this.earlyExit(st)) after = true;
        }
        return;
      }
      case 'local':
        this.local(s, base, new Map(ctx.env));
        return;
      case 'expr':
        this.expr(s.expr, base);
        return;
      case 'if': {
        const env = new Map(ctx.env);
        if (s.init !== null) {
          if (s.init.k === 'local') this.local(s.init, { ...base, env }, env);
          else if (s.init.k === 'block') for (const st of s.init.stmts) st.k === 'local' ? this.local(st, { ...base, env }, env) : this.stmt(st, { ...base, env });
          else this.stmt(s.init, { ...base, env });
        }
        const inner = { ...base, guarded: true, env };
        if (!(s.init !== null && s.init.k === 'local' && s.init.vars.some((v) => v.init === s.test))) this.expr(s.test, inner);
        this.stmt(s.then, inner);
        if (s.else !== null) this.stmt(s.else, inner);
        return;
      }
      case 'for': {
        const env = new Map(ctx.env);
        const inner = { ...base, guarded: true, env };
        for (const st of s.init) {
          if (st.k === 'local') {
            this.local(st, inner, env);
            for (const v of st.vars) env.set(v.name, { k: 'local', type: declared(v.type, this.ty) });
          } else this.stmt(st, inner);
        }
        if (s.test !== null) this.expr(s.test, inner);
        for (const e of s.update) this.expr(e, inner);
        this.stmt(s.body, inner);
        this.scanFollows(s);
        return;
      }
      case 'foreach': {
        this.expr(s.iter, { ...base, guarded: true });
        const coll = this.held(s.iter, ctx.env);
        const env = new Map(ctx.env);
        const stops = this.canStop(s.body);
        s.names.forEach((n, i) => {
          if (coll !== null && i === s.names.length - 1) env.set(n, { k: 'each', field: coll, stops, pair: false });
          else if (coll !== null && s.names.length === 1) env.set(n, { k: 'each', field: coll, stops, pair: true });
          else env.set(n, { k: 'local', type: s.names.length === 1 ? declared(s.type, this.ty) : null });
        });
        this.stmt(s.body, { ...base, guarded: true, env });
        this.scanFollows(s);
        return;
      }
      case 'while':
      case 'do':
        this.expr(s.test, { ...base, guarded: true });
        this.stmt(s.body, { ...base, guarded: true });
        this.scanFollows(s);
        return;
      case 'switch': {
        if (this.typeField(s.disc, ctx.env)) this.f.typeChecks.push({ line: s.line, text: 'switch on a type field' });
        this.expr(s.disc, base);
        const env = new Map(ctx.env);
        for (const c of s.cases) {
          const inner = { ...base, guarded: true, env };
          for (const l of c.labels) this.expr(l, inner);
          for (const st of c.body) {
            if (st.k === 'local') this.local(st, inner, env);
            else this.stmt(st, inner);
          }
        }
        return;
      }
      case 'return':
        if (s.expr !== null) this.expr(s.expr, { ...base, returned: true });
        return;
      case 'throw':
        if (s.expr !== null) this.expr(s.expr, base);
        return;
      case 'try':
        this.stmt(s.block, base);
        for (const c of s.catches) this.stmt(c, base);
        return;
      default:
        return;
    }
  }

  /** Lambdas handed the items of a held collection by a std algorithm. */
  private algo(c: CallExpr, ctx: Ctx): void {
    if (c.obj !== null || !ALGOS.has(c.name) || !(c.qual === 'std' || c.qual === 'std::ranges' || c.qual === 'ranges' || c.qual === null)) return;
    const first = c.args[0];
    if (first === undefined) return;
    let root: string | null = null;
    if (first.k === 'call' && !first.callee && /^c?r?begin$/.test(first.name)) root = first.obj !== null ? this.field(first.obj, ctx.env) : first.args[0] !== undefined ? this.field(first.args[0], ctx.env) : null;
    else root = this.field(first, ctx.env);
    if (root === null) return;
    const lam = [...c.args].reverse().find((a): a is LambdaExpr => a.k === 'lambda');
    if (lam === undefined || this.handled.has(lam)) return;
    const p = c.name === 'accumulate' ? lam.params[1] : lam.params[0];
    if (p === undefined || p.name === '') return;
    this.handled.add(lam);
    const env = new Map(ctx.env);
    for (const q of lam.params) env.set(q.name, { k: 'local', type: declared(q.type, this.ty) });
    env.set(p.name, { k: 'each', field: root, stops: STOPS.has(c.name), pair: false });
    this.stmt(lam.body, { guarded: true, returned: false, env });
  }

  private call(c: CallExpr, ctx: Ctx): void {
    const g = ctx.guarded;
    const env = ctx.env;
    this.algo(c, ctx);
    const obj = c.obj === null ? null : unwrap(c.obj);
    if (c.obj === null && !c.callee && this.setters !== null) {
      for (const st of this.setters.get(c.name) ?? []) {
        const a = c.args[st.index];
        const u = a === undefined ? null : unwrap(a);
        if (u?.k === 'name' && env.get(u.name)?.k === 'param') this.f.stores.push({ field: st.field, param: u.name, line: c.line });
      }
    }
    if (c.callee) {
      // `f(x)` on a field holding a callable, an item of a held collection, or a looked-up item.
      const callee = obj;
      if (callee === null) return;
      if (callee.k === 'name' && callee.qual === null) {
        const b = env.get(callee.name);
        if (b?.k === 'each') {
          this.f.calls.push({ via: 'each', field: b.field, method: '()', line: c.line, guarded: true, stops: b.stops });
          return;
        }
      }
      const f = this.field(callee, env);
      if (f !== null) {
        this.f.calls.push({ via: 'field', field: f, method: '()', line: c.line, guarded: g });
        return;
      }
      const looked = this.lookup(callee, env);
      if (looked !== null) this.f.calls.push({ via: 'lookup', field: looked, method: '()', line: c.line, guarded: g });
      return;
    }
    if (obj === null) {
      if (c.qual !== null && c.qual !== '') return; // `Base::m()`, `ns::f()`, `Own::s()`
      const b = env.get(c.name);
      if (b?.k === 'each') {
        this.f.calls.push({ via: 'each', field: b.field, method: '()', line: c.line, guarded: true, stops: b.stops });
        return;
      }
      if (b === undefined && (this.cls.instanceFields.has(c.name) || this.cls.staticFields.has(c.name))) {
        this.f.calls.push({ via: 'field', field: c.name, method: '()', line: c.line, guarded: g });
        return;
      }
      if (b === undefined && this.cls.methodNames.has(c.name) && !this.known.has(c.name)) this.f.calls.push({ via: 'self', field: '', method: c.name, line: c.line, guarded: g });
      return;
    }
    if (obj.k === 'this') {
      this.f.calls.push({ via: 'self', field: '', method: c.name, line: c.line, guarded: g });
      return;
    }
    // `p.second->m()` / `p.second.m()` on a pair item of a held map.
    if (obj.k === 'get' && (obj.name === 'second' || obj.name === 'first') && unwrap(obj.obj).k === 'name') {
      const pn = unwrap(obj.obj) as Extract<Expr, { k: 'name' }>;
      const b = env.get(pn.name);
      if (b?.k === 'each' && obj.name === 'second') {
        this.f.calls.push({ via: 'each', field: b.field, method: c.name, line: c.line, guarded: true, stops: b.stops });
        return;
      }
    }
    // `p.get()` only unwraps a smart pointer: not a call on what it holds.
    if (c.name === 'get' && c.args.length === 0) return;
    const f = this.field(obj, env);
    if (f !== null) {
      if (COLLECT.has(c.name))
        for (const a0 of c.args) {
          const a = unwrap(a0);
          if (a.k === 'name' && a.qual === null && env.get(a.name)?.k === 'param') this.f.collects.push({ field: f, param: a.name, line: c.line, onThis: true });
          if (a.k === 'init') for (const x0 of a.items) {
            const x = unwrap(x0);
            if (x.k === 'name' && x.qual === null && env.get(x.name)?.k === 'param') this.f.collects.push({ field: f, param: x.name, line: c.line, onThis: true });
          }
        }
      if (FILL.has(c.name)) this.addBuild(f, c.args.flatMap((a) => this.made(a)), c.line);
      if (c.name === 'reset' && c.args[0] !== undefined) this.assignTo(f, c.args[0], '=', c.line, env);
      this.f.calls.push({ via: 'field', field: f, method: c.name, line: c.line, guarded: g });
      return;
    }
    const b = obj.k === 'name' && obj.qual === null ? env.get(obj.name) : undefined;
    if (b?.k === 'each' && !b.pair) {
      this.f.calls.push({ via: 'each', field: b.field, method: c.name, line: c.line, guarded: true, stops: b.stops });
      return;
    }
    const looked = this.lookup(obj, env);
    if (looked !== null) this.f.calls.push({ via: 'lookup', field: looked, method: c.name, line: c.line, guarded: g });
    else if (obj.k === 'get' && unwrap(obj.obj).k !== 'this' && !this.isStaticRef(unwrap(obj.obj), env) && obj.name !== 'second' && obj.name !== 'first') this.f.calls.push({ via: 'member', field: obj.name, method: c.name, line: c.line, guarded: g });
    else if (obj.k === 'name' && obj.qual === null && (b?.k === 'param' || b?.k === 'local') && b.type !== null) this.f.calls.push({ via: 'typed', field: obj.name, method: c.name, line: c.line, guarded: g, declaredType: b.type });
    if (COLLECT.has(c.name) && obj.k === 'get' && unwrap(obj.obj).k !== 'this' && !this.isStaticRef(unwrap(obj.obj), env) && this.field(obj, env) === null)
      for (const a0 of c.args) {
        const a = unwrap(a0);
        if (a.k === 'name' && a.qual === null) this.f.collects.push({ field: obj.name, param: a.name, line: c.line, onThis: false });
      }
  }

  private isStaticRef(e: Expr, env: ReadonlyMap<string, Bind>): boolean {
    return e.k === 'name' && (e.qual !== null || (!env.has(e.name) && !this.cls.instanceFields.has(e.name) && !this.cls.staticFields.has(e.name) && /^[A-Z]/.test(e.name) && this.known.has(e.name)));
  }

  /** A field set to a value: writes, stores from a parameter, newOf, builds. */
  private assignTo(target: string, right: Expr, op: string, line: number, env: ReadonlyMap<string, Bind>): void {
    const instance = !this.cls.staticFields.has(target);
    if (instance) this.f.writes.add(target);
    if (op !== '=') return;
    const r = unwrap(right);
    if (instance && r.k === 'name' && r.qual === null && env.get(r.name)?.k === 'param') this.f.stores.push({ field: target, param: r.name, line });
    const made = constructed(right, this.known, this.cls.methodNames) ?? constructed(r, this.known, this.cls.methodNames);
    if (made === null) this.addBuild(target, this.made(right), line);
    if (made !== null && !this.f.newOf.has(target)) this.f.newOf.set(target, made);
  }

  private assign(a: Extract<Expr, { k: 'assign' }>, env: ReadonlyMap<string, Bind>): void {
    const l = a.left;
    let target: string | null = null;
    if (l.k === 'name' && l.qual === null && this.isField(l.name, env)) target = l.name;
    else if (l.k === 'name' && l.qual === this.cls.decl.name && this.cls.staticFields.has(l.name)) target = l.name;
    else if (l.k === 'get' && l.obj.k === 'this') target = l.name;
    if (target !== null) this.assignTo(target, a.right, a.op, a.line, env);
    // `f[k] = p`: a parameter stored into a held map.
    if (l.k === 'index' && a.op === '=') {
      const f = this.field(l.obj, env);
      const r = unwrap(a.right);
      if (f !== null) {
        if (r.k === 'name' && r.qual === null && env.get(r.name)?.k === 'param') this.f.collects.push({ field: f, param: r.name, line: a.line, onThis: true });
        this.addBuild(f, this.made(a.right), a.line);
      }
    }
    if (l.k === 'name' && l.qual === null && env.get(l.name)?.k === 'local' && a.op === '=') {
      const r = unwrap(a.right);
      const item = r.k === 'get' && r.name === 'second' ? unwrap(r.obj) : r;
      const b = item.k === 'name' && item.qual === null ? env.get(item.name) : undefined;
      const from = b?.k === 'each' ? b.field : null;
      if (!(r.k === 'lit' && r.lit === 'null')) {
        const had = this.picked.get(l.name);
        this.picked.set(l.name, from !== null && (had === undefined || had === from) ? from : null);
      }
    }
    if (l.k === 'get' && unwrap(l.obj).k === 'name') {
      const p = unwrap(l.obj) as Extract<Expr, { k: 'name' }>;
      if (p.qual === null && env.get(p.name)?.k === 'param') this.f.paramWrites.push({ param: p.name, field: l.name, line: a.line });
    }
  }

  private expr(e: Expr, ctx: Ctx): void {
    const env = ctx.env;
    const plain: Ctx = { ...ctx, returned: false };
    switch (e.k) {
      case 'name':
        if (e.qual === null && !env.has(e.name) && this.cls.instanceFields.has(e.name) && !this.isStatic) this.f.fieldsUsed.add(e.name);
        return;
      case 'get':
        if (e.obj.k === 'this') this.f.fieldsUsed.add(e.name);
        this.expr(e.obj, plain);
        return;
      case 'call': {
        this.call(e, ctx);
        const made = constructed(e, this.known, this.cls.methodNames);
        if (made !== null) this.f.creates.push({ name: made, line: e.line, returned: ctx.returned });
        if (e.obj !== null) this.expr(e.obj, plain);
        // Arguments of a smart-pointer or std::move wrapper keep the returned context.
        const pass = e.obj === null && !e.callee && made === null && e.args.length === 1 && (e.name === 'move' || SMART.has(e.name));
        for (const a of e.args) if (!(a.k === 'lambda' && this.handled.has(a))) this.expr(a, pass ? ctx : plain);
        return;
      }
      case 'new':
      case 'construct':
        if (this.known.has(e.type.simple)) this.f.creates.push({ name: e.type.simple, line: e.line, returned: ctx.returned });
        for (const a of e.args) this.expr(a, e.k === 'construct' && !this.known.has(e.type.simple) && e.args.length === 1 ? ctx : plain);
        return;
      case 'init':
        for (const a of e.items) this.expr(a, plain);
        return;
      case 'index':
        this.expr(e.obj, plain);
        this.expr(e.index, plain);
        return;
      case 'assign':
        this.assign(e, env);
        this.expr(e.left, plain);
        this.expr(e.right, plain);
        return;
      case 'binary': {
        if (e.op === '==' || e.op === '!=') {
          if ((this.typeField(e.left, env) && this.literal(e.right)) || (this.typeField(e.right, env) && this.literal(e.left))) this.f.typeChecks.push({ line: e.line, text: 'type field compared with a literal' });
          if (e.left.k === 'typeid' || e.right.k === 'typeid') this.f.typeChecks.push({ line: e.line, text: 'typeid comparison' });
        }
        const inner = e.op === '&&' || e.op === '||' ? { ...plain, guarded: true } : plain;
        this.expr(e.left, inner);
        this.expr(e.right, inner);
        return;
      }
      case 'unary':
        this.expr(e.expr, e.op === '*' || e.op === '&' ? ctx : plain);
        return;
      case 'cast':
        if (e.how === 'dynamic_cast') this.f.typeChecks.push({ line: e.line, text: `dynamic_cast to ${e.type.simple}` });
        this.expr(e.expr, ctx);
        return;
      case 'delete':
      case 'typeid':
        for (const k of children(e)) this.expr(k as Expr, plain);
        return;
      case 'cond': {
        const inner = { ...ctx, guarded: true };
        this.expr(e.test, { ...inner, returned: false });
        this.expr(e.then, inner);
        this.expr(e.else, inner);
        return;
      }
      case 'lambda': {
        const lenv = new Map(env);
        for (const p of e.params) if (p.name !== '') lenv.set(p.name, { k: 'local', type: declared(p.type, this.ty) });
        this.stmt(e.body, { ...plain, env: lenv });
        return;
      }
      default:
        return;
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Classes → CodeClass

const HARNESS = new Set(['odyssey.hpp', 'main.cpp']);

function allClasses(top: ReadonlyArray<ClassDecl>): ClassDecl[] {
  const out: ClassDecl[] = [];
  const add = (c: ClassDecl): void => {
    if (c.name !== '' && !out.includes(c)) out.push(c);
    for (const n of c.nested) add(n);
  };
  for (const c of top) add(c);
  return out;
}

function factsToMethod(name: string, line: number, kind: CodeMethod['kind'], isStatic: boolean, isPrivate: boolean, isAbstract: boolean, f: Facts): CodeMethod {
  return {
    name,
    line,
    kind,
    isStatic,
    isPrivate,
    ...(isAbstract ? { isAbstract: true } : {}),
    fieldsUsed: [...f.fieldsUsed].sort(),
    throwsOnly: f.throwsOnly,
    params: f.params,
    calls: f.calls,
    creates: f.creates,
    stores: f.stores,
    builds: f.builds,
    follows: f.follows,
    writes: [...f.writes].sort(),
    paramWrites: f.paramWrites,
    collects: f.collects,
    typeChecks: f.typeChecks,
  };
}

function mergeFacts(into: Facts, from: Facts): void {
  into.calls = [...from.calls, ...into.calls];
  into.creates = [...from.creates, ...into.creates];
  into.stores = [...from.stores, ...into.stores];
  const builds = from.builds.map((b) => ({ ...b, classes: [...b.classes] }));
  for (const b of into.builds) {
    const had = builds.find((x) => x.field === b.field);
    if (had !== undefined) had.classes.push(...b.classes);
    else builds.push(b);
  }
  into.builds = builds;
  into.follows = [...from.follows, ...into.follows];
  for (const w of from.writes) into.writes.add(w);
  into.paramWrites = [...from.paramWrites, ...into.paramWrites];
  into.collects = [...from.collects, ...into.collects];
  into.typeChecks = [...from.typeChecks, ...into.typeChecks];
  for (const u of from.fieldsUsed) into.fieldsUsed.add(u);
}

const hasWork = (f: Facts): boolean => f.creates.length > 0 || f.calls.length > 0 || f.builds.length > 0 || f.collects.length > 0;

/** A lambda whose body only returns a new object of a learner class. */
function makerOf(e: Expr, known: ReadonlySet<string>): string | null {
  if (e.k !== 'lambda' || e.body.k !== 'block' || e.body.stmts.length !== 1) return null;
  const r = e.body.stmts[0];
  if (r?.k !== 'return' || r.expr === null) return null;
  return constructed(r.expr, known, new Set()) ?? (r.expr.k === 'call' && r.expr.args.length === 1 && r.expr.args[0] !== undefined ? constructed(r.expr.args[0], known, new Set()) : null);
}

/** The maker values of a map initialiser `{{k, maker}, …}`. */
function tableMakers(e: Expr | null, direct: ReadonlyArray<Expr> | null, known: ReadonlySet<string>): string[] {
  const items = e?.k === 'init' ? e.items : e?.k === 'construct' ? e.args : (direct ?? []);
  const out: string[] = [];
  for (const it of items) {
    const pair = it.k === 'init' ? it.items : it.k === 'call' && (it.name === 'make_pair' || it.name === 'pair') ? it.args : it.k === 'construct' ? it.args : null;
    const v = pair?.[1];
    const m = v === undefined ? null : makerOf(v, known);
    if (m !== null) out.push(m);
  }
  return out;
}

/** Puts of makers into a named table: `t[k] = maker`, `t.emplace(k, maker)`, `t.insert({k, maker})`. */
function putMakers(root: Stmt | null, target: (e: Expr) => boolean, known: ReadonlySet<string>): Array<{ make: string; line: number }> {
  const out: Array<{ make: string; line: number }> = [];
  visit(root, (n) => {
    if (n.k === 'assign' && n.op === '=' && n.left.k === 'index' && target(n.left.obj)) {
      const m = makerOf(n.right, known);
      if (m !== null) out.push({ make: m, line: n.line });
    }
    if (n.k === 'call' && !n.callee && n.obj !== null && ['emplace', 'insert', 'try_emplace', 'insert_or_assign'].includes(n.name) && target(n.obj)) {
      const v = n.args.length >= 2 ? n.args[1] : n.args[0]?.k === 'init' ? n.args[0].items[1] : undefined;
      const m = v === undefined ? null : makerOf(v, known);
      if (m !== null) out.push({ make: m, line: n.line });
    }
  });
  return out;
}

/** Reads the learner's C++ files into language-neutral class facts. */
export function readCpp(files: ReadonlyArray<{ readonly name: string; readonly content: string }>): ReadCpp {
  const units: Array<{ file: string; unit: Unit }> = [];
  for (const file of files) {
    const base = file.name.split(/[\\/]/).pop() ?? file.name;
    if (HARNESS.has(base)) continue;
    try {
      units.push({ file: file.name, unit: new Parser(tokenize(file.content)).translationUnit() });
    } catch (e) {
      if (e instanceof CppSyntaxError) return { ok: false, message: e.message, file: file.name, line: e.line };
      throw e;
    }
  }
  const decls = units.flatMap((u) => allClasses(u.unit.classes).map((c) => ({ c, file: u.file })));
  const aliases = new Map<string, TypeRef>();
  const enums = new Map<string, string[]>();
  for (const u of units) {
    for (const [k, v] of u.unit.aliases) if (!aliases.has(k)) aliases.set(k, v);
    for (const [k, v] of u.unit.enums) enums.set(k, v);
  }
  // Out-of-class definitions attach to their class's declaration.
  const byName = new Map<string, ClassDecl>();
  for (const { c } of decls) if (!byName.has(c.name)) byName.set(c.name, c);
  const known = new Set(byName.keys());
  const ty: Types = { known, aliases, enums };
  const freeFuncs: Array<{ def: FuncDef; file: string }> = [];
  const globals: Array<{ g: GlobalVar; file: string }> = [];
  for (const u of units) {
    for (const def of u.unit.funcs) {
      const owner = def.qual.length > 0 ? byName.get(def.qual[def.qual.length - 1] ?? '') : undefined;
      if (owner === undefined) {
        if (def.qual.length === 0 || !known.has(def.qual[def.qual.length - 1] ?? '')) freeFuncs.push({ def, file: u.file });
        continue;
      }
      const cands = owner.methods.filter((m) => m.name === def.name && m.kind === def.kind && !m.defined);
      const m = cands.find((x) => x.params.length === def.params.length) ?? cands[0];
      if (m !== undefined) {
        m.params = def.params;
        m.body = def.body;
        m.inits = def.inits;
        m.defined = true;
      } else owner.methods.push({ name: def.name, line: def.line, kind: def.kind, isStatic: false, isPrivate: false, pure: false, params: def.params, body: def.body, inits: def.inits, defined: true });
    }
    for (const g of u.unit.globals) {
      const owner = g.qual.length > 0 ? byName.get(g.qual[g.qual.length - 1] ?? '') : undefined;
      if (owner !== undefined) {
        // A static data member's out-of-class definition: its initialiser belongs to the field.
        const f = owner.fields.find((x) => x.name === g.name);
        if (f !== undefined && f.init === null && f.direct === null) {
          f.init = g.init;
          f.direct = g.direct;
        }
        continue;
      }
      globals.push({ g, file: u.file });
    }
  }
  const fileOf: Record<string, string> = {};
  for (const { c, file } of decls) fileOf[c.name] ??= file;

  const isInterfaceDecl = (c: ClassDecl): boolean => {
    const ms = c.methods.filter((m) => m.kind === 'method');
    return ms.length > 0 && ms.every((m) => m.pure) && !c.fields.some((f) => !f.isStatic);
  };
  const learnerBases = (c: ClassDecl): ClassDecl[] => c.bases.map((b) => byName.get(b.simple)).filter((x): x is ClassDecl => x !== undefined);

  const facts = (c: ClassDecl): ClassFacts => {
    const instanceFields = new Set<string>();
    const staticFields = new Set<string>();
    const fieldTypes = new Map<string, TypeRef>();
    const methodNames = new Set<string>();
    const ancestors = new Set<string>();
    for (const f of c.fields) {
      (f.isStatic ? staticFields : instanceFields).add(f.name);
      fieldTypes.set(f.name, f.type);
    }
    for (const m of c.methods) if (m.kind === 'method') methodNames.add(m.name);
    const todo = learnerBases(c);
    while (todo.length > 0) {
      const p = todo.pop();
      if (p === undefined || ancestors.has(p.name) || p === c) continue;
      ancestors.add(p.name);
      for (const f of p.fields) {
        if (f.isPrivate || instanceFields.has(f.name) || staticFields.has(f.name)) continue;
        (f.isStatic ? staticFields : instanceFields).add(f.name);
        if (!fieldTypes.has(f.name)) fieldTypes.set(f.name, f.type);
      }
      for (const m of p.methods) if (m.kind === 'method') methodNames.add(m.name);
      todo.push(...learnerBases(p));
    }
    const getters = new Map<string, string>();
    for (const m of c.methods) {
      if (m.kind !== 'method' || m.isStatic || m.params.length > 0 || m.body === null) continue;
      const returns: Array<Expr | null> = [];
      const locals = new Set<string>();
      const scan = (n: Stmt | Expr): void => {
        if (n.k === 'lambda') return;
        if (n.k === 'return') returns.push(n.expr);
        if (n.k === 'local') for (const v of n.vars) locals.add(v.name);
        for (const k of children(n)) scan(k);
      };
      scan(m.body);
      const fieldOf = (e0: Expr | null): string | null => {
        if (e0 === null) return null;
        const e = unwrap(e0);
        return e.k === 'name' && e.qual === null && instanceFields.has(e.name) && !locals.has(e.name) ? e.name : e.k === 'get' && e.obj.k === 'this' && instanceFields.has(e.name) ? e.name : null;
      };
      const got = new Set(returns.map(fieldOf));
      const only = [...got][0];
      if (returns.length > 0 && got.size === 1 && only !== null && only !== undefined) getters.set(m.name, only);
    }
    return { decl: c, instanceFields, staticFields, fieldTypes, methodNames, ancestors, getters };
  };

  const classes: CodeClass[] = [];
  const creatorMaps: CreatorMap[] = [];
  for (const { c, file } of decls) {
    if (classes.some((k) => k.name === c.name)) continue;
    const cf = facts(c);
    const isInterface = isInterfaceDecl(c);
    const walk = (body: Stmt | null, params: ReadonlyArray<Param>, isStatic: boolean, setters: Setters = null): Facts => {
      const w = new MethodWalker(cf, ty, body, isStatic, setters);
      if (body !== null) w.walkBody(body, params);
      w.f.params = params.map((p) => p.name).filter((p) => p !== '');
      w.f.throwsOnly = body !== null && body.k === 'block' && body.stmts.length === 1 && body.stmts[0] !== undefined && (body.stmts[0].k === 'throw' || (body.stmts[0].k === 'expr' && isRefuse(body.stmts[0].expr)));
      return w.f;
    };
    // Default member initialisers, and value members of learner classes built implicitly.
    const initOf = (f: FieldDecl): Expr | null => {
      if (f.init !== null) return f.init;
      if (f.direct !== null) {
        const vc = valueClass(f.type, ty);
        return vc !== null ? { k: 'construct', line: f.line, type: f.type, args: f.direct } : f.direct.length === 1 && f.direct[0] !== undefined ? f.direct[0] : { k: 'init', line: f.line, items: f.direct };
      }
      if (!f.array && valueClass(f.type, ty) !== null) return { k: 'construct', line: f.line, type: f.type, args: [] };
      return null;
    };
    const initFacts = (except: ReadonlySet<string>): Facts => {
      const stmts: Stmt[] = [];
      for (const f of c.fields) {
        if (f.isStatic || except.has(f.name)) continue;
        const init = initOf(f);
        if (init === null) continue;
        stmts.push({ k: 'expr', line: f.line, expr: { k: 'assign', line: f.line, op: '=', left: { k: 'name', line: f.line, name: f.name, qual: null }, right: init } });
      }
      return walk({ k: 'block', line: c.line, stmts }, [], false);
    };
    const firstInitLine = Math.min(...c.fields.filter((f) => !f.isStatic && initOf(f) !== null).map((f) => f.line), Number.MAX_SAFE_INTEGER);

    const newOf = new Map<string, string>();
    const methods: CodeMethod[] = [];
    const walked = new Map<MethodDecl, Facts>();
    const setters = new Map<string, Array<{ field: string; index: number }>>();
    for (const m of c.methods) {
      if (m.kind !== 'method') continue;
      const f = walk(m.body, m.params, m.isStatic);
      walked.set(m, f);
      if (!m.isStatic && f.stores.length > 0) setters.set(m.name, [...(setters.get(m.name) ?? []), ...f.stores.map((st) => ({ field: st.field, index: m.params.findIndex((p) => p.name === st.param) }))]);
    }
    const storedByCtor = new Set<string>();
    for (const m of c.methods) {
      let f: Facts;
      if (m.kind === 'constructor') {
        const delegates = m.inits.some((i) => i.name === c.name);
        // Member initialisers, as assignments at their lines; base initialisers as calls of their arguments.
        const stmts: Stmt[] = [];
        for (const i of m.inits) {
          if (cf.instanceFields.has(i.name) && c.fields.some((x) => x.name === i.name)) {
            const ft = c.fields.find((x) => x.name === i.name)?.type ?? null;
            const vc = ft === null ? null : valueClass(ft, ty);
            const single = i.args.length === 1 ? i.args[0] : undefined;
            const right: Expr = single !== undefined && !(vc !== null && unwrap(single).k !== 'name' && constructed(single, known, cf.methodNames) === null && single.k !== 'init') ? single : vc !== null ? { k: 'construct', line: i.line, type: ft as TypeRef, args: i.args } : { k: 'init', line: i.line, items: i.args };
            stmts.push({ k: 'expr', line: i.line, expr: { k: 'assign', line: i.line, op: '=', left: { k: 'get', line: i.line, obj: { k: 'this', line: i.line }, name: i.name, arrow: true }, right } });
          } else for (const a of i.args) stmts.push({ k: 'expr', line: i.line, expr: a });
        }
        if (m.body !== null) stmts.push(m.body);
        f = walk({ k: 'block', line: m.line, stmts }, m.params, false, setters);
        if (!delegates) mergeFacts(f, initFacts(new Set(m.inits.map((i) => i.name))));
        for (const st of f.stores) storedByCtor.add(st.field);
      } else f = walked.get(m) ?? walk(m.body, m.params, m.isStatic);
      for (const [k, v] of f.newOf) if (!newOf.has(k)) newOf.set(k, v);
      methods.push(factsToMethod(m.name, m.line, m.kind, m.isStatic, m.isPrivate, m.pure, f));
    }
    const inst = initFacts(new Set());
    for (const [k, v] of inst.newOf) if (!newOf.has(k) && !storedByCtor.has(k)) newOf.set(k, v);
    for (const k of storedByCtor) if (c.methods.every((m) => m.kind !== 'constructor' || !m.inits.some((i) => i.name === k && constructed(i.args[0] ?? { k: 'this', line: 0 }, known, cf.methodNames) !== null))) {
      const fromInit = inst.newOf.get(k);
      if (fromInit !== undefined && newOf.get(k) === fromInit && c.fields.find((x) => x.name === k)?.init === null && c.fields.find((x) => x.name === k)?.direct === null) newOf.delete(k);
    }
    if (!c.methods.some((m) => m.kind === 'constructor') && hasWork(inst) && !isInterface) {
      methods.unshift(factsToMethod('constructor', firstInitLine === Number.MAX_SAFE_INTEGER ? c.line : firstInitLine, 'constructor', false, false, false, inst));
    }

    // staticSelf: a static member (or a static local of a static method) holding the class itself.
    let staticSelf: CodeClass['staticSelf'] = null;
    const selfType = (t: TypeRef | null): boolean => t !== null && referent(t, ty).simple === c.name && referent(t, ty).args.length === 0;
    const staticMethods = c.methods.filter((m) => m.isStatic && m.body !== null);
    const usedBy = (name: string): boolean => staticMethods.some((m) => {
      let used = false;
      visit(m.body, (n) => {
        if (n.k === 'name' && n.name === name) used = true;
      });
      return used;
    });
    for (const m of staticMethods) {
      visit(m.body, (n) => {
        if (staticSelf !== null || n.k !== 'assign' || n.op !== '=') return;
        const l = n.left;
        const target = l.k === 'name' && (l.qual === null || l.qual === c.name) ? l.name : null;
        if (target !== null && cf.staticFields.has(target) && constructed(n.right, new Set([c.name]), new Set()) === c.name) staticSelf = { field: target, line: n.line };
        if (staticSelf === null && n.left.k === 'name' && cf.staticFields.has(n.left.name)) {
          // `instance.reset(new X)` is handled below.
        }
      });
      visit(m.body, (n) => {
        if (staticSelf !== null || n.k !== 'call' || n.name !== 'reset' || n.obj === null) return;
        const o = unwrap(n.obj);
        if (o.k === 'name' && cf.staticFields.has(o.name) && n.args[0] !== undefined && constructed(n.args[0], new Set([c.name]), new Set()) === c.name) staticSelf = { field: o.name, line: n.line };
      });
      visit(m.body, (n) => {
        if (staticSelf !== null || n.k !== 'local' || !n.isStatic) return;
        for (const v of n.vars) if (staticSelf === null && selfType(v.type) && (v.init === null || constructed(v.init, new Set([c.name]), new Set()) === c.name)) staticSelf = { field: v.name, line: v.line };
      });
    }
    if (staticSelf === null) {
      for (const f of c.fields) {
        if (staticSelf !== null || !f.isStatic || !selfType(f.type) || !usedBy(f.name)) continue;
        const holdsValue = valueClass(f.type, ty) === c.name;
        const init = f.init ?? (f.direct !== null ? ({ k: 'construct', line: f.line, type: f.type, args: f.direct } as Expr) : null);
        if (holdsValue || (init !== null && constructed(init, new Set([c.name]), new Set()) === c.name)) staticSelf = { field: f.name, line: f.line };
      }
    }

    const fields: CodeField[] = c.fields
      .filter((f) => !f.isStatic)
      .map((f): CodeField => ({ name: f.name, line: f.line, isPrivate: f.isPrivate, newOf: newOf.get(f.name) ?? null, declaredType: f.array ? `${declared(f.type, ty) ?? f.type.text}[]` : declared(f.type, ty) }));

    // Inheritance: interface bases to `interfaces`, the first other base is the parent.
    let parent: string | null = null;
    const interfaces: string[] = [];
    for (const b of c.bases) {
      const bd = byName.get(b.simple);
      if (bd !== undefined && isInterfaceDecl(bd)) interfaces.push(b.simple);
      else if (parent === null) parent = b.simple;
      else interfaces.push(b.simple);
    }
    // Every class constructed anywhere in the body.
    const creates: string[] = [];
    for (const m of methods) for (const x of m.creates ?? []) if (!creates.includes(x.name)) creates.push(x.name);
    for (const x of inst.creates) if (!creates.includes(x.name)) creates.push(x.name);
    classes.push({
      name: c.name,
      line: c.line,
      parent,
      interfaces,
      isInterface,
      isAbstract: !isInterface && c.methods.some((m) => m.pure),
      methods,
      fields,
      creates,
      staticSelf,
    });
    // Creator tables kept in a field of the class.
    for (const f of c.fields) {
      const makes = tableMakers(f.init, f.direct, known);
      const target = (e: Expr): boolean => {
        const u = unwrap(e);
        return (u.k === 'name' && u.name === f.name && (u.qual === null || u.qual === c.name)) || (u.k === 'get' && u.obj.k === 'this' && u.name === f.name);
      };
      const puts = c.methods.flatMap((m) => putMakers(m.body, target, known));
      makes.push(...puts.map((p) => p.make));
      const distinct = [...new Set(makes)];
      if (distinct.length >= 2) {
        const name = `${c.name}.${f.name}`;
        creatorMaps.push({ name, line: f.init !== null || f.direct !== null ? f.line : (puts[0]?.line ?? f.line), makes: distinct });
        fileOf[name] ??= file;
      }
    }
  }

  // Outside classes: global creator tables, and free functions that return one of several classes.
  const emptyClass: ClassFacts = { decl: { name: '', line: 0, bases: [], fields: [], methods: [], nested: [] }, instanceFields: new Set(), staticFields: new Set(), fieldTypes: new Map(), methodNames: new Set(), ancestors: new Set(), getters: new Map() };
  for (const { g, file } of globals) {
    const makes = tableMakers(g.init, g.direct, known);
    const target = (e: Expr): boolean => {
      const u = unwrap(e);
      return u.k === 'name' && u.name === g.name;
    };
    const puts = freeFuncs.flatMap(({ def }) => putMakers(def.body, target, known));
    makes.push(...puts.map((p) => p.make));
    const distinct = [...new Set(makes)];
    if (distinct.length >= 2) {
      creatorMaps.push({ name: g.name, line: g.init !== null || g.direct !== null ? g.line : (puts[0]?.line ?? g.line), makes: distinct });
      fileOf[g.name] ??= file;
    }
  }
  for (const { def, file } of freeFuncs) {
    const w = new MethodWalker(emptyClass, ty, def.body, true);
    w.walkBody(def.body, def.params);
    const made = [...new Set(w.f.creates.filter((x) => x.returned).map((x) => x.name))];
    if (made.length >= 2 && def.params.length > 0) {
      const name = `${def.name}()`;
      creatorMaps.push({ name, line: def.line, makes: made });
      fileOf[name] ??= file;
    }
  }
  return { ok: true, classes, creatorMaps, fileOf };
}
