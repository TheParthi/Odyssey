/**
 * The Python reader for LLD: the learner's `.py` files → `CodeClass` facts for `fromCode`, the
 * structural checks and the pattern checks. Imported as `@odyssey/engine-lld/python`.
 *
 * No dependencies: a hand-written tokenizer (indentation, string literals with every prefix,
 * triple quotes and f-strings whose `{…}` parts are read as code, comments, line continuations)
 * and a recursive-descent parser for the Python the bank uses (classes, decorators, def/lambda,
 * comprehensions, match, try, with, walrus, star arguments). It is modelled on java.ts and
 * cpp.ts: the facts are the ones `readJs` reports, with the same meaning (see `CodeMethod` in
 * fromCode.ts). Like JavaScript, Python has no declared types, so a fact that needs one is read
 * only from an annotation the learner wrote.
 *
 * Judgement calls, stated once:
 * - Lines are 1-based within each file; `fileOf` maps each class (and creator table) to its file.
 * - Every `class` statement is a class under its own name, wherever it is written (module level,
 *   nested in a class or a function). A second class of the same name is dropped. An `Enum`
 *   subclass (Enum, IntEnum, StrEnum, Flag, IntFlag) is not a class: its members count as
 *   literals in type checks (as C++ enumerators do).
 * - Bases: `object`, `ABC`, `Protocol`, `Generic[…]`, `NamedTuple` and `TypedDict` are markers,
 *   not parents. A class with at least one method, every method abstract (`@abstractmethod`, or
 *   a `...`-only body in a `Protocol`) and no instance fields is an interface (`isInterface`). In
 *   a base list interface bases go to `interfaces`, the first other base is `parent` and further
 *   ones go to `interfaces`. A class with an own abstract method that is not an interface is
 *   `isAbstract` (the rules of cpp.ts, with `@abstractmethod` for `= 0`).
 * - Methods: `__init__` is the constructor; `@property` is kind 'get', `@x.setter`/`@x.deleter`
 *   kind 'set'; `@staticmethod`, `@classmethod` and `__new__` are static. A name starting with
 *   one `_` (not a dunder) is private. `self`/`cls` is not listed among the params.
 * - Fields: instance fields are the names assigned through `self.` in any method (as in the
 *   JavaScript reader, which lists `this.x = …` from every method), in the order they are first
 *   written, plus annotated names at class level without a value, and every annotated name of a
 *   `@dataclass` (except `ClassVar`). Class attributes (`name = …` in the class body) are not
 *   fields, as static fields are not in java.ts; calls, collections and builds through them
 *   (`cls.x`, `Own.x`) still count as through a field the class holds.
 * - Declared types come only from annotations: a field's own annotation, or the annotation of the
 *   parameter it is stored from (`self.s = s` with `s: Strategy`). `Optional[X]`, `X | None`,
 *   `"X"` and a `typing.` prefix are reduced to `X`; containers keep their text (`list[Shape]`).
 *   A loop variable over a parameter annotated as a list of X is declared X.
 * - A `@dataclass` without its own `__init__` has an implicit constructor (at the class line)
 *   that stores every init field from the parameter of the same name, as a Java record does.
 * - throwsOnly: the body (after a docstring) is only a `raise` or `refuse(…)`, or the method is
 *   abstract and its body is only `...` / `pass`.
 * - Stores through the constructor also follow `super().__init__(…)` / `Base.__init__(self, …)`
 *   into the base's constructor, and calls of the class's own setters (as cpp.ts does), and
 *   `self.f = p or default`.
 * - Calls: `self.f.m()` is via field; `self.m()` is via self unless `m` is a field and not a
 *   method (then `self.f()` is { via: 'field', method: '()' }); `super().m()` is not reported. A
 *   local assigned once from `self.f` is that field; one assigned once from `self.f[k]` or
 *   `self.f.get(k)` is a lookup. Walking `self.f`, its `.values()`/`.items()`, a copy, or the list
 *   held under a key (`self.f[k]`, `self.f.get(k, [])`) is via each; so are comprehensions over
 *   them, which stop early inside `any`, `all` and `next`. A list kept under a key is that field's
 *   collection: `self.f[k].append(p)` and `self.f.setdefault(k, []).append(p)` collect into f.
 * - Creates: calling a learner class `X(…)` (or `cls(…)` in a class method). Type checks:
 *   `isinstance`/`issubclass`, `type(x) ==/is …`, a `.type`/`.kind` attribute (or
 *   `get_type()`) compared with a string or enum member (also `in` a tuple of them), a `match`
 *   on such a field, and a `case X():` class pattern of a learner class.
 * - staticSelf: a class attribute assigned an instance of the class (`cls._i = cls()`,
 *   `super().__new__(cls)`) inside a class method, static method or `__new__` (the accessor), or a
 *   class attribute set to an instance at module level and read by such a method.
 * - Outside classes only creator tables are reported: a module-level dict (or `dict(…)`) whose
 *   values are learner classes or lambdas constructing them, filled where it is declared or with
 *   `T[k] = …`; the same kept in a class (`Class.field`); and a free function that returns new
 *   objects of two or more learner classes depending on its input (named `fn()`).
 * - The harness files `odyssey.py` and `lld_main.py` are not read (by file name).
 */

import type { CodeClass, CodeField, CodeMethod, CreatorMap } from './fromCode.js';

export type ReadPy =
  | { readonly ok: true; readonly classes: CodeClass[]; readonly creatorMaps: CreatorMap[]; readonly fileOf: Readonly<Record<string, string>> }
  | { readonly ok: false; readonly message: string; readonly file?: string; readonly line?: number };

// ---------------------------------------------------------------------------------------------
// Tokenizer

type TokKind = 'name' | 'num' | 'str' | 'op' | 'nl' | 'indent' | 'dedent' | 'eof';
interface Tok {
  readonly k: TokKind;
  readonly v: string;
  readonly line: number;
  readonly start: number;
  readonly end: number;
  /** f-strings: the source of each `{…}` expression and the line it starts on. */
  readonly parts?: ReadonlyArray<{ readonly src: string; readonly line: number }>;
  readonly fstr?: boolean;
}

class PySyntaxError extends Error {
  constructor(
    message: string,
    readonly line: number,
  ) {
    super(message);
  }
}

const OPS3 = ['**=', '//=', '>>=', '<<=', '...'];
const OPS2 = ['**', '//', '==', '!=', '<=', '>=', '->', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '@=', ':=', '<<', '>>'];
const OPS1 = '()[]{}:,.;@=+-*/%<>&|^~!';
const NUM = /(?:0[xX][0-9a-fA-F_]+|0[oO][0-7_]+|0[bB][01_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d[\d_]*)?)[jJlL]?/y;
const ID_START = /[\p{L}\p{Nl}_]/u;
const ID_PART = /[\p{L}\p{Nl}\p{Mn}\p{Mc}\p{Nd}\p{Pc}]/u;
const STR_PREFIX = /^(?:[rRbBuUfFtT]|[rR][bBfFtT]|[bBfFtT][rR])$/;

/**
 * Python source → tokens. `inner` reads an f-string expression: no indentation, and newlines
 * are ignored as inside brackets.
 */
export function tokenize(src: string, firstLine = 1, inner = false): Tok[] {
  const out: Tok[] = [];
  const n = src.length;
  let i = 0;
  let line = firstLine;
  let depth = inner ? 1 : 0;
  const indents = [0];
  let atLineStart = !inner;
  const push = (t: Tok): void => {
    out.push(t);
  };
  const last = (): Tok | undefined => out[out.length - 1];

  /** Skips a string literal starting at the quote `j`; returns the index after it. Counts lines. */
  const skipString = (j0: number): number => {
    const q = src[j0] ?? '"';
    const triple = src.startsWith(q.repeat(3), j0);
    const startLine = line;
    let j = j0 + (triple ? 3 : 1);
    for (;;) {
      if (j >= n) throw new PySyntaxError('unclosed string', startLine);
      const ch = src[j];
      if (ch === '\\') {
        if (src[j + 1] === '\n') line++;
        j += 2;
        continue;
      }
      if (ch === '\n') {
        if (!triple) throw new PySyntaxError('unclosed string', startLine);
        line++;
        j++;
        continue;
      }
      if (triple ? src.startsWith(q.repeat(3), j) : ch === q) return j + (triple ? 3 : 1);
      j++;
    }
  };

  const readString = (start: number, prefix: string): void => {
    const q0 = start + prefix.length;
    const q = src[q0] ?? '"';
    const triple = src.startsWith(q.repeat(3), q0);
    const isF = /[fFtT]/.test(prefix);
    const startLine = line;
    const parts: Array<{ src: string; line: number }> = [];
    let j = q0 + (triple ? 3 : 1);
    const bodyStart = j;
    let bodyEnd = j;
    for (;;) {
      if (j >= n) throw new PySyntaxError('unclosed string', startLine);
      const ch = src[j];
      if (ch === '\\') {
        if (src[j + 1] === '\n') line++;
        j += 2;
        continue;
      }
      if (ch === '\n') {
        if (!triple) throw new PySyntaxError('unclosed string', startLine);
        line++;
        j++;
        continue;
      }
      if (triple ? src.startsWith(q.repeat(3), j) : ch === q) {
        bodyEnd = j;
        j += triple ? 3 : 1;
        break;
      }
      if (isF && ch === '{') {
        if (src[j + 1] === '{') {
          j += 2;
          continue;
        }
        // A replacement field: the expression runs to `!`, `:` or `}` at depth 0.
        j++;
        const exprStart = j;
        const exprLine = line;
        let d = 0;
        let exprEnd = -1;
        for (;;) {
          if (j >= n) throw new PySyntaxError('unclosed string', startLine);
          const c = src[j];
          if (c === '\n') line++;
          if (c === '"' || c === "'") {
            j = skipString(j);
            continue;
          }
          if (c === '(' || c === '[' || c === '{') d++;
          else if (c === ')' || c === ']') d--;
          else if (c === '}') {
            if (d === 0) {
              if (exprEnd < 0) exprEnd = j;
              j++;
              break;
            }
            d--;
          } else if (d === 0 && exprEnd < 0 && ((c === '!' && src[j + 1] !== '=') || (c === ':' && src[j + 1] !== '='))) {
            exprEnd = j;
            // The format spec runs to the closing brace; a nested field in it (`{x:>{w}}`) is code too.
            j++;
            for (;;) {
              if (j >= n) throw new PySyntaxError('unclosed string', startLine);
              const fc = src[j];
              if (fc === '\n') line++;
              if (fc === '}') break;
              if (fc === '{') {
                const ns = j + 1;
                const nestedLine = line;
                let k = ns;
                while (k < n && src[k] !== '}') k++;
                const nested = src.slice(ns, k);
                if (nested.trim() !== '') parts.push({ src: nested, line: nestedLine });
                j = k + 1;
                continue;
              }
              j++;
            }
            continue;
          }
          j++;
        }
        let text = src.slice(exprStart, exprEnd);
        // `{x=}` (self-documenting) ends with a lone `=`.
        if (/[^=!<>]=\s*$/.test(text)) text = text.replace(/=\s*$/, '');
        if (text.trim() !== '') parts.push({ src: text, line: exprLine });
        continue;
      }
      j++;
    }
    push({ k: 'str', v: src.slice(bodyStart, bodyEnd), line: startLine, start, end: j, parts, fstr: isF });
    i = j;
  };

  while (i < n) {
    if (atLineStart) {
      let col = 0;
      let j = i;
      while (j < n && (src[j] === ' ' || src[j] === '\t' || src[j] === '\f')) {
        col = src[j] === '\t' ? (Math.floor(col / 8) + 1) * 8 : src[j] === ' ' ? col + 1 : 0;
        j++;
      }
      if (j >= n) {
        i = j;
        break;
      }
      const ch = src[j];
      if (ch === '\n' || ch === '\r' || ch === '#') {
        while (j < n && src[j] !== '\n') j++;
        if (j < n) {
          j++;
          line++;
        }
        i = j;
        continue;
      }
      const top = indents[indents.length - 1] ?? 0;
      if (col > top) {
        indents.push(col);
        push({ k: 'indent', v: '', line, start: j, end: j });
      } else {
        while (col < (indents[indents.length - 1] ?? 0)) {
          indents.pop();
          push({ k: 'dedent', v: '', line, start: j, end: j });
        }
        if (col !== (indents[indents.length - 1] ?? 0)) throw new PySyntaxError('unindent does not match any outer indentation level', line);
      }
      i = j;
      atLineStart = false;
      continue;
    }
    const c = src[i] ?? '';
    if (c === ' ' || c === '\t' || c === '\f' || c === '\r') {
      i++;
      continue;
    }
    if (c === '#') {
      while (i < n && src[i] !== '\n') i++;
      continue;
    }
    if (c === '\\' && (src[i + 1] === '\n' || (src[i + 1] === '\r' && src[i + 2] === '\n'))) {
      i += src[i + 1] === '\n' ? 2 : 3;
      line++;
      continue;
    }
    if (c === '\n') {
      if (depth === 0) {
        const l = last();
        if (l !== undefined && l.k !== 'nl' && l.k !== 'indent' && l.k !== 'dedent') push({ k: 'nl', v: '', line, start: i, end: i });
        atLineStart = true;
      }
      i++;
      line++;
      continue;
    }
    if (c === '"' || c === "'") {
      readString(i, '');
      continue;
    }
    if (ID_START.test(c)) {
      let j = i + 1;
      while (j < n && ID_PART.test(src[j] ?? '')) j++;
      const word = src.slice(i, j);
      if ((src[j] === '"' || src[j] === "'") && STR_PREFIX.test(word)) {
        readString(i, word);
        continue;
      }
      push({ k: 'name', v: word, line, start: i, end: j });
      i = j;
      continue;
    }
    if (/\d/.test(c) || (c === '.' && /\d/.test(src[i + 1] ?? ''))) {
      NUM.lastIndex = i;
      const m = NUM.exec(src);
      const len = m?.[0].length ?? 1;
      push({ k: 'num', v: src.slice(i, i + len), line, start: i, end: i + len });
      i += len;
      continue;
    }
    const op = OPS3.find((o) => src.startsWith(o, i)) ?? OPS2.find((o) => src.startsWith(o, i)) ?? (OPS1.includes(c) ? c : null);
    if (op === null) throw new PySyntaxError(`unexpected character '${c}'`, line);
    if (op === '(' || op === '[' || op === '{') depth++;
    if (op === ')' || op === ']' || op === '}') depth = Math.max(inner ? 1 : 0, depth - 1);
    push({ k: 'op', v: op, line, start: i, end: i + op.length });
    i += op.length;
  }
  if (!inner) {
    const l = last();
    if (l !== undefined && l.k !== 'nl' && l.k !== 'indent' && l.k !== 'dedent') push({ k: 'nl', v: '', line, start: n, end: n });
    while (indents.length > 1) {
      indents.pop();
      push({ k: 'dedent', v: '', line, start: n, end: n });
    }
  }
  push({ k: 'eof', v: '', line, start: n, end: n });
  return out;
}

// ---------------------------------------------------------------------------------------------
// Syntax tree

interface Param {
  readonly name: string;
  readonly ann: string | null;
  readonly def: Expr | null;
  readonly star: '' | '*' | '**';
}

type Expr =
  | { readonly k: 'name'; readonly line: number; readonly id: string }
  | { readonly k: 'const'; readonly line: number; readonly v: string }
  | { readonly k: 'num'; readonly line: number }
  | { readonly k: 'str'; readonly line: number; readonly value: string; readonly fstr: boolean; readonly parts: ReadonlyArray<Expr> }
  | { readonly k: 'attr'; readonly line: number; readonly obj: Expr; readonly name: string }
  | { readonly k: 'call'; readonly line: number; readonly fn: Expr; readonly args: ReadonlyArray<Expr>; readonly kw: ReadonlyArray<{ readonly name: string | null; readonly value: Expr }> }
  | { readonly k: 'sub'; readonly line: number; readonly obj: Expr; readonly index: Expr }
  | { readonly k: 'slice'; readonly line: number; readonly parts: ReadonlyArray<Expr | null> }
  | { readonly k: 'bin'; readonly line: number; readonly op: string; readonly l: Expr; readonly r: Expr }
  | { readonly k: 'bool'; readonly line: number; readonly op: string; readonly vals: ReadonlyArray<Expr> }
  | { readonly k: 'cmp'; readonly line: number; readonly first: Expr; readonly ops: ReadonlyArray<string>; readonly rest: ReadonlyArray<Expr> }
  | { readonly k: 'unary'; readonly line: number; readonly op: string; readonly e: Expr }
  | { readonly k: 'ifexp'; readonly line: number; readonly test: Expr; readonly body: Expr; readonly orelse: Expr }
  | { readonly k: 'lambda'; readonly line: number; readonly params: ReadonlyArray<Param>; readonly body: Expr }
  | { readonly k: 'seq'; readonly line: number; readonly kind: 'list' | 'tuple' | 'set'; readonly elts: ReadonlyArray<Expr> }
  | { readonly k: 'dict'; readonly line: number; readonly items: ReadonlyArray<{ readonly key: Expr | null; readonly value: Expr }> }
  | { readonly k: 'comp'; readonly line: number; readonly kind: 'list' | 'set' | 'gen' | 'dict'; readonly elt: Expr; readonly value: Expr | null; readonly gens: ReadonlyArray<Gen> }
  | { readonly k: 'star'; readonly line: number; readonly e: Expr; readonly double: boolean }
  | { readonly k: 'yield'; readonly line: number; readonly e: Expr | null }
  | { readonly k: 'await'; readonly line: number; readonly e: Expr }
  | { readonly k: 'walrus'; readonly line: number; readonly target: string; readonly value: Expr };

interface Gen {
  readonly target: Expr;
  readonly iter: Expr;
  readonly ifs: ReadonlyArray<Expr>;
}

type CallExpr = Extract<Expr, { k: 'call' }>;

interface FuncDef {
  readonly k: 'def';
  readonly line: number;
  readonly name: string;
  readonly decorators: ReadonlyArray<Expr>;
  readonly params: ReadonlyArray<Param>;
  readonly body: ReadonlyArray<Stmt>;
}

interface ClassDef {
  readonly k: 'class';
  readonly line: number;
  readonly name: string;
  readonly decorators: ReadonlyArray<Expr>;
  readonly bases: ReadonlyArray<Expr>;
  readonly keywords: ReadonlyArray<{ readonly name: string | null; readonly value: Expr }>;
  readonly body: ReadonlyArray<Stmt>;
}

interface Case {
  readonly line: number;
  readonly classNames: ReadonlyArray<string>;
  readonly guard: Expr | null;
  readonly body: ReadonlyArray<Stmt>;
}

type Stmt =
  | { readonly k: 'expr'; readonly line: number; readonly e: Expr }
  | { readonly k: 'assign'; readonly line: number; readonly targets: ReadonlyArray<Expr>; readonly value: Expr | null; readonly ann: string | null }
  | { readonly k: 'aug'; readonly line: number; readonly target: Expr; readonly op: string; readonly value: Expr }
  | { readonly k: 'return'; readonly line: number; readonly e: Expr | null }
  | { readonly k: 'raise'; readonly line: number; readonly e: Expr | null }
  | { readonly k: 'pass' | 'break' | 'continue' | 'import'; readonly line: number }
  | { readonly k: 'if'; readonly line: number; readonly test: Expr; readonly body: ReadonlyArray<Stmt>; readonly orelse: ReadonlyArray<Stmt> }
  | { readonly k: 'while'; readonly line: number; readonly test: Expr; readonly body: ReadonlyArray<Stmt>; readonly orelse: ReadonlyArray<Stmt> }
  | { readonly k: 'for'; readonly line: number; readonly target: Expr; readonly iter: Expr; readonly body: ReadonlyArray<Stmt>; readonly orelse: ReadonlyArray<Stmt> }
  | {
      readonly k: 'try';
      readonly line: number;
      readonly body: ReadonlyArray<Stmt>;
      readonly handlers: ReadonlyArray<{ readonly type: Expr | null; readonly name: string | null; readonly body: ReadonlyArray<Stmt> }>;
      readonly orelse: ReadonlyArray<Stmt>;
      readonly final: ReadonlyArray<Stmt>;
    }
  | { readonly k: 'with'; readonly line: number; readonly items: ReadonlyArray<{ readonly e: Expr; readonly as: Expr | null }>; readonly body: ReadonlyArray<Stmt> }
  | { readonly k: 'match'; readonly line: number; readonly subject: Expr; readonly cases: ReadonlyArray<Case> }
  | { readonly k: 'other'; readonly line: number; readonly es: ReadonlyArray<Expr> }
  | FuncDef
  | ClassDef;

const KEYWORDS = new Set(
  'False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(' '),
);
const AUG = new Set(['+=', '-=', '*=', '/=', '//=', '%=', '**=', '>>=', '<<=', '&=', '|=', '^=', '@=']);
const CMP = new Set(['<', '>', '==', '>=', '<=', '!=']);

// ---------------------------------------------------------------------------------------------
// Parser

class Parser {
  private p = 0;

  constructor(
    private readonly t: ReadonlyArray<Tok>,
    private readonly src: string,
  ) {}

  private peek(o = 0): Tok {
    return this.t[Math.min(this.p + o, this.t.length - 1)] ?? { k: 'eof', v: '', line: 0, start: 0, end: 0 };
  }

  private is(v: string, o = 0): boolean {
    const x = this.peek(o);
    return (x.k === 'op' || x.k === 'name') && x.v === v;
  }

  private eat(v: string): boolean {
    if (this.is(v)) {
      this.p++;
      return true;
    }
    return false;
  }

  private err(msg: string): PySyntaxError {
    const x = this.peek();
    const found = x.k === 'eof' ? 'the end of the file' : x.k === 'nl' ? 'the end of the line' : x.k === 'indent' ? 'an indent' : x.k === 'dedent' ? 'a dedent' : `'${x.v}'`;
    return new PySyntaxError(`${msg}, found ${found}`, x.line);
  }

  private expect(v: string): void {
    if (!this.eat(v)) throw this.err(`expected '${v}'`);
  }

  private name(): string {
    const x = this.peek();
    if (x.k !== 'name' || KEYWORDS.has(x.v)) throw this.err('expected a name');
    this.p++;
    return x.v;
  }

  private endLine(): void {
    if (this.peek().k === 'nl') this.p++;
    else if (this.peek().k !== 'eof' && this.peek().k !== 'dedent') throw this.err('expected the end of the line');
  }

  module(): Stmt[] {
    const out: Stmt[] = [];
    while (this.peek().k !== 'eof') {
      if (this.peek().k === 'nl') {
        this.p++;
        continue;
      }
      if (this.peek().k === 'indent') throw this.err('unexpected indent');
      if (this.peek().k === 'dedent') {
        this.p++;
        continue;
      }
      out.push(...this.statement());
    }
    return out;
  }

  private block(): Stmt[] {
    this.expect(':');
    if (this.peek().k !== 'nl') return this.simpleLine();
    this.p++;
    if (this.peek().k !== 'indent') throw this.err('expected an indented block');
    this.p++;
    const out: Stmt[] = [];
    while (this.peek().k !== 'dedent' && this.peek().k !== 'eof') {
      if (this.peek().k === 'nl') {
        this.p++;
        continue;
      }
      out.push(...this.statement());
    }
    if (this.peek().k === 'dedent') this.p++;
    return out;
  }

  private statement(): Stmt[] {
    const x = this.peek();
    if (x.k === 'indent') throw this.err('unexpected indent');
    if (this.is('@')) {
      const decorators: Expr[] = [];
      while (this.eat('@')) {
        decorators.push(this.namedExpr());
        this.endLine();
      }
      this.eat('async');
      if (this.is('def')) return [this.funcDef(decorators)];
      if (this.is('class')) return [this.classDef(decorators)];
      throw this.err('expected def or class after a decorator');
    }
    if (x.k === 'name') {
      switch (x.v) {
        case 'def':
          return [this.funcDef([])];
        case 'class':
          return [this.classDef([])];
        case 'if':
          return [this.ifStmt()];
        case 'while': {
          this.p++;
          const test = this.namedExpr();
          const body = this.block();
          const orelse = this.eat('else') ? this.block() : [];
          return [{ k: 'while', line: x.line, test, body, orelse }];
        }
        case 'for':
          return [this.forStmt()];
        case 'try':
          return [this.tryStmt()];
        case 'with':
          return [this.withStmt()];
        case 'async':
          if (this.is('def', 1) || this.is('for', 1) || this.is('with', 1)) {
            this.p++;
            return this.statement();
          }
          break;
        case 'match':
          if (this.isMatch()) return [this.matchStmt()];
          break;
        default:
          break;
      }
    }
    return this.simpleLine();
  }

  private simpleLine(): Stmt[] {
    const out: Stmt[] = [this.smallStmt()];
    while (this.eat(';')) {
      if (this.peek().k === 'nl' || this.peek().k === 'eof') break;
      out.push(this.smallStmt());
    }
    this.endLine();
    return out;
  }

  private smallStmt(): Stmt {
    const x = this.peek();
    const line = x.line;
    if (x.k === 'name') {
      switch (x.v) {
        case 'pass':
        case 'break':
        case 'continue':
          this.p++;
          return { k: x.v as 'pass' | 'break' | 'continue', line };
        case 'return': {
          this.p++;
          return { k: 'return', line, e: this.startsExpr() ? this.starExprList() : null };
        }
        case 'raise': {
          this.p++;
          const e = this.startsExpr() ? this.test() : null;
          if (this.eat('from')) this.test();
          return { k: 'raise', line, e };
        }
        case 'global':
        case 'nonlocal': {
          this.p++;
          this.name();
          while (this.eat(',')) this.name();
          return { k: 'other', line, es: [] };
        }
        case 'del': {
          this.p++;
          return { k: 'other', line, es: [this.starExprList()] };
        }
        case 'assert': {
          this.p++;
          const es = [this.test()];
          if (this.eat(',')) es.push(this.test());
          return { k: 'other', line, es };
        }
        case 'import':
        case 'from': {
          while (this.peek().k !== 'nl' && this.peek().k !== 'eof' && !this.is(';')) this.p++;
          return { k: 'import', line };
        }
        case 'type':
          if (this.peek(1).k === 'name' && (this.is('=', 2) || this.is('[', 2))) {
            while (this.peek().k !== 'nl' && this.peek().k !== 'eof' && !this.is(';')) this.p++;
            return { k: 'other', line, es: [] };
          }
          break;
        default:
          break;
      }
    }
    const first = this.is('yield') ? this.yieldExpr() : this.starExprList();
    if (this.is(':')) {
      this.p++;
      const from = this.p;
      this.test();
      const ann = this.textOf(from, this.p);
      const value = this.eat('=') ? (this.is('yield') ? this.yieldExpr() : this.starExprList()) : null;
      return { k: 'assign', line, targets: [first], value, ann };
    }
    const op = this.peek();
    if (op.k === 'op' && AUG.has(op.v)) {
      this.p++;
      const value = this.is('yield') ? this.yieldExpr() : this.starExprList();
      return { k: 'aug', line, target: first, op: op.v, value };
    }
    if (this.is('=')) {
      const parts: Expr[] = [first];
      while (this.eat('=')) parts.push(this.is('yield') ? this.yieldExpr() : this.starExprList());
      const value = parts.pop() ?? null;
      return { k: 'assign', line, targets: parts, value, ann: null };
    }
    return { k: 'expr', line, e: first };
  }

  private textOf(from: number, to: number): string {
    const a = this.t[from];
    const b = this.t[to - 1];
    if (a === undefined || b === undefined) return '';
    return this.src.slice(a.start, b.end).replace(/\s+/g, ' ').trim();
  }

  private ifStmt(): Stmt {
    const line = this.peek().line;
    this.p++; // if / elif
    const test = this.namedExpr();
    const body = this.block();
    let orelse: Stmt[] = [];
    if (this.is('elif')) orelse = [this.ifStmt()];
    else if (this.eat('else')) orelse = this.block();
    return { k: 'if', line, test, body, orelse };
  }

  private forStmt(): Stmt {
    const line = this.peek().line;
    this.p++;
    const target = this.targetList();
    this.expect('in');
    const iter = this.starExprList();
    const body = this.block();
    const orelse = this.eat('else') ? this.block() : [];
    return { k: 'for', line, target, iter, body, orelse };
  }

  private tryStmt(): Stmt {
    const line = this.peek().line;
    this.p++;
    const body = this.block();
    const handlers: Array<{ type: Expr | null; name: string | null; body: Stmt[] }> = [];
    while (this.is('except')) {
      this.p++;
      this.eat('*');
      let type: Expr | null = null;
      let name: string | null = null;
      if (!this.is(':')) {
        type = this.test();
        if (this.eat(',')) {
          const more = [type, this.test()];
          while (this.eat(',')) more.push(this.test());
          type = { k: 'seq', line: type.line, kind: 'tuple', elts: more };
        }
        if (this.eat('as')) name = this.name();
      }
      handlers.push({ type, name, body: this.block() });
    }
    const orelse = this.eat('else') ? this.block() : [];
    const final = this.eat('finally') ? this.block() : [];
    return { k: 'try', line, body, handlers, orelse, final };
  }

  private withStmt(): Stmt {
    const line = this.peek().line;
    this.p++;
    const items: Array<{ e: Expr; as: Expr | null }> = [];
    // `with (a as b, c as d):` — parenthesised items.
    let paren = false;
    if (this.is('(')) {
      let d = 0;
      let hasAs = false;
      let q = this.p;
      for (; q < this.t.length; q++) {
        const tk = this.t[q];
        if (tk === undefined) break;
        if (tk.k === 'op' && (tk.v === '(' || tk.v === '[' || tk.v === '{')) d++;
        if (tk.k === 'op' && (tk.v === ')' || tk.v === ']' || tk.v === '}')) {
          d--;
          if (d === 0) break;
        }
        if (d === 1 && tk.k === 'name' && tk.v === 'as') hasAs = true;
      }
      const after = this.t[q + 1];
      paren = hasAs && after !== undefined && after.k === 'op' && after.v === ':';
    }
    if (paren) this.p++;
    for (;;) {
      const e = this.test();
      const as = this.eat('as') ? this.targetAtom() : null;
      items.push({ e, as });
      if (!this.eat(',')) break;
      if (paren && this.is(')')) break;
    }
    if (paren) this.expect(')');
    return { k: 'with', line, items, body: this.block() };
  }

  private isMatch(): boolean {
    const next = this.peek(1);
    if (next.k === 'nl' || next.k === 'eof') return false;
    if (next.k === 'op' && (next.v === '=' || next.v === '.' || next.v === ':' || next.v === ',' || next.v === ')' || AUG.has(next.v))) return false;
    let q = this.p + 1;
    let lastTok: Tok | undefined;
    for (; q < this.t.length; q++) {
      const tk = this.t[q];
      if (tk === undefined || tk.k === 'nl' || tk.k === 'eof') break;
      lastTok = tk;
    }
    return lastTok !== undefined && lastTok.k === 'op' && lastTok.v === ':';
  }

  private matchStmt(): Stmt {
    const line = this.peek().line;
    this.p++;
    const subject = this.starExprList();
    this.expect(':');
    if (this.peek().k !== 'nl') throw this.err('expected the end of the line');
    this.p++;
    if (this.peek().k !== 'indent') throw this.err('expected an indented block');
    this.p++;
    const cases: Case[] = [];
    while (this.peek().k !== 'dedent' && this.peek().k !== 'eof') {
      if (this.peek().k === 'nl') {
        this.p++;
        continue;
      }
      const cline = this.peek().line;
      if (!this.is('case')) throw this.err("expected 'case'");
      this.p++;
      // The pattern, read loosely: class patterns are `Name(` (dotted names keep the last part).
      const classNames: string[] = [];
      let d = 0;
      for (;;) {
        const tk = this.peek();
        if (tk.k === 'eof' || tk.k === 'nl') throw this.err("expected ':'");
        if (d === 0 && tk.k === 'op' && tk.v === ':') break;
        if (d === 0 && tk.k === 'name' && tk.v === 'if') break;
        if (tk.k === 'op' && (tk.v === '(' || tk.v === '[' || tk.v === '{')) d++;
        if (tk.k === 'op' && (tk.v === ')' || tk.v === ']' || tk.v === '}')) d--;
        if (tk.k === 'name' && this.is('(', 1)) classNames.push(tk.v);
        this.p++;
      }
      const guard = this.eat('if') ? this.namedExpr() : null;
      cases.push({ line: cline, classNames, guard, body: this.block() });
    }
    if (this.peek().k === 'dedent') this.p++;
    return { k: 'match', line, subject, cases };
  }

  private params(end: string): Param[] {
    const out: Param[] = [];
    while (!this.is(end)) {
      let star: Param['star'] = '';
      if (this.eat('**')) star = '**';
      else if (this.eat('*')) star = '*';
      else if (this.eat('/')) {
        if (!this.eat(',')) break;
        continue;
      }
      if (star === '*' && (this.is(',') || this.is(end))) {
        if (!this.eat(',')) break;
        continue;
      }
      const name = this.name();
      let ann: string | null = null;
      if (end === ')' && this.eat(':')) {
        const from = this.p;
        this.test();
        ann = this.textOf(from, this.p);
      }
      const def = this.eat('=') ? this.test() : null;
      out.push({ name, ann, def, star });
      if (!this.eat(',')) break;
    }
    return out;
  }

  private funcDef(decorators: Expr[]): FuncDef {
    const line = this.peek().line;
    this.expect('def');
    const name = this.name();
    if (this.is('[')) this.skipBracket();
    this.expect('(');
    const params = this.params(')');
    this.expect(')');
    if (this.eat('->')) this.test();
    return { k: 'def', line, name, decorators, params, body: this.block() };
  }

  private skipBracket(): void {
    let d = 0;
    do {
      const tk = this.peek();
      if (tk.k === 'eof') throw this.err("expected ']'");
      if (tk.k === 'op' && (tk.v === '[' || tk.v === '(')) d++;
      if (tk.k === 'op' && (tk.v === ']' || tk.v === ')')) d--;
      this.p++;
    } while (d > 0);
  }

  private classDef(decorators: Expr[]): ClassDef {
    const line = this.peek().line;
    this.expect('class');
    const name = this.name();
    if (this.is('[')) this.skipBracket();
    let bases: Expr[] = [];
    let keywords: Array<{ name: string | null; value: Expr }> = [];
    if (this.eat('(')) {
      const a = this.callArgs();
      bases = a.args;
      keywords = a.kw;
    }
    return { k: 'class', line, name, decorators, bases, keywords, body: this.block() };
  }

  // Expressions -------------------------------------------------------------------------------

  private startsExpr(): boolean {
    const x = this.peek();
    if (x.k === 'num' || x.k === 'str') return true;
    if (x.k === 'name') return !KEYWORDS.has(x.v) || ['None', 'True', 'False', 'not', 'lambda', 'await', 'yield'].includes(x.v);
    if (x.k === 'op') return ['(', '[', '{', '-', '+', '~', '*', '...'].includes(x.v);
    return false;
  }

  private yieldExpr(): Expr {
    const line = this.peek().line;
    this.expect('yield');
    if (this.eat('from')) return { k: 'yield', line, e: this.test() };
    return { k: 'yield', line, e: this.startsExpr() ? this.starExprList() : null };
  }

  /** `a, *b, c` (a tuple when there is a comma) or a single expression. */
  starExprList(): Expr {
    const line = this.peek().line;
    const first = this.starOr(() => this.namedExpr());
    if (!this.is(',')) return first;
    const elts = [first];
    while (this.eat(',')) {
      if (!this.startsExpr()) break;
      elts.push(this.starOr(() => this.namedExpr()));
    }
    return { k: 'seq', line, kind: 'tuple', elts };
  }

  private starOr(f: () => Expr): Expr {
    const line = this.peek().line;
    if (this.eat('*')) return { k: 'star', line, e: this.bitOr(), double: false };
    return f();
  }

  /** Assignment targets of `for` and comprehensions: stop before `in`. */
  private targetList(): Expr {
    const line = this.peek().line;
    const first = this.starOr(() => this.bitOr());
    if (!this.is(',')) return first;
    const elts = [first];
    while (this.eat(',')) {
      if (this.is('in') || !this.startsExpr()) break;
      elts.push(this.starOr(() => this.bitOr()));
    }
    return { k: 'seq', line, kind: 'tuple', elts };
  }

  private targetAtom(): Expr {
    return this.bitOr();
  }

  namedExpr(): Expr {
    const x = this.peek();
    if (x.k === 'name' && !KEYWORDS.has(x.v) && this.is(':=', 1)) {
      this.p += 2;
      return { k: 'walrus', line: x.line, target: x.v, value: this.test() };
    }
    return this.test();
  }

  test(): Expr {
    const line = this.peek().line;
    if (this.is('lambda')) {
      this.p++;
      const params = this.params(':');
      this.expect(':');
      return { k: 'lambda', line, params, body: this.test() };
    }
    const body = this.orTest();
    if (this.is('if')) {
      // A conditional expression; inside a comprehension `if` without `else` is a filter.
      const save = this.p;
      this.p++;
      const test = this.orTest();
      if (this.eat('else')) return { k: 'ifexp', line, test, body, orelse: this.test() };
      this.p = save;
    }
    return body;
  }

  private orTest(): Expr {
    const line = this.peek().line;
    const first = this.andTest();
    if (!this.is('or')) return first;
    const vals = [first];
    while (this.eat('or')) vals.push(this.andTest());
    return { k: 'bool', line, op: 'or', vals };
  }

  private andTest(): Expr {
    const line = this.peek().line;
    const first = this.notTest();
    if (!this.is('and')) return first;
    const vals = [first];
    while (this.eat('and')) vals.push(this.notTest());
    return { k: 'bool', line, op: 'and', vals };
  }

  private notTest(): Expr {
    const line = this.peek().line;
    if (this.eat('not')) return { k: 'unary', line, op: 'not', e: this.notTest() };
    return this.comparison();
  }

  private comparison(): Expr {
    const line = this.peek().line;
    const first = this.bitOr();
    const ops: string[] = [];
    const rest: Expr[] = [];
    for (;;) {
      const x = this.peek();
      if (x.k === 'op' && CMP.has(x.v)) {
        this.p++;
        ops.push(x.v);
      } else if (this.is('in')) {
        this.p++;
        ops.push('in');
      } else if (this.is('not') && this.is('in', 1)) {
        this.p += 2;
        ops.push('not in');
      } else if (this.is('is')) {
        this.p++;
        ops.push(this.eat('not') ? 'is not' : 'is');
      } else break;
      rest.push(this.bitOr());
    }
    return ops.length === 0 ? first : { k: 'cmp', line, first, ops, rest };
  }

  private binLevel(ops: ReadonlyArray<string>, next: () => Expr): Expr {
    const line = this.peek().line;
    let l = next();
    for (;;) {
      const x = this.peek();
      if (x.k !== 'op' || !ops.includes(x.v)) return l;
      this.p++;
      l = { k: 'bin', line, op: x.v, l, r: next() };
    }
  }

  private bitOr(): Expr {
    return this.binLevel(['|'], () => this.binLevel(['^'], () => this.binLevel(['&'], () => this.binLevel(['<<', '>>'], () => this.binLevel(['+', '-'], () => this.binLevel(['*', '/', '//', '%', '@'], () => this.factor()))))));
  }

  private factor(): Expr {
    const x = this.peek();
    if (x.k === 'op' && (x.v === '-' || x.v === '+' || x.v === '~')) {
      this.p++;
      return { k: 'unary', line: x.line, op: x.v, e: this.factor() };
    }
    return this.power();
  }

  private power(): Expr {
    const line = this.peek().line;
    let base: Expr;
    if (this.eat('await')) base = { k: 'await', line, e: this.primary() };
    else base = this.primary();
    if (this.eat('**')) return { k: 'bin', line, op: '**', l: base, r: this.factor() };
    return base;
  }

  private primary(): Expr {
    let e = this.atom();
    for (;;) {
      const x = this.peek();
      if (x.k !== 'op') return e;
      if (x.v === '.') {
        this.p++;
        const nt = this.peek();
        if (nt.k !== 'name') throw this.err('expected a name after "."');
        this.p++;
        e = { k: 'attr', line: x.line, obj: e, name: nt.v };
      } else if (x.v === '(') {
        this.p++;
        const a = this.callArgs();
        e = { k: 'call', line: e.line, fn: e, args: a.args, kw: a.kw };
      } else if (x.v === '[') {
        this.p++;
        e = { k: 'sub', line: x.line, obj: e, index: this.subscripts() };
        this.expect(']');
      } else return e;
    }
  }

  /** After `(`: positional, `*a`, `k=v`, `**k`, or one generator expression. Consumes `)`. */
  private callArgs(): { args: Expr[]; kw: Array<{ name: string | null; value: Expr }> } {
    const args: Expr[] = [];
    const kw: Array<{ name: string | null; value: Expr }> = [];
    while (!this.is(')')) {
      const line = this.peek().line;
      if (this.eat('**')) kw.push({ name: null, value: this.test() });
      else if (this.eat('*')) args.push({ k: 'star', line, e: this.test(), double: false });
      else if (this.peek().k === 'name' && this.is('=', 1)) {
        const name = this.peek().v;
        this.p += 2;
        kw.push({ name, value: this.test() });
      } else {
        const e = this.namedExpr();
        if (this.is('for') || (this.is('async') && this.is('for', 1))) args.push({ k: 'comp', line, kind: 'gen', elt: e, value: null, gens: this.compFor() });
        else args.push(e);
      }
      if (!this.eat(',')) break;
    }
    this.expect(')');
    return { args, kw };
  }

  private subscripts(): Expr {
    const line = this.peek().line;
    const one = (): Expr => {
      const l = this.peek().line;
      if (this.is('*')) return this.starOr(() => this.test());
      const a = this.is(':') ? null : this.namedExpr();
      if (!this.is(':')) return a ?? { k: 'const', line: l, v: 'None' };
      const parts: Array<Expr | null> = [a];
      while (this.eat(':')) parts.push(this.is(':') || this.is(']') || this.is(',') ? null : this.test());
      return { k: 'slice', line: l, parts };
    };
    const first = one();
    if (!this.is(',')) return first;
    const elts = [first];
    while (this.eat(',')) {
      if (this.is(']')) break;
      elts.push(one());
    }
    return { k: 'seq', line, kind: 'tuple', elts };
  }

  private compFor(): Gen[] {
    const gens: Gen[] = [];
    while (this.is('for') || (this.is('async') && this.is('for', 1))) {
      this.eat('async');
      this.p++;
      const target = this.targetList();
      this.expect('in');
      const iter = this.orTest();
      const ifs: Expr[] = [];
      while (this.eat('if')) ifs.push(this.orTestNoCond());
      gens.push({ target, iter, ifs });
    }
    return gens;
  }

  private orTestNoCond(): Expr {
    if (this.is('lambda')) return this.test();
    return this.orTest();
  }

  private atom(): Expr {
    const x = this.peek();
    const line = x.line;
    if (x.k === 'num') {
      this.p++;
      return { k: 'num', line };
    }
    if (x.k === 'str') {
      let value = '';
      let fstr = false;
      const parts: Expr[] = [];
      while (this.peek().k === 'str') {
        const s = this.peek();
        this.p++;
        value += s.v;
        if (s.fstr === true) fstr = true;
        for (const part of s.parts ?? []) parts.push(parseSubExpr(part.src, part.line));
      }
      return { k: 'str', line, value, fstr, parts };
    }
    if (x.k === 'name') {
      if (x.v === 'None' || x.v === 'True' || x.v === 'False') {
        this.p++;
        return { k: 'const', line, v: x.v };
      }
      if (x.v === 'yield') return this.yieldExpr();
      if (KEYWORDS.has(x.v)) throw this.err('unexpected keyword');
      this.p++;
      return { k: 'name', line, id: x.v };
    }
    if (x.k === 'op') {
      if (x.v === '...') {
        this.p++;
        return { k: 'const', line, v: '...' };
      }
      if (x.v === '(') {
        this.p++;
        if (this.eat(')')) return { k: 'seq', line, kind: 'tuple', elts: [] };
        if (this.is('yield')) {
          const y = this.yieldExpr();
          this.expect(')');
          return y;
        }
        const first = this.starOr(() => this.namedExpr());
        if (this.is('for') || (this.is('async') && this.is('for', 1))) {
          const gens = this.compFor();
          this.expect(')');
          return { k: 'comp', line, kind: 'gen', elt: first, value: null, gens };
        }
        if (this.is(',')) {
          const elts = [first];
          while (this.eat(',')) {
            if (this.is(')')) break;
            elts.push(this.starOr(() => this.namedExpr()));
          }
          this.expect(')');
          return { k: 'seq', line, kind: 'tuple', elts };
        }
        this.expect(')');
        return first;
      }
      if (x.v === '[') {
        this.p++;
        if (this.eat(']')) return { k: 'seq', line, kind: 'list', elts: [] };
        const first = this.starOr(() => this.namedExpr());
        if (this.is('for') || (this.is('async') && this.is('for', 1))) {
          const gens = this.compFor();
          this.expect(']');
          return { k: 'comp', line, kind: 'list', elt: first, value: null, gens };
        }
        const elts = [first];
        while (this.eat(',')) {
          if (this.is(']')) break;
          elts.push(this.starOr(() => this.namedExpr()));
        }
        this.expect(']');
        return { k: 'seq', line, kind: 'list', elts };
      }
      if (x.v === '{') {
        this.p++;
        if (this.eat('}')) return { k: 'dict', line, items: [] };
        if (this.eat('**')) {
          const items: Array<{ key: Expr | null; value: Expr }> = [{ key: null, value: this.bitOr() }];
          return this.dictRest(line, items);
        }
        const first = this.starOr(() => this.namedExpr());
        if (this.eat(':')) {
          const value = this.test();
          if (this.is('for') || (this.is('async') && this.is('for', 1))) {
            const gens = this.compFor();
            this.expect('}');
            return { k: 'comp', line, kind: 'dict', elt: first, value, gens };
          }
          return this.dictRest(line, [{ key: first, value }]);
        }
        if (this.is('for') || (this.is('async') && this.is('for', 1))) {
          const gens = this.compFor();
          this.expect('}');
          return { k: 'comp', line, kind: 'set', elt: first, value: null, gens };
        }
        const elts = [first];
        while (this.eat(',')) {
          if (this.is('}')) break;
          elts.push(this.starOr(() => this.namedExpr()));
        }
        this.expect('}');
        return { k: 'seq', line, kind: 'set', elts };
      }
    }
    throw this.err('expected an expression');
  }

  private dictRest(line: number, items: Array<{ key: Expr | null; value: Expr }>): Expr {
    while (this.eat(',')) {
      if (this.is('}')) break;
      if (this.eat('**')) {
        items.push({ key: null, value: this.bitOr() });
        continue;
      }
      const key = this.test();
      this.expect(':');
      items.push({ key, value: this.test() });
    }
    this.expect('}');
    return { k: 'dict', line, items };
  }
}

function parseSubExpr(src: string, line: number): Expr {
  const p = new Parser(tokenize(src, line, true), src);
  return p.starExprList();
}

// ---------------------------------------------------------------------------------------------
// Tree walking helpers

function exprKids(e: Expr): Expr[] {
  switch (e.k) {
    case 'attr':
      return [e.obj];
    case 'call':
      return [e.fn, ...e.args, ...e.kw.map((k) => k.value)];
    case 'sub':
      return [e.obj, e.index];
    case 'slice':
      return e.parts.filter((x): x is Expr => x !== null);
    case 'bin':
      return [e.l, e.r];
    case 'bool':
      return [...e.vals];
    case 'cmp':
      return [e.first, ...e.rest];
    case 'unary':
    case 'await':
    case 'star':
      return [e.e];
    case 'ifexp':
      return [e.test, e.body, e.orelse];
    case 'lambda':
      return [...e.params.flatMap((p) => (p.def === null ? [] : [p.def])), e.body];
    case 'seq':
      return [...e.elts];
    case 'dict':
      return e.items.flatMap((i) => (i.key === null ? [i.value] : [i.key, i.value]));
    case 'comp':
      return [e.elt, ...(e.value === null ? [] : [e.value]), ...e.gens.flatMap((g) => [g.target, g.iter, ...g.ifs])];
    case 'yield':
      return e.e === null ? [] : [e.e];
    case 'walrus':
      return [e.value];
    case 'str':
      return [...e.parts];
    default:
      return [];
  }
}

type Node = Stmt | Expr;

function stmtKids(s: Stmt): Node[] {
  switch (s.k) {
    case 'expr':
      return [s.e];
    case 'assign':
      return [...s.targets, ...(s.value === null ? [] : [s.value])];
    case 'aug':
      return [s.target, s.value];
    case 'return':
    case 'raise':
      return s.e === null ? [] : [s.e];
    case 'if':
    case 'while':
      return [s.test, ...s.body, ...s.orelse];
    case 'for':
      return [s.target, s.iter, ...s.body, ...s.orelse];
    case 'try':
      return [...s.body, ...s.handlers.flatMap((h) => [...(h.type === null ? [] : [h.type]), ...h.body]), ...s.orelse, ...s.final];
    case 'with':
      return [...s.items.flatMap((i) => [i.e, ...(i.as === null ? [] : [i.as])]), ...s.body];
    case 'match':
      return [s.subject, ...s.cases.flatMap((c) => [...(c.guard === null ? [] : [c.guard]), ...c.body])];
    case 'other':
      return [...s.es];
    case 'def':
      return [...s.body];
    case 'class':
      return [...s.body];
    default:
      return [];
  }
}

const isStmt = (n: Node): n is Stmt =>
  ['expr', 'assign', 'aug', 'return', 'raise', 'pass', 'break', 'continue', 'import', 'if', 'while', 'for', 'try', 'with', 'match', 'other', 'def', 'class'].includes(n.k) &&
  !(n.k === 'str' || n.k === 'name');

function kidsOf(n: Node): Node[] {
  return isStmt(n) ? stmtKids(n) : exprKids(n);
}

/** Every node under `roots`, not entering nested classes, nor (when `fns` is false) nested defs and lambdas. */
function visit(roots: ReadonlyArray<Node>, fn: (n: Node) => void, fns = true): void {
  const go = (n: Node): void => {
    fn(n);
    if (n.k === 'class') return;
    if (!fns && (n.k === 'def' || n.k === 'lambda')) return;
    for (const k of kidsOf(n)) go(k);
  };
  for (const r of roots) go(r);
}

const nameOf = (e: Expr): string | null => (e.k === 'name' ? e.id : e.k === 'attr' ? e.name : e.k === 'sub' ? nameOf(e.obj) : e.k === 'call' ? nameOf(e.fn) : null);
const decoratorNames = (d: ReadonlyArray<Expr>): string[] => d.map((x) => (x.k === 'call' ? nameOf(x.fn) : nameOf(x)) ?? '');

const isRefuse = (e: Expr): boolean => e.k === 'call' && ((e.fn.k === 'name' && e.fn.id === 'refuse') || (e.fn.k === 'attr' && e.fn.name === 'refuse' && e.fn.obj.k === 'name' && e.fn.obj.id === 'odyssey'));
const isExit = (s: Stmt): boolean => s.k === 'return' || s.k === 'raise' || (s.k === 'expr' && isRefuse(s.e));
const withoutDoc = (body: ReadonlyArray<Stmt>): ReadonlyArray<Stmt> => (body[0]?.k === 'expr' && body[0].e.k === 'str' ? body.slice(1) : body);
const isEmptyBody = (body: ReadonlyArray<Stmt>): boolean => withoutDoc(body).every((s) => s.k === 'pass' || (s.k === 'expr' && s.e.k === 'const' && s.e.v === '...'));

/** Names assigned in a function body (not in nested functions, classes or comprehensions), with counts. */
function assignedNames(body: ReadonlyArray<Stmt>): Map<string, number> {
  const out = new Map<string, number>();
  const add = (n: string, by = 1): void => {
    out.set(n, (out.get(n) ?? 0) + by);
  };
  const targets = (t: Expr, by: number): void => {
    if (t.k === 'name') add(t.id, by);
    else if (t.k === 'seq') for (const x of t.elts) targets(x, by);
    else if (t.k === 'star') targets(t.e, by);
  };
  const go = (n: Node): void => {
    if (n.k === 'class' || n.k === 'lambda' || n.k === 'comp') return;
    if (n.k === 'def') {
      add(n.name);
      return;
    }
    if (n.k === 'assign') for (const t of n.targets) targets(t, 1);
    if (n.k === 'aug') targets(n.target, 2);
    if (n.k === 'for') targets(n.target, 2);
    if (n.k === 'with') for (const i of n.items) if (i.as !== null) targets(i.as, 2);
    if (n.k === 'try') for (const h of n.handlers) if (h.name !== null) add(h.name, 2);
    if (n.k === 'walrus') add(n.target, 2);
    for (const k of kidsOf(n)) go(k);
  };
  for (const s of body) go(s);
  return out;
}

const MARKER_BASES = new Set(['object', 'ABC', 'Protocol', 'Generic', 'NamedTuple', 'TypedDict']);
const ENUM_BASES = new Set(['Enum', 'IntEnum', 'StrEnum', 'Flag', 'IntFlag', 'ReprEnum']);

/** An annotation as `declaredType` reports it (see the header). */
function normType(text: string | null): string | null {
  if (text === null) return null;
  let t = text.trim();
  for (let n = 0; n < 8; n++) {
    const before = t;
    t = t.replace(/^(['"])(.*)\1$/, '$2').trim();
    t = t.replace(/^typing\./, '').replace(/^t\./, '');
    const opt = /^Optional\[(.*)\]$/.exec(t);
    if (opt?.[1] !== undefined) t = opt[1].trim();
    const parts = splitTop(t, '|').map((x) => x.trim());
    if (parts.length > 1) {
      const rest = parts.filter((x) => x !== 'None');
      if (rest.length === 1 && rest[0] !== undefined) t = rest[0];
    }
    const cv = /^(?:ClassVar|Final|Annotated)\[(.*)\]$/.exec(t);
    if (cv?.[1] !== undefined) t = splitTop(cv[1], ',')[0]?.trim() ?? t;
    if (t === before) break;
  }
  if (t === '' || t === 'Any' || t === 'None') return null;
  return t;
}

function splitTop(s: string, sep: string): string[] {
  const out: string[] = [];
  let d = 0;
  let cur = '';
  for (const ch of s) {
    if (ch === '[' || ch === '(') d++;
    if (ch === ']' || ch === ')') d--;
    if (ch === sep && d === 0) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

/** The item type of an annotated collection: `list[X]` → X; with `values`, `dict[K, V]` → V. */
function itemType(t: string | null, values = false): string | null {
  if (t === null) return null;
  const m = /^(?:typing\.)?(?:list|List|Sequence|MutableSequence|Iterable|Iterator|Collection|set|Set|frozenset|FrozenSet|tuple|Tuple|deque|Deque|dict|Dict|Mapping|MutableMapping)\[(.*)\]$/.exec(t);
  if (m?.[1] === undefined) return null;
  const args = splitTop(m[1], ',').map((x) => x.trim());
  const isMap = /^(?:typing\.)?(?:dict|Dict|Mapping|MutableMapping)\[/.test(t);
  if (isMap) return values ? normType(args[1] ?? null) : normType(args[0] ?? null);
  if (values) return null;
  return normType(args[0] ?? null);
}

// ---------------------------------------------------------------------------------------------
// Facts

type Call = NonNullable<CodeMethod['calls']>[number];

type Bind =
  | { readonly k: 'self' }
  | { readonly k: 'cls' }
  | { readonly k: 'param'; readonly type: string | null }
  | { readonly k: 'local'; readonly type: string | null }
  | { readonly k: 'each'; readonly field: string; readonly stops: boolean }
  | { readonly k: 'alias'; readonly via: 'field' | 'lookup'; readonly field: string };

interface Ctx {
  readonly guarded: boolean;
  readonly returned: boolean;
  readonly env: Map<string, Bind>;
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
  /** Fields set from an annotated parameter, with that parameter's type. */
  paramTypes: Map<string, string>;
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
  paramTypes: new Map(),
});

const COLLECT = new Set(['append', 'add', 'extend', 'insert', 'appendleft', 'extendleft', 'put', 'push', 'setdefault', 'update']);
const STOP_FNS = new Set(['any', 'all', 'next']);
const COPY_FNS = new Set(['list', 'tuple', 'sorted', 'reversed', 'set', 'frozenset', 'enumerate', 'iter']);
const VIEWS = new Set(['values', 'items', 'copy']);
const TYPE_GETTERS = new Set(['get_type', 'get_kind', 'getType', 'getKind']);
const isCaps = (s: string): boolean => /^[A-Z][A-Z0-9_]*$/.test(s);

interface World {
  readonly known: ReadonlySet<string>;
  readonly enums: ReadonlySet<string>;
}

interface ClassFacts {
  readonly name: string;
  readonly instanceFields: ReadonlySet<string>;
  readonly staticFields: ReadonlySet<string>;
  readonly fieldTypes: ReadonlyMap<string, string | null>;
  /** Methods of the class and its learner bases. */
  readonly methodNames: ReadonlySet<string>;
}

type Setters = ReadonlyMap<string, ReadonlyArray<{ readonly field: string; readonly index: number; readonly param: string }>>;

class MethodWalker {
  readonly f = emptyFacts();
  private readonly assigned: Map<string, number>;
  private readonly stopComps = new Set<Expr>();

  constructor(
    private readonly cls: ClassFacts,
    private readonly w: World,
    body: ReadonlyArray<Stmt>,
    /** Stores a call makes: own setters (`self.set_x(p)`) and the base constructor (`super().__init__`). */
    private readonly setters: Setters | null = null,
    private readonly baseInit: ReadonlyArray<{ readonly field: string; readonly index: number; readonly param: string }> | null = null,
  ) {
    this.assigned = assignedNames(body);
  }

  private reassigned(name: string): boolean {
    return (this.assigned.get(name) ?? 0) > 1;
  }

  walkBody(body: ReadonlyArray<Stmt>, params: ReadonlyArray<Param>, first: 'self' | 'cls' | null): void {
    const env = new Map<string, Bind>();
    params.forEach((p, i) => {
      if (i === 0 && first !== null) env.set(p.name, { k: first });
      else env.set(p.name, { k: 'param', type: normType(p.ann) });
    });
    this.block(body, { guarded: false, returned: false, env });
  }

  private isSelf(e: Expr, env: ReadonlyMap<string, Bind>): boolean {
    return e.k === 'name' && env.get(e.id)?.k === 'self';
  }

  private isClassRef(e: Expr, env: ReadonlyMap<string, Bind>): boolean {
    return e.k === 'name' && (env.get(e.id)?.k === 'cls' || (e.id === this.cls.name && !env.has(e.id)));
  }

  /** The field an expression is: `self.f`, `cls.f` / `Own.f` for a class attribute, or a field alias. */
  private field(e: Expr, env: ReadonlyMap<string, Bind>): string | null {
    if (e.k === 'attr') {
      if (this.isSelf(e.obj, env) && !(this.cls.methodNames.has(e.name) && !this.cls.instanceFields.has(e.name))) return e.name;
      if (this.isClassRef(e.obj, env) && this.cls.staticFields.has(e.name)) return e.name;
      return null;
    }
    if (e.k === 'name') {
      const b = env.get(e.id);
      return b?.k === 'alias' && b.via === 'field' ? b.field : null;
    }
    return null;
  }

  /** A field holding a container (not one of the learner's classes, whose `get` is its own method). */
  private container(f: string | null): string | null {
    if (f === null) return null;
    const t = this.cls.fieldTypes.get(f);
    return t !== undefined && t !== null && this.w.known.has(t) ? null : f;
  }

  /** An item looked up in a held map: `self.f[k]`, `self.f.get(k)`, or a local bound to one. */
  private lookup(e: Expr, env: ReadonlyMap<string, Bind>): string | null {
    if (e.k === 'sub' && e.index.k !== 'slice') return this.container(this.field(e.obj, env));
    if (e.k === 'call' && e.fn.k === 'attr' && e.fn.name === 'get' && e.args.length >= 1) return this.container(this.field(e.fn.obj, env));
    if (e.k === 'name') {
      const b = env.get(e.id);
      if (b?.k === 'alias' && b.via === 'lookup') return b.field;
    }
    return null;
  }

  /** The list kept under a key in a held map: `self.f[k]`, `self.f.get(k, [])`, `self.f.setdefault(k, [])`. */
  private keyedList(e: Expr, env: ReadonlyMap<string, Bind>): string | null {
    if (e.k === 'call' && e.fn.k === 'attr' && e.fn.name === 'setdefault' && e.args.length >= 1) return this.container(this.field(e.fn.obj, env));
    return this.lookup(e, env);
  }

  /** The held collection a loop walks: `self.f`, its values/items/copy, a sorted/list copy, a slice, the list under a key. */
  private held(e: Expr, env: ReadonlyMap<string, Bind>): string | null {
    const direct = this.field(e, env);
    if (direct !== null) return direct;
    if (e.k === 'call' && e.fn.k === 'attr' && VIEWS.has(e.fn.name) && e.args.length === 0) return this.held(e.fn.obj, env);
    if (e.k === 'call' && e.fn.k === 'name' && COPY_FNS.has(e.fn.id) && !env.has(e.fn.id) && e.args[0] !== undefined) return this.held(e.args[0], env);
    if (e.k === 'sub' && e.index.k === 'slice') return this.held(e.obj, env);
    return this.keyedList(e, env);
  }

  /** The item type of a typed parameter or local walked by a loop. */
  private heldType(e: Expr, env: ReadonlyMap<string, Bind>): string | null {
    if (e.k === 'name') {
      const b = env.get(e.id);
      return b?.k === 'param' || b?.k === 'local' ? itemType(b.type) : null;
    }
    if (e.k === 'call' && e.fn.k === 'attr' && e.fn.name === 'values' && e.fn.obj.k === 'name') {
      const b = env.get(e.fn.obj.id);
      return b?.k === 'param' || b?.k === 'local' ? itemType(b.type, true) : null;
    }
    if (e.k === 'call' && e.fn.k === 'name' && COPY_FNS.has(e.fn.id) && e.args[0] !== undefined) return this.heldType(e.args[0], env);
    return null;
  }

  /** The learner class `e` constructs, if any. */
  constructed(e: Expr, env: ReadonlyMap<string, Bind>): string | null {
    if (e.k !== 'call') return null;
    if (e.fn.k === 'name') {
      const b = env.get(e.fn.id);
      if (b?.k === 'cls') return this.cls.name;
      if (b === undefined && this.w.known.has(e.fn.id)) return e.fn.id;
      return null;
    }
    if (e.fn.k === 'attr' && e.fn.obj.k === 'name' && !env.has(e.fn.obj.id) && !this.w.known.has(e.fn.obj.id) && this.w.known.has(e.fn.name)) return e.fn.name;
    return null;
  }

  /** The learner classes constructed as items of a collection expression. */
  private made(e: Expr, env: ReadonlyMap<string, Bind>): string[] {
    const c = this.constructed(e, env);
    if (c !== null) return [c];
    if (e.k === 'seq') return e.elts.flatMap((x) => this.made(x, env));
    if (e.k === 'dict') return e.items.flatMap((x) => this.made(x.value, env));
    if (e.k === 'comp') return this.made(e.value ?? e.elt, env);
    if (e.k === 'star') return this.made(e.e, env);
    return [];
  }

  private addBuild(field: string, classes: string[], line: number): void {
    if (classes.length === 0) return;
    const had = this.f.builds.find((b) => b.field === field);
    if (had !== undefined) had.classes.push(...classes);
    else this.f.builds.push({ field, classes: [...classes], line });
  }

  private typeField(e: Expr): boolean {
    if (e.k === 'attr') return e.name === 'type' || e.name === 'kind' || (e.name === '__name__' && e.obj.k === 'call' && e.obj.fn.k === 'name' && e.obj.fn.id === 'type') || (e.name === '__name__' && e.obj.k === 'attr' && e.obj.name === '__class__');
    if (e.k === 'call' && e.fn.k === 'attr') return e.args.length === 0 && TYPE_GETTERS.has(e.fn.name);
    return false;
  }

  private literal(e: Expr): boolean {
    if (e.k === 'str') return !e.fstr;
    if (e.k === 'attr' && e.obj.k === 'name') return this.w.enums.has(e.obj.id) || isCaps(e.name);
    if (e.k === 'attr' && e.name === 'value') return this.literal(e.obj);
    if (e.k === 'seq') return e.elts.length > 0 && e.elts.every((x) => this.literal(x));
    return false;
  }

  private isTypeCall(e: Expr): boolean {
    return (e.k === 'call' && e.fn.k === 'name' && e.fn.id === 'type' && e.args.length === 1) || (e.k === 'attr' && e.name === '__class__');
  }

  private canStop(body: ReadonlyArray<Stmt>): boolean {
    const go = (n: Node, depth: number): boolean => {
      if (n.k === 'return') return true;
      if (n.k === 'break') return depth === 0;
      if (n.k === 'def' || n.k === 'class' || n.k === 'lambda') return false;
      const inner = n.k === 'for' || n.k === 'while' ? depth + 1 : depth;
      return kidsOf(n).some((k) => go(k, inner));
    };
    return body.some((s) => go(s, 0));
  }

  /** `x = x.next` inside a loop: following a chain of objects. */
  private scanFollows(s: Stmt): void {
    visit(
      [s],
      (n) => {
        if (n.k !== 'assign' || n.value === null || n.targets.length !== 1) return;
        const l = n.targets[0];
        const r = n.value;
        if (l?.k === 'name' && r.k === 'attr' && r.obj.k === 'name' && r.obj.id === l.id) this.f.follows.push({ field: r.name, line: n.line });
      },
      false,
    );
  }

  private earlyExit(s: Stmt): boolean {
    if (s.k !== 'if') return false;
    return s.body.some(isExit) || s.orelse.some(isExit);
  }

  private block(stmts: ReadonlyArray<Stmt>, ctx: Ctx): void {
    let after = false;
    for (const st of stmts) {
      this.stmt(st, { ...ctx, guarded: ctx.guarded || after, returned: false });
      if (this.earlyExit(st)) after = true;
    }
  }

  private bindTarget(t: Expr, env: Map<string, Bind>, b: Bind): void {
    if (t.k === 'name') env.set(t.id, b);
    else if (t.k === 'seq') for (const x of t.elts) this.bindTarget(x, env, { k: 'local', type: null });
    else if (t.k === 'star') this.bindTarget(t.e, env, { k: 'local', type: null });
  }

  /** A loop or comprehension variable over `iter`: an item of a held collection, or of a typed one. */
  private bindLoop(target: Expr, iter: Expr, env: Map<string, Bind>, stops: boolean): void {
    const coll = this.held(iter, env);
    const ty = coll === null ? this.heldType(iter, env) : null;
    const item = coll !== null ? ({ k: 'each', field: coll, stops } as const) : ({ k: 'local', type: ty } as const);
    if (target.k === 'name') env.set(target.id, item);
    else if (target.k === 'seq') {
      // `for k, v in self.f.items()` / `enumerate(self.f)`: the last name is the item.
      target.elts.forEach((x, i) => {
        if (i === target.elts.length - 1) this.bindTarget(x, env, item);
        else this.bindTarget(x, env, { k: 'local', type: null });
      });
    }
  }

  private stmt(s: Stmt, ctx: Ctx): void {
    const base = { ...ctx, returned: false };
    const env = ctx.env;
    switch (s.k) {
      case 'expr':
        this.expr(s.e, base);
        return;
      case 'assign':
        if (s.value !== null) this.expr(s.value, base);
        for (const t of s.targets) {
          this.assignTo(t, s.value, '=', s.line, s.ann, env);
          this.expr(t, base);
        }
        return;
      case 'aug':
        this.expr(s.value, base);
        this.assignTo(s.target, s.value, s.op, s.line, null, env);
        this.expr(s.target, base);
        return;
      case 'return':
        if (s.e !== null) this.expr(s.e, { ...base, returned: true });
        return;
      case 'raise':
        if (s.e !== null) this.expr(s.e, base);
        return;
      case 'if': {
        const inner = { ...base, guarded: true };
        this.expr(s.test, inner);
        this.block(s.body, inner);
        this.block(s.orelse, inner);
        return;
      }
      case 'while': {
        const inner = { ...base, guarded: true };
        this.expr(s.test, inner);
        this.block(s.body, inner);
        this.block(s.orelse, inner);
        this.scanFollows(s);
        return;
      }
      case 'for': {
        const inner = { ...base, guarded: true };
        this.expr(s.iter, inner);
        this.bindLoop(s.target, s.iter, env, this.canStop(s.body));
        this.block(s.body, inner);
        this.block(s.orelse, inner);
        this.scanFollows(s);
        return;
      }
      case 'try':
        this.block(s.body, base);
        for (const h of s.handlers) {
          if (h.type !== null) this.expr(h.type, base);
          if (h.name !== null) env.set(h.name, { k: 'local', type: null });
          this.block(h.body, { ...base, guarded: true });
        }
        this.block(s.orelse, base);
        this.block(s.final, base);
        return;
      case 'with':
        for (const i of s.items) {
          this.expr(i.e, base);
          if (i.as !== null) this.bindTarget(i.as, env, { k: 'local', type: null });
        }
        this.block(s.body, base);
        return;
      case 'match': {
        if (this.typeField(s.subject)) this.f.typeChecks.push({ line: s.line, text: 'switch on a type field' });
        this.expr(s.subject, base);
        const inner = { ...base, guarded: true };
        for (const c of s.cases) {
          for (const n of c.classNames) if (this.w.known.has(n)) this.f.typeChecks.push({ line: c.line, text: `case ${n}() class pattern` });
          if (c.guard !== null) this.expr(c.guard, inner);
          this.block(c.body, inner);
        }
        return;
      }
      case 'other':
        for (const e of s.es) this.expr(e, base);
        return;
      case 'def': {
        // A nested function closes over `self`: what it does is this method's.
        const fenv = new Map(env);
        for (const p of s.params) fenv.set(p.name, { k: 'local', type: normType(p.ann) });
        env.set(s.name, { k: 'local', type: null });
        this.block(s.body, { ...base, env: fenv });
        return;
      }
      default:
        return;
    }
  }

  /** A target set to a value: writes, stores, newOf, builds, collects, paramWrites, local bindings. */
  private assignTo(t: Expr, value: Expr | null, op: string, line: number, ann: string | null, env: Map<string, Bind>): void {
    if (t.k === 'seq') {
      const vs = value?.k === 'seq' && value.elts.length === t.elts.length ? value.elts : null;
      t.elts.forEach((x, i) => this.assignTo(x, vs?.[i] ?? null, op, line, null, env));
      return;
    }
    if (t.k === 'star') {
      this.assignTo(t.e, null, op, line, null, env);
      return;
    }
    if (t.k === 'name') {
      if (op !== '=') return;
      if (ann !== null) {
        env.set(t.id, { k: 'local', type: normType(ann) });
        return;
      }
      const b = env.get(t.id);
      // An annotation declares the name's type for the whole function.
      if (b?.k === 'local' && b.type !== null) return;
      if (b?.k === 'param' || b?.k === 'self' || b?.k === 'cls') {
        env.set(t.id, { k: 'local', type: null });
        return;
      }
      let nb: Bind = { k: 'local', type: null };
      if (value !== null && !this.reassigned(t.id)) {
        const f = this.field(value, env);
        const l = f === null ? this.lookup(value, env) : null;
        if (f !== null) nb = { k: 'alias', via: 'field', field: f };
        else if (l !== null) nb = { k: 'alias', via: 'lookup', field: l };
      }
      env.set(t.id, nb);
      return;
    }
    if (t.k === 'attr' && this.isSelf(t.obj, env)) {
      this.f.writes.add(t.name);
      if (op !== '=' || value === null) return;
      const p = value.k === 'name' ? value : value.k === 'bool' && value.op === 'or' && value.vals[0]?.k === 'name' ? value.vals[0] : null;
      const pb = p === null ? undefined : env.get(p.id);
      if (p !== null && pb?.k === 'param') {
        this.f.stores.push({ field: t.name, param: p.id, line });
        if (pb.type !== null && !this.f.paramTypes.has(t.name)) this.f.paramTypes.set(t.name, pb.type);
      }
      const made = this.constructed(value, env);
      if (made !== null && !this.f.newOf.has(t.name)) this.f.newOf.set(t.name, made);
      if (made === null) this.addBuild(t.name, this.made(value, env), line);
      return;
    }
    if (t.k === 'sub' && op === '=' && value !== null) {
      const f = this.field(t.obj, env);
      if (f !== null) {
        if (value.k === 'name' && env.get(value.id)?.k === 'param') this.f.collects.push({ field: f, param: value.id, line, onThis: true });
        this.addBuild(f, this.made(value, env), line);
      }
      return;
    }
    if (t.k === 'attr' && t.obj.k === 'name' && env.get(t.obj.id)?.k === 'param') this.f.paramWrites.push({ param: t.obj.id, field: t.name, line });
  }

  private collect(field: string, method: string, args: ReadonlyArray<Expr>, line: number, env: ReadonlyMap<string, Bind>, onThis: boolean): void {
    const vals = method === 'setdefault' ? args.slice(1) : method === 'insert' ? args.slice(1) : args;
    for (const a of vals) {
      if (a.k === 'name' && (!onThis || env.get(a.id)?.k === 'param')) this.f.collects.push({ field, param: a.id, line, onThis });
      if (onThis && (a.k === 'seq' || a.k === 'dict')) for (const x of a.k === 'seq' ? a.elts : a.items.map((i) => i.value)) if (x.k === 'name' && env.get(x.id)?.k === 'param') this.f.collects.push({ field, param: x.id, line, onThis });
    }
    if (onThis) this.addBuild(field, vals.flatMap((a) => this.made(a, env)), line);
  }

  private call(c: CallExpr, ctx: Ctx): void {
    const g = ctx.guarded;
    const env = ctx.env;
    const fn = c.fn;
    if (fn.k === 'name') {
      const b = env.get(fn.id);
      if (b?.k === 'each') {
        this.f.calls.push({ via: 'each', field: b.field, method: '()', line: c.line, guarded: true, stops: b.stops });
        return;
      }
      if (b === undefined && (fn.id === 'isinstance' || fn.id === 'issubclass') && c.args[1] !== undefined) {
        const t = c.args[1];
        const names = (t.k === 'seq' ? t.elts : [t]).map((x) => nameOf(x) ?? '?');
        this.f.typeChecks.push({ line: c.line, text: `${fn.id} ${names.join(', ')}` });
      }
      if (b === undefined && STOP_FNS.has(fn.id)) for (const a of c.args) if (a.k === 'comp') this.stopComps.add(a);
      if (b === undefined && (fn.id === 'map' || fn.id === 'filter') && c.args[0]?.k === 'lambda' && c.args[1] !== undefined) {
        const coll = this.held(c.args[1], env);
        const lam = c.args[0];
        const p0 = lam.params[0];
        if (coll !== null && p0 !== undefined) {
          const lenv = new Map(env);
          lenv.set(p0.name, { k: 'each', field: coll, stops: false });
          this.expr(lam.body, { guarded: true, returned: false, env: lenv });
          this.handled.add(lam);
        }
      }
      return;
    }
    if (fn.k === 'attr') {
      const obj = fn.obj;
      const method = fn.name;
      // super().m(…) / Base.m(self, …): the base's code, not a call on a held object.
      const isSuper = obj.k === 'call' && obj.fn.k === 'name' && obj.fn.id === 'super';
      const baseCall = obj.k === 'name' && !env.has(obj.id) && this.w.known.has(obj.id) && c.args[0] !== undefined && this.isSelf(c.args[0], env);
      if (isSuper || baseCall) {
        if (method === '__init__' && this.baseInit !== null) {
          const args = baseCall ? c.args.slice(1) : c.args;
          for (const st of this.baseInit) {
            const a = args[st.index] ?? c.kw.find((k) => k.name === st.param)?.value;
            if (a?.k === 'name' && env.get(a.id)?.k === 'param') this.f.stores.push({ field: st.field, param: a.id, line: c.line });
          }
        }
        return;
      }
      if (this.isSelf(obj, env)) {
        if (this.cls.instanceFields.has(method) && !this.cls.methodNames.has(method)) {
          this.f.calls.push({ via: 'field', field: method, method: '()', line: c.line, guarded: g });
          return;
        }
        if (this.setters !== null)
          for (const st of this.setters.get(method) ?? []) {
            const a = c.args[st.index] ?? c.kw.find((k) => k.name === st.param)?.value;
            if (a?.k === 'name' && env.get(a.id)?.k === 'param') this.f.stores.push({ field: st.field, param: a.id, line: c.line });
          }
        this.f.calls.push({ via: 'self', field: '', method, line: c.line, guarded: g });
        return;
      }
      if (this.isClassRef(obj, env)) return; // cls.m() / Own.m(): a class-level call
      const f = this.field(obj, env);
      if (f !== null) {
        if (COLLECT.has(method)) this.collect(f, method, c.args, c.line, env, true);
        this.f.calls.push({ via: 'field', field: f, method, line: c.line, guarded: g });
        return;
      }
      const b = obj.k === 'name' ? env.get(obj.id) : undefined;
      if (b?.k === 'each') {
        this.f.calls.push({ via: 'each', field: b.field, method, line: c.line, guarded: true, stops: b.stops });
        return;
      }
      const keyed = COLLECT.has(method) ? this.keyedList(obj, env) : null;
      if (keyed !== null) this.collect(keyed, method, c.args, c.line, env, true);
      const looked = this.lookup(obj, env);
      if (looked !== null) {
        this.f.calls.push({ via: 'lookup', field: looked, method, line: c.line, guarded: g });
        return;
      }
      if (keyed !== null) return;
      if (obj.k === 'attr' && !this.isSelf(obj.obj, env) && !this.isStaticRef(obj.obj, env)) {
        this.f.calls.push({ via: 'member', field: obj.name, method, line: c.line, guarded: g });
        if (COLLECT.has(method) && this.field(obj, env) === null) this.collect(obj.name, method, c.args, c.line, env, false);
        return;
      }
      if (b?.k === 'param' || b?.k === 'local') {
        if (b.type !== null) this.f.calls.push({ via: 'typed', field: (obj as { id: string }).id, method, line: c.line, guarded: g, declaredType: b.type });
      }
      return;
    }
    // `self.f[k](…)`, `self.f.get(k)(…)`: calling an item looked up in a held map.
    const looked = this.lookup(fn, env);
    if (looked !== null) this.f.calls.push({ via: 'lookup', field: looked, method: '()', line: c.line, guarded: g });
  }

  private readonly handled = new Set<Expr>();

  private isStaticRef(e: Expr, env: ReadonlyMap<string, Bind>): boolean {
    return e.k === 'name' && !env.has(e.id) && (this.w.known.has(e.id) || this.w.enums.has(e.id));
  }

  expr(e: Expr, ctx: Ctx): void {
    const env = ctx.env;
    const plain: Ctx = { ...ctx, returned: false };
    switch (e.k) {
      case 'attr':
        if (this.isSelf(e.obj, env) && !this.cls.methodNames.has(e.name)) this.f.fieldsUsed.add(e.name);
        this.expr(e.obj, plain);
        return;
      case 'call': {
        this.call(e, ctx);
        const made = this.constructed(e, env);
        if (made !== null) this.f.creates.push({ name: made, line: e.line, returned: ctx.returned });
        this.expr(e.fn, plain);
        for (const a of e.args) if (!this.handled.has(a)) this.expr(a, plain);
        for (const k of e.kw) this.expr(k.value, plain);
        return;
      }
      case 'cmp': {
        const all = [e.first, ...e.rest];
        e.ops.forEach((op, i) => {
          const l = all[i];
          const r = all[i + 1];
          if (l === undefined || r === undefined) return;
          if (op === '==' || op === '!=' || op === 'is' || op === 'is not') {
            if ((this.typeField(l) && this.literal(r)) || (this.typeField(r) && this.literal(l))) this.f.typeChecks.push({ line: e.line, text: 'type field compared with a literal' });
            else if (this.isTypeCall(l) || this.isTypeCall(r)) this.f.typeChecks.push({ line: e.line, text: 'type() comparison' });
          }
          if ((op === 'in' || op === 'not in') && this.typeField(l) && this.literal(r)) this.f.typeChecks.push({ line: e.line, text: 'type field compared with a literal' });
        });
        for (const k of all) this.expr(k, plain);
        return;
      }
      case 'bool':
        for (const v of e.vals) this.expr(v, { ...plain, guarded: true });
        return;
      case 'ifexp': {
        const inner = { ...ctx, guarded: true };
        this.expr(e.test, { ...inner, returned: false });
        this.expr(e.body, inner);
        this.expr(e.orelse, inner);
        return;
      }
      case 'lambda': {
        const lenv = new Map(env);
        for (const p of e.params) lenv.set(p.name, { k: 'local', type: normType(p.ann) });
        for (const p of e.params) if (p.def !== null) this.expr(p.def, plain);
        this.expr(e.body, { guarded: ctx.guarded, returned: true, env: lenv });
        return;
      }
      case 'comp': {
        const cenv = new Map(env);
        const stops = this.stopComps.has(e);
        e.gens.forEach((gn, i) => {
          this.expr(gn.iter, { ...plain, guarded: i > 0 || ctx.guarded, env: cenv });
          this.bindLoop(gn.target, gn.iter, cenv, stops);
          for (const x of gn.ifs) this.expr(x, { ...plain, guarded: true, env: cenv });
        });
        if (e.value !== null) this.expr(e.value, { ...plain, guarded: true, env: cenv });
        this.expr(e.elt, { ...plain, guarded: true, env: cenv });
        return;
      }
      case 'walrus':
        this.expr(e.value, plain);
        env.set(e.target, { k: 'local', type: null });
        return;
      case 'name':
      case 'const':
      case 'num':
        return;
      default:
        for (const k of exprKids(e)) this.expr(k, plain);
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Classes → CodeClass

const HARNESS = new Set(['odyssey.py', 'lld_main.py']);

interface MethodInfo {
  readonly def: FuncDef;
  readonly name: string;
  readonly kind: CodeMethod['kind'];
  readonly isStatic: boolean;
  /** What the first parameter is: the instance, the class, or nothing (a static method). */
  readonly first: 'self' | 'cls' | null;
  readonly isAbstract: boolean;
}

interface ClassInfo {
  readonly decl: ClassDef;
  readonly file: string;
  readonly baseNames: string[];
  readonly isDataclass: boolean;
  readonly isProtocol: boolean;
  readonly methods: MethodInfo[];
  /** Class-body attributes: name → line and value. */
  readonly statics: Map<string, { line: number; value: Expr | null }>;
  /** Instance fields declared in the class body (annotations), with their annotation and default. */
  readonly declared: Array<{ name: string; line: number; ann: string | null; value: Expr | null }>;
}

const isPrivateName = (n: string): boolean => n.startsWith('_') && !(n.startsWith('__') && n.endsWith('__'));

function methodInfo(def: FuncDef, isProtocol: boolean): MethodInfo {
  const decos = decoratorNames(def.decorators);
  const isStaticDeco = decos.includes('staticmethod');
  const isClassDeco = decos.includes('classmethod');
  const kind: CodeMethod['kind'] =
    def.name === '__init__' ? 'constructor' : decos.some((d) => d === 'property' || d === 'cached_property') ? 'get' : def.decorators.some((d) => d.k === 'attr' && (d.name === 'setter' || d.name === 'deleter')) ? 'set' : 'method';
  const first: MethodInfo['first'] = isStaticDeco ? null : isClassDeco || def.name === '__new__' || def.name === '__init_subclass__' ? 'cls' : 'self';
  const isAbstract = decos.includes('abstractmethod') || (isProtocol && isEmptyBody(def.body));
  return { def, name: kind === 'constructor' ? 'constructor' : def.name, kind, isStatic: isStaticDeco || isClassDeco || def.name === '__new__', first, isAbstract };
}

function factsToMethod(m: { name: string; line: number; kind: CodeMethod['kind']; isStatic: boolean; isPrivate: boolean; isAbstract: boolean }, f: Facts): CodeMethod {
  return {
    name: m.name,
    line: m.line,
    kind: m.kind,
    isStatic: m.isStatic,
    isPrivate: m.isPrivate,
    ...(m.isAbstract ? { isAbstract: true } : {}),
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

/** A creator: a learner class named as a value, or a lambda that constructs one. */
function makerOf(e: Expr, known: ReadonlySet<string>): string | null {
  if (e.k === 'name' && known.has(e.id)) return e.id;
  if (e.k === 'lambda' && e.body.k === 'call' && e.body.fn.k === 'name' && known.has(e.body.fn.id)) return e.body.fn.id;
  return null;
}

/** The creators in a table: a dict display, or `dict(k=…)`. */
function tableMakers(e: Expr | null, known: ReadonlySet<string>): string[] {
  if (e === null) return [];
  if (e.k === 'dict') return e.items.flatMap((i) => (i.key === null ? [] : [makerOf(i.value, known)])).filter((x): x is string => x !== null);
  if (e.k === 'call' && e.fn.k === 'name' && e.fn.id === 'dict') return e.kw.map((k) => makerOf(k.value, known)).filter((x): x is string => x !== null);
  return [];
}

/** Puts of creators into a table: `t[k] = maker`, `t.setdefault(k, maker)`, `t.update({…})`. */
function putMakers(roots: ReadonlyArray<Node>, target: (e: Expr) => boolean, known: ReadonlySet<string>): Array<{ make: string; line: number }> {
  const out: Array<{ make: string; line: number }> = [];
  visit(roots, (n) => {
    if (n.k === 'assign' && n.value !== null)
      for (const t of n.targets) {
        if (t.k !== 'sub' || !target(t.obj)) continue;
        const m = makerOf(n.value, known);
        if (m !== null) out.push({ make: m, line: n.line });
      }
    if (n.k === 'call' && n.fn.k === 'attr' && target(n.fn.obj)) {
      if (n.fn.name === 'setdefault' && n.args[1] !== undefined) {
        const m = makerOf(n.args[1], known);
        if (m !== null) out.push({ make: m, line: n.line });
      }
      if (n.fn.name === 'update' && n.args[0] !== undefined) for (const m of tableMakers(n.args[0], known)) out.push({ make: m, line: n.line });
    }
  });
  return out;
}

function directInitStores(def: FuncDef): Array<{ field: string; index: number; param: string }> {
  const params = def.params.slice(1);
  const out: Array<{ field: string; index: number; param: string }> = [];
  visit(def.body, (n) => {
    if (n.k !== 'assign' || n.value === null) return;
    for (const t of n.targets) {
      if (t.k === 'attr' && t.obj.k === 'name' && t.obj.id === def.params[0]?.name && n.value.k === 'name') {
        const v = n.value.id;
        const index = params.findIndex((p) => p.name === v);
        if (index >= 0) out.push({ field: t.name, index, param: v });
      }
    }
  });
  return out;
}

/** Reads the learner's Python files into language-neutral class facts. */
export function readPy(files: ReadonlyArray<{ readonly name: string; readonly content: string }>): ReadPy {
  const units: Array<{ file: string; body: Stmt[] }> = [];
  for (const file of files) {
    const base = file.name.split(/[\\/]/).pop() ?? file.name;
    if (HARNESS.has(base)) continue;
    try {
      units.push({ file: file.name, body: new Parser(tokenize(file.content), file.content).module() });
    } catch (e) {
      if (e instanceof PySyntaxError) return { ok: false, message: e.message, file: file.name, line: e.line };
      throw e;
    }
  }

  // Every class statement, wherever it is written.
  const all: Array<{ decl: ClassDef; file: string }> = [];
  for (const u of units) visit(u.body, (n) => {
    if (n.k === 'class') all.push({ decl: n, file: u.file });
  });
  // visit does not enter class bodies: walk nested ones explicitly.
  for (let i = 0; i < all.length; i++) {
    const it = all[i];
    if (it === undefined) continue;
    const nested: Array<{ decl: ClassDef; file: string }> = [];
    for (const s of it.decl.body) visit([s], (n) => {
      if (n.k === 'class' && n !== it.decl) nested.push({ decl: n, file: it.file });
    });
    all.splice(i + 1, 0, ...nested.filter((x) => !all.includes(x)));
  }
  const baseNamesOf = (d: ClassDef): string[] => d.bases.map((b) => nameOf(b.k === 'sub' ? b.obj : b) ?? '').filter((x) => x !== '');
  const enums = new Set<string>();
  const enumNames = (): void => {
    let changed = true;
    while (changed) {
      changed = false;
      for (const { decl } of all) if (!enums.has(decl.name) && baseNamesOf(decl).some((b) => ENUM_BASES.has(b) || enums.has(b))) {
        enums.add(decl.name);
        changed = true;
      }
    }
  };
  enumNames();
  const infos = new Map<string, ClassInfo>();
  for (const { decl, file } of all) {
    if (enums.has(decl.name) || infos.has(decl.name)) continue;
    const baseNames = baseNamesOf(decl);
    const decos = decoratorNames(decl.decorators);
    const isDataclass = decos.includes('dataclass') || baseNames.includes('NamedTuple') || baseNames.includes('TypedDict');
    const isProtocol = baseNames.includes('Protocol');
    const statics = new Map<string, { line: number; value: Expr | null }>();
    const declared: ClassInfo['declared'] = [];
    const methods: MethodInfo[] = [];
    for (const s of decl.body) {
      if (s.k === 'def') methods.push(methodInfo(s, isProtocol));
      if (s.k === 'assign') {
        for (const t of s.targets) {
          if (t.k !== 'name') continue;
          const classVar = s.ann !== null && /^(?:typing\.)?ClassVar\b/.test(s.ann);
          if (s.ann !== null && !classVar && (isDataclass || s.value === null)) declared.push({ name: t.id, line: s.line, ann: s.ann, value: s.value });
          else if (!statics.has(t.id)) statics.set(t.id, { line: s.line, value: s.value });
        }
      }
    }
    infos.set(decl.name, { decl, file, baseNames, isDataclass, isProtocol, methods, statics, declared });
  }
  const known = new Set(infos.keys());
  const world: World = { known, enums };
  const fileOf: Record<string, string> = {};
  for (const [name, info] of infos) fileOf[name] = info.file;

  const learnerBases = (c: ClassInfo): ClassInfo[] => c.baseNames.map((b) => infos.get(b)).filter((x): x is ClassInfo => x !== undefined);
  const ancestorsOf = (c: ClassInfo): ClassInfo[] => {
    const out: ClassInfo[] = [];
    const todo = learnerBases(c);
    while (todo.length > 0) {
      const p = todo.pop();
      if (p === undefined || p === c || out.includes(p)) continue;
      out.push(p);
      todo.push(...learnerBases(p));
    }
    return out;
  };

  // Instance fields per class, in the order they are first written.
  const ownFields = new Map<string, Array<{ name: string; line: number; ann: string | null }>>();
  for (const [name, c] of infos) {
    const list: Array<{ name: string; line: number; ann: string | null }> = c.declared.map((d) => ({ name: d.name, line: d.line, ann: d.ann }));
    for (const m of c.methods) {
      if (m.first !== 'self') continue;
      const self = m.def.params[0]?.name;
      if (self === undefined) continue;
      const add = (t: Expr, line: number, ann: string | null): void => {
        if (t.k === 'seq') for (const x of t.elts) add(x, line, null);
        else if (t.k === 'star') add(t.e, line, null);
        else if (t.k === 'attr' && t.obj.k === 'name' && t.obj.id === self) {
          const had = list.find((f) => f.name === t.name);
          if (had === undefined) list.push({ name: t.name, line, ann });
          else if (had.ann === null && ann !== null) had.ann = ann;
        }
      };
      visit(m.def.body, (n) => {
        if (n.k === 'assign') for (const t of n.targets) add(t, n.line, n.ann);
        if (n.k === 'aug') add(n.target, n.line, null);
      });
    }
    ownFields.set(name, list);
  }

  const classFacts = (c: ClassInfo): ClassFacts => {
    const instanceFields = new Set((ownFields.get(c.decl.name) ?? []).map((f) => f.name));
    const staticFields = new Set(c.statics.keys());
    const fieldTypes = new Map<string, string | null>();
    for (const f of ownFields.get(c.decl.name) ?? []) fieldTypes.set(f.name, normType(f.ann));
    const methodNames = new Set(c.methods.filter((m) => m.kind !== 'constructor').map((m) => m.name));
    for (const p of ancestorsOf(c)) {
      for (const f of ownFields.get(p.decl.name) ?? []) {
        instanceFields.add(f.name);
        if (!fieldTypes.has(f.name)) fieldTypes.set(f.name, normType(f.ann));
      }
      for (const s of p.statics.keys()) staticFields.add(s);
      for (const m of p.methods) if (m.kind !== 'constructor') methodNames.add(m.name);
    }
    return { name: c.decl.name, instanceFields, staticFields, fieldTypes, methodNames };
  };

  // Constructor stores per class, following super().__init__ into learner bases (for subclasses).
  const initStoresMemo = new Map<string, Array<{ field: string; index: number; param: string }>>();
  const initStores = (c: ClassInfo, seen: Set<string> = new Set()): Array<{ field: string; index: number; param: string }> => {
    const memo = initStoresMemo.get(c.decl.name);
    if (memo !== undefined) return memo;
    if (seen.has(c.decl.name)) return [];
    seen.add(c.decl.name);
    const init = c.methods.find((m) => m.kind === 'constructor');
    let out: Array<{ field: string; index: number; param: string }> = [];
    if (init !== undefined) {
      out = directInitStores(init.def);
      const params = init.def.params.slice(1).map((p) => p.name);
      const parent = learnerBases(c)[0];
      if (parent !== undefined) {
        const up = initStores(parent, seen);
        visit(init.def.body, (n) => {
          if (n.k !== 'call' || n.fn.k !== 'attr' || n.fn.name !== '__init__') return;
          const sup = n.fn.obj.k === 'call' && n.fn.obj.fn.k === 'name' && n.fn.obj.fn.id === 'super';
          const args = sup ? n.args : n.args.slice(1);
          for (const st of up) {
            const a = args[st.index] ?? n.kw.find((k) => k.name === st.param)?.value;
            if (a?.k === 'name' && params.includes(a.id)) out.push({ field: st.field, index: params.indexOf(a.id), param: a.id });
          }
        });
      }
    } else if (c.isDataclass) {
      out = dataclassInit(c).map((f, index) => ({ field: f.name, index, param: f.name }));
    } else {
      const parent = learnerBases(c)[0];
      if (parent !== undefined) out = initStores(parent, seen);
    }
    initStoresMemo.set(c.decl.name, out);
    return out;
  };
  const dataclassInit = (c: ClassInfo): ClassInfo['declared'] =>
    c.declared.filter((d) => !(d.value !== null && d.value.k === 'call' && nameOf(d.value.fn) === 'field' && d.value.kw.some((k) => k.name === 'init' && k.value.k === 'const' && k.value.v === 'False')));

  const isInterfaceInfo = (c: ClassInfo): boolean => {
    const ms = c.methods.filter((m) => m.kind !== 'constructor');
    return ms.length > 0 && ms.every((m) => m.isAbstract) && (ownFields.get(c.decl.name) ?? []).length === 0 && !c.isDataclass;
  };

  const classes: CodeClass[] = [];
  const creatorMaps: CreatorMap[] = [];
  for (const [name, c] of infos) {
    const cf = classFacts(c);
    const isInterface = isInterfaceInfo(c);
    const setters = new Map<string, Array<{ field: string; index: number; param: string }>>();
    const walk = (m: MethodInfo, withSetters: boolean): Facts => {
      const parent = learnerBases(c)[0];
      const w = new MethodWalker(cf, world, m.def.body, withSetters ? setters : null, m.kind === 'constructor' && parent !== undefined ? initStores(parent) : null);
      w.walkBody(m.def.body, m.def.params, m.first);
      w.f.params = m.def.params.slice(m.first === null ? 0 : 1).map((p) => p.name);
      const body = withoutDoc(m.def.body);
      w.f.throwsOnly = (body.length === 1 && body[0] !== undefined && isExit(body[0]) && body[0].k !== 'return') || (m.isAbstract && isEmptyBody(m.def.body));
      return w.f;
    };
    const walked = new Map<MethodInfo, Facts>();
    for (const m of c.methods) {
      if (m.kind === 'constructor') continue;
      const f = walk(m, false);
      walked.set(m, f);
      if (!m.isStatic && f.stores.length > 0) {
        const ps = m.def.params.slice(1);
        setters.set(m.name, [...(setters.get(m.name) ?? []), ...f.stores.map((st) => ({ field: st.field, index: ps.findIndex((p) => p.name === st.param), param: st.param }))]);
      }
    }
    const newOf = new Map<string, string>();
    const paramTypes = new Map<string, string>();
    const methods: CodeMethod[] = [];
    // A dataclass's implicit constructor: every init field is stored from its parameter.
    if (c.isDataclass && !c.methods.some((m) => m.kind === 'constructor') && c.declared.length > 0) {
      const f = emptyFacts();
      const w = new MethodWalker(cf, world, []);
      for (const d of c.declared) {
        f.writes.add(d.name);
        const v = d.value;
        let made: string | null = null;
        if (v !== null && v.k === 'call' && nameOf(v.fn) === 'field') {
          const fac = v.kw.find((k) => k.name === 'default_factory')?.value;
          if (fac !== undefined) made = fac.k === 'name' && known.has(fac.id) ? fac.id : fac.k === 'lambda' ? w.constructed(fac.body, new Map()) : null;
          if (fac?.k === 'lambda') {
            const items = fac.body;
            const ms = items.k === 'seq' || items.k === 'dict' ? (items.k === 'seq' ? items.elts : items.items.map((x) => x.value)).map((x) => w.constructed(x, new Map())).filter((x): x is string => x !== null) : [];
            if (ms.length > 0) f.builds.push({ field: d.name, classes: ms, line: d.line });
            for (const x of ms) f.creates.push({ name: x, line: d.line, returned: false });
          }
        } else if (v !== null) made = w.constructed(v, new Map());
        if (made !== null) {
          f.creates.push({ name: made, line: d.line, returned: false });
          newOf.set(d.name, made);
        }
      }
      for (const d of dataclassInit(c)) {
        f.params.push(d.name);
        f.stores.push({ field: d.name, param: d.name, line: d.line });
      }
      methods.push(factsToMethod({ name: 'constructor', line: c.decl.line, kind: 'constructor', isStatic: false, isPrivate: false, isAbstract: false }, f));
    }
    for (const m of c.methods) {
      const f = m.kind === 'constructor' ? walk(m, true) : (walked.get(m) ?? walk(m, false));
      for (const [k, v] of f.newOf) if (!newOf.has(k)) newOf.set(k, v);
      for (const [k, v] of f.paramTypes) if (!paramTypes.has(k)) paramTypes.set(k, v);
      methods.push(factsToMethod({ name: m.name, line: m.def.line, kind: m.kind, isStatic: m.isStatic, isPrivate: m.kind !== 'constructor' && isPrivateName(m.def.name), isAbstract: m.isAbstract }, f));
    }

    // staticSelf: a class attribute assigned an instance of the class by the accessor.
    let staticSelf: CodeClass['staticSelf'] = null;
    const makesSelf = (e: Expr, env: ReadonlyMap<string, Bind>, clsName: string | null): boolean => {
      let yes = false;
      visit([e], (n) => {
        if (n.k !== 'call') return;
        if (n.fn.k === 'name' && (n.fn.id === name || n.fn.id === clsName)) yes = true;
        if (n.fn.k === 'attr' && n.fn.name === '__new__' && n.args[0]?.k === 'name' && (n.args[0].id === clsName || n.args[0].id === name)) yes = true;
      });
      void env;
      return yes;
    };
    const accessors = c.methods.filter((m) => m.isStatic);
    for (const m of accessors) {
      const clsName = m.first === 'cls' ? (m.def.params[0]?.name ?? null) : null;
      visit(m.def.body, (n) => {
        if (staticSelf !== null || n.k !== 'assign' || n.value === null) return;
        for (const t of n.targets) {
          if (t.k === 'attr' && t.obj.k === 'name' && (t.obj.id === name || (clsName !== null && t.obj.id === clsName)) && makesSelf(n.value, new Map(), clsName)) staticSelf = { field: t.name, line: n.line };
        }
      });
      if (staticSelf !== null) break;
    }
    if (staticSelf === null) {
      // `Own.attr = Own()` at module level, read by a class or static method.
      const unit = units.find((u) => u.file === c.file);
      for (const s of unit?.body ?? []) {
        if (staticSelf !== null || s.k !== 'assign' || s.value === null) continue;
        for (const t of s.targets) {
          if (t.k !== 'attr' || t.obj.k !== 'name' || t.obj.id !== name || !makesSelf(s.value, new Map(), null)) continue;
          const attr = t.name;
          const read = accessors.some((m) => {
            let used = false;
            visit(m.def.body, (n) => {
              if (n.k === 'attr' && n.name === attr) used = true;
            });
            return used;
          });
          if (read) staticSelf = { field: attr, line: s.line };
        }
      }
    }

    const fields: CodeField[] = (ownFields.get(name) ?? []).map((f) => ({
      name: f.name,
      line: f.line,
      isPrivate: isPrivateName(f.name),
      newOf: newOf.get(f.name) ?? null,
      declaredType: normType(f.ann) ?? paramTypes.get(f.name) ?? null,
    }));

    let parent: string | null = null;
    const interfaces: string[] = [];
    for (const b of c.baseNames) {
      if (MARKER_BASES.has(b) || b === 'ABCMeta') continue;
      const bi = infos.get(b);
      if (bi !== undefined && isInterfaceInfo(bi)) interfaces.push(b);
      else if (parent === null) parent = b;
      else interfaces.push(b);
    }
    const creates: string[] = [];
    for (const m of methods) for (const x of m.creates ?? []) if (!creates.includes(x.name)) creates.push(x.name);
    // Class attributes that construct learner classes.
    const cw = new MethodWalker(cf, world, []);
    for (const [, s] of c.statics) if (s.value !== null) for (const x of [cw.constructed(s.value, new Map()), ...((s.value.k === 'seq' || s.value.k === 'dict') ? (s.value.k === 'seq' ? s.value.elts : s.value.items.map((i) => i.value)).map((v) => cw.constructed(v, new Map())) : [])]) if (x !== null && !creates.includes(x)) creates.push(x);
    classes.push({
      name,
      line: c.decl.line,
      parent,
      interfaces,
      isInterface,
      isAbstract: !isInterface && c.methods.some((m) => m.isAbstract),
      methods,
      fields,
      creates,
      staticSelf,
    });

    // Creator tables kept in the class: a class attribute or a field.
    const tables = new Map<string, { line: number | null; makes: string[] }>();
    for (const [k, s] of c.statics) {
      const ms = tableMakers(s.value, known);
      if (ms.length > 0) tables.set(k, { line: s.line, makes: ms });
    }
    for (const m of c.methods) {
      const self = m.first === 'self' ? m.def.params[0]?.name : undefined;
      visit(m.def.body, (n) => {
        if (n.k !== 'assign' || n.value === null) return;
        for (const t of n.targets) {
          if (t.k === 'attr' && t.obj.k === 'name' && t.obj.id === self) {
            const ms = tableMakers(n.value, known);
            if (ms.length > 0) {
              const had = tables.get(t.name);
              tables.set(t.name, { line: had?.line ?? n.line, makes: [...(had?.makes ?? []), ...ms] });
            }
          }
        }
      });
    }
    const fieldNames = new Set([...c.statics.keys(), ...(ownFields.get(name) ?? []).map((f) => f.name)]);
    for (const fname of fieldNames) {
      const target = (e: Expr): boolean => e.k === 'attr' && e.name === fname && e.obj.k === 'name' && (e.obj.id === name || e.obj.id === 'self' || e.obj.id === 'cls' || c.methods.some((m) => m.def.params[0]?.name === (e.obj as { id: string }).id));
      const puts = putMakers(c.methods.flatMap((m) => m.def.body), target, known);
      const had = tables.get(fname);
      const makes = [...(had?.makes ?? []), ...puts.map((p) => p.make)];
      const distinct = [...new Set(makes)];
      if (distinct.length >= 2) {
        const tname = `${name}.${fname}`;
        creatorMaps.push({ name: tname, line: had?.line ?? puts[0]?.line ?? c.decl.line, makes: distinct });
        fileOf[tname] ??= c.file;
      }
    }
  }

  // Outside classes: module-level creator tables, and free functions that return one of several classes.
  const emptyClass: ClassFacts = { name: '', instanceFields: new Set(), staticFields: new Set(), fieldTypes: new Map(), methodNames: new Set() };
  for (const u of units) {
    const funcs = u.body.filter((s): s is FuncDef => s.k === 'def');
    for (const s of u.body) {
      if (s.k !== 'assign') continue;
      for (const t of s.targets) {
        if (t.k !== 'name') continue;
        const makes = tableMakers(s.value, known);
        const target = (e: Expr): boolean => e.k === 'name' && e.id === t.id;
        const puts = putMakers([...u.body.filter((x) => x.k !== 'class' && x !== s), ...funcs.flatMap((f) => f.body)], target, known);
        const dedupPuts = puts.filter((p, i) => puts.findIndex((q) => q.line === p.line && q.make === p.make) === i);
        makes.push(...dedupPuts.map((p) => p.make));
        const distinct = [...new Set(makes)];
        if (distinct.length >= 2) {
          creatorMaps.push({ name: t.id, line: s.value !== null && tableMakers(s.value, known).length > 0 ? s.line : (dedupPuts[0]?.line ?? s.line), makes: distinct });
          fileOf[t.id] ??= u.file;
        }
      }
    }
    for (const def of funcs) {
      const w = new MethodWalker(emptyClass, world, def.body);
      w.walkBody(def.body, def.params, null);
      const made = [...new Set(w.f.creates.filter((x) => x.returned).map((x) => x.name))];
      if (made.length >= 2 && def.params.length > 0) {
        const fname = `${def.name}()`;
        creatorMaps.push({ name: fname, line: def.line, makes: made });
        fileOf[fname] ??= u.file;
      }
    }
  }
  return { ok: true, classes, creatorMaps, fileOf };
}
