/**
 * The Java reader for LLD: the learner's `.java` files → `CodeClass` facts for `fromCode`, the
 * structural checks and the pattern checks. Imported as `@odyssey/engine-lld/java`.
 *
 * No dependencies: a hand-written tokenizer (comments, string, char and text-block literals,
 * annotations, generics) and a recursive-descent parser for the Java the bank uses (classes,
 * interfaces with default methods, abstract classes, enums, records, nested, inner, local and
 * anonymous classes, lambdas, method references, switch statements and expressions). The facts
 * are the ones `readJs` reports, with the same meaning (see `CodeMethod` in fromCode.ts); Java
 * differences are written next to each one below.
 *
 * Decisions, stated once:
 * - Lines are 1-based within each file. `CodeClass` has no file, so `fileOf` maps each class
 *   name to the file it came from (and each creator table name `Class.field` to its class's file).
 * - Nested, inner and local named classes are classes of their own, under their simple name.
 *   Anonymous classes are not (they have no name); what they construct counts for the class
 *   whose body holds them, but calls inside them are not that class's calls (their `this` differs).
 * - An enum is a class. Its constants are neither fields nor classes, except a constant with a
 *   body, which is a subclass of the enum: it becomes a class named `Enum.CONSTANT` whose parent
 *   is the enum. Enum constants are never an "instance of itself in a static field".
 * - Static fields are not listed in `fields` (as in the JavaScript reader); calls, collections and
 *   builds through a static field of the class itself are still calls through a field it holds.
 * - Field initializers and instance initializer blocks run in every constructor: their facts are
 *   added to each constructor that does not delegate with `this(…)`; when the class declares no
 *   constructor and the initializers construct or call something, the implicit constructor is
 *   listed (kind 'constructor', at the first initializer's line). A record's implicit canonical
 *   constructor stores every component. Static initializers that construct, call or build are
 *   listed as a static pseudo-constructor named `static {}`, after the other members.
 * - A local variable that is never reassigned and starts as a field (`Strategy s = this.s;`) or a
 *   map lookup on a field (`Channel c = channels.get(k);`) is that field or that lookup: calls on
 *   it are reported as calls through the field.
 * - Classes declared in the hidden harness files (Main.java, Op.java, Json.java, Odyssey.java,
 *   when the file declares the class of its own name) are not read.
 */

import type { CodeClass, CodeField, CodeMethod, CreatorMap } from './fromCode.js';

export type ReadJava =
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

class JavaSyntaxError extends Error {
  constructor(
    message: string,
    readonly line: number,
  ) {
    super(message);
  }
}

// `>` is always its own token, so `List<List<X>>` closes two type argument lists; the expression
// parser joins adjacent `>` tokens back into `>>`, `>=`, `>>=` and the rest.
const OPS3 = ['...', '<<='];
const OPS2 = ['->', '::', '++', '--', '&&', '||', '==', '!=', '<=', '<<', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^='];
const OPS1 = '(){}[];,.@=<>!~?:+-*/&|^%';
const ID_START = /[\p{L}\p{Nl}$_]/u;
const ID_REST = /[\p{L}\p{Nl}\p{Nd}\p{Mn}\p{Mc}\p{Pc}$_‌‍]/u;
const NUM = /(?:0[xX][0-9a-fA-F_]*(?:\.[0-9a-fA-F_]*)?(?:[pP][+-]?\d+)?[lLfFdD]?|0[bB][01_]+[lL]?|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d[\d_]*)?[fFdDlL]?)/y;

export function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  let line = 1;
  const n = src.length;
  while (i < n) {
    const c = src[i] ?? '';
    if (c === '\n') {
      line++;
      i++;
      continue;
    }
    if (c === ' ' || c === '\t' || c === '\r' || c === '\f' || c === '﻿') {
      i++;
      continue;
    }
    if (c === '/' && src[i + 1] === '/') {
      while (i < n && src[i] !== '\n') i++;
      continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      const at = line;
      const close = src.indexOf('*/', i + 2);
      if (close === -1) throw new JavaSyntaxError('A comment starting here is never closed with */', at);
      for (let k = i; k < close; k++) if (src[k] === '\n') line++;
      i = close + 2;
      continue;
    }
    const start = i;
    const at = line;
    if (c === '"' && src.startsWith('"""', i)) {
      // A text block: """ then a line break, closed by an unescaped """.
      let k = i + 3;
      while (k < n && (src[k] === ' ' || src[k] === '\t' || src[k] === '\r')) k++;
      if (src[k] !== '\n') throw new JavaSyntaxError('A text block must start with """ followed by a new line', at);
      for (;;) {
        if (k >= n) throw new JavaSyntaxError('A text block starting here is never closed with """', at);
        if (src[k] === '\\') {
          if (src[k + 1] === '\n') line++;
          k += 2;
          continue;
        }
        if (src[k] === '\n') line++;
        if (src.startsWith('"""', k)) break;
        k++;
      }
      out.push({ k: 'str', v: src.slice(i + 3, k), line: at, start, end: k + 3 });
      i = k + 3;
      continue;
    }
    if (c === '"' || c === "'") {
      let k = i + 1;
      for (;;) {
        const d = src[k];
        if (d === undefined || d === '\n') throw new JavaSyntaxError(c === '"' ? 'A string starting here is not closed on the same line' : 'A character literal starting here is not closed', at);
        if (d === '\\') {
          k += 2;
          continue;
        }
        if (d === c) break;
        k++;
      }
      out.push({ k: c === '"' ? 'str' : 'char', v: src.slice(i + 1, k), line: at, start, end: k + 1 });
      i = k + 1;
      continue;
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] ?? ''))) {
      NUM.lastIndex = i;
      const m = NUM.exec(src);
      const len = m?.[0].length ?? 1;
      out.push({ k: 'num', v: src.slice(i, i + len), line: at, start, end: i + len });
      i += len;
      continue;
    }
    const cp = src.codePointAt(i) ?? 0;
    const ch = String.fromCodePoint(cp);
    if (ID_START.test(ch)) {
      let k = i + ch.length;
      while (k < n) {
        const q = String.fromCodePoint(src.codePointAt(k) ?? 0);
        if (!ID_REST.test(q)) break;
        k += q.length;
      }
      out.push({ k: 'id', v: src.slice(i, k), line: at, start, end: k });
      i = k;
      continue;
    }
    const op = OPS3.find((o) => src.startsWith(o, i)) ?? OPS2.find((o) => src.startsWith(o, i)) ?? (OPS1.includes(c) ? c : null);
    if (op === null) throw new JavaSyntaxError(`Unexpected character "${ch}"`, at);
    out.push({ k: 'op', v: op, line: at, start, end: i + op.length });
    i += op.length;
  }
  out.push({ k: 'eof', v: '', line, start: n, end: n });
  return out;
}

// ---------------------------------------------------------------------------------------------
// Syntax tree (only what the facts need)

interface TypeRef {
  readonly text: string;
  /** The last name segment without type arguments: `java.util.Map<K, V>` → 'Map'. */
  readonly simple: string;
  readonly args: ReadonlyArray<TypeRef>;
  readonly dims: number;
  readonly primitive: boolean;
}

type Expr =
  | { readonly k: 'name'; readonly line: number; readonly name: string }
  | { readonly k: 'this'; readonly line: number }
  | { readonly k: 'super'; readonly line: number }
  | { readonly k: 'lit'; readonly line: number; readonly lit: 'str' | 'num' | 'char' | 'bool' | 'null'; readonly value: string }
  | { readonly k: 'get'; readonly line: number; readonly obj: Expr; readonly name: string }
  | { readonly k: 'call'; readonly line: number; readonly obj: Expr | null; readonly name: string; readonly args: ReadonlyArray<Expr> }
  | { readonly k: 'new'; readonly line: number; readonly type: TypeRef; readonly args: ReadonlyArray<Expr>; readonly body: ClassDecl | null; readonly outer: Expr | null }
  | { readonly k: 'newarray'; readonly line: number; readonly type: TypeRef; readonly dims: ReadonlyArray<Expr>; readonly init: Expr | null }
  | { readonly k: 'arrayinit'; readonly line: number; readonly items: ReadonlyArray<Expr> }
  | { readonly k: 'index'; readonly line: number; readonly obj: Expr; readonly index: Expr }
  | { readonly k: 'assign'; readonly line: number; readonly op: string; readonly left: Expr; readonly right: Expr }
  | { readonly k: 'binary'; readonly line: number; readonly op: string; readonly left: Expr; readonly right: Expr }
  | { readonly k: 'instanceof'; readonly line: number; readonly expr: Expr; readonly type: TypeRef }
  | { readonly k: 'unary'; readonly line: number; readonly op: string; readonly expr: Expr }
  | { readonly k: 'cond'; readonly line: number; readonly test: Expr; readonly then: Expr; readonly else: Expr }
  | { readonly k: 'lambda'; readonly line: number; readonly params: ReadonlyArray<string>; readonly body: Expr | Stmt }
  | { readonly k: 'cast'; readonly line: number; readonly type: TypeRef; readonly expr: Expr }
  | { readonly k: 'mref'; readonly line: number; readonly obj: Expr; readonly name: string }
  | { readonly k: 'switch'; readonly line: number; readonly disc: Expr; readonly cases: ReadonlyArray<SwitchCase> }
  | { readonly k: 'classlit'; readonly line: number; readonly type: string };

type CallExpr = Extract<Expr, { k: 'call' }>;
type LambdaExpr = Extract<Expr, { k: 'lambda' }>;

interface SwitchCase {
  readonly line: number;
  readonly labels: ReadonlyArray<Expr>;
  /** Type patterns in the labels (`case Circle c ->`). */
  readonly patterns: ReadonlyArray<TypeRef>;
  readonly guard: Expr | null;
  readonly arrow: boolean;
  readonly body: ReadonlyArray<Stmt>;
  readonly expr: Expr | null;
}

interface LocalVar {
  readonly name: string;
  readonly line: number;
  readonly init: Expr | null;
}

type Stmt =
  | { readonly k: 'block'; readonly line: number; readonly stmts: ReadonlyArray<Stmt> }
  | { readonly k: 'local'; readonly line: number; readonly type: TypeRef | null; readonly vars: ReadonlyArray<LocalVar> }
  | { readonly k: 'expr'; readonly line: number; readonly expr: Expr }
  | { readonly k: 'if'; readonly line: number; readonly test: Expr; readonly then: Stmt; readonly else: Stmt | null }
  | { readonly k: 'for'; readonly line: number; readonly init: ReadonlyArray<Stmt>; readonly test: Expr | null; readonly update: ReadonlyArray<Expr>; readonly body: Stmt }
  | { readonly k: 'foreach'; readonly line: number; readonly name: string; readonly iter: Expr; readonly body: Stmt }
  | { readonly k: 'while'; readonly line: number; readonly test: Expr; readonly body: Stmt }
  | { readonly k: 'do'; readonly line: number; readonly test: Expr; readonly body: Stmt }
  | { readonly k: 'switch'; readonly line: number; readonly disc: Expr; readonly cases: ReadonlyArray<SwitchCase> }
  | { readonly k: 'return'; readonly line: number; readonly expr: Expr | null }
  | { readonly k: 'throw'; readonly line: number; readonly expr: Expr }
  | { readonly k: 'yield'; readonly line: number; readonly expr: Expr }
  | { readonly k: 'break'; readonly line: number; readonly label: boolean }
  | { readonly k: 'continue'; readonly line: number }
  | { readonly k: 'try'; readonly line: number; readonly resources: ReadonlyArray<Stmt>; readonly block: Stmt; readonly catches: ReadonlyArray<{ readonly name: string; readonly block: Stmt }>; readonly fin: Stmt | null }
  | { readonly k: 'sync'; readonly line: number; readonly lock: Expr; readonly block: Stmt }
  | { readonly k: 'labeled'; readonly line: number; readonly stmt: Stmt }
  | { readonly k: 'class'; readonly line: number; readonly decl: ClassDecl }
  | { readonly k: 'exprs'; readonly line: number; readonly exprs: ReadonlyArray<Expr> }
  | { readonly k: 'empty'; readonly line: number };

interface FieldDecl {
  readonly name: string;
  readonly line: number;
  readonly type: TypeRef;
  readonly mods: ReadonlySet<string>;
  readonly init: Expr | null;
}

interface MethodDecl {
  readonly name: string;
  readonly line: number;
  readonly kind: 'method' | 'constructor';
  readonly mods: ReadonlySet<string>;
  readonly params: ReadonlyArray<{ readonly name: string; readonly type: TypeRef }>;
  readonly body: Stmt | null;
  /** A record's compact canonical constructor: `Name { … }`. */
  readonly compact: boolean;
}

interface ClassDecl {
  name: string;
  readonly line: number;
  readonly kind: 'class' | 'interface' | 'enum' | 'record' | 'annotation' | 'anonymous';
  readonly mods: ReadonlySet<string>;
  parent: TypeRef | null;
  readonly interfaces: TypeRef[];
  readonly fields: FieldDecl[];
  readonly methods: MethodDecl[];
  readonly inits: Array<{ readonly isStatic: boolean; readonly block: Stmt }>;
  readonly nested: ClassDecl[];
  readonly constants: Array<{ readonly name: string; readonly line: number; readonly args: ReadonlyArray<Expr>; readonly body: ClassDecl | null }>;
  readonly components: Array<{ readonly name: string; readonly type: TypeRef }>;
  /** Named classes declared inside method bodies. */
  readonly locals: ClassDecl[];
}

// ---------------------------------------------------------------------------------------------
// Parser

const RESERVED = new Set(
  'abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while true false null'.split(
    ' ',
  ),
);
const PRIMITIVES = new Set(['boolean', 'byte', 'char', 'short', 'int', 'long', 'float', 'double', 'void']);
const MODIFIERS = new Set(['public', 'protected', 'private', 'static', 'final', 'abstract', 'native', 'synchronized', 'transient', 'volatile', 'strictfp', 'default', 'sealed']);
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
  instanceof: 7,
  '<<': 8,
  '>>': 8,
  '>>>': 8,
  '+': 9,
  '-': 9,
  '*': 10,
  '/': 10,
  '%': 10,
};
const ASSIGN_OPS = new Set(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=']);

const newClass = (name: string, line: number, kind: ClassDecl['kind'], mods: ReadonlySet<string>): ClassDecl => ({
  name,
  line,
  kind,
  mods,
  parent: null,
  interfaces: [],
  fields: [],
  methods: [],
  inits: [],
  nested: [],
  constants: [],
  components: [],
  locals: [],
});

class Parser {
  private i = 0;
  /** Named classes declared in the method body being parsed. */
  private localClasses: ClassDecl[] = [];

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
    return t.k === 'id' && !RESERVED.has(t.v);
  }
  private eat(v: string): boolean {
    if (!this.is(v)) return false;
    this.next();
    return true;
  }
  private fail(msg: string): never {
    const t = this.peek();
    throw new JavaSyntaxError(`${msg}, but found ${t.k === 'eof' ? 'the end of the file' : `"${t.v}"`}`, t.line);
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
    const locals = this.localClasses.length;
    try {
      return fn();
    } catch (e) {
      if (!(e instanceof JavaSyntaxError)) throw e;
      this.i = save;
      this.localClasses.length = locals;
      return null;
    }
  }
  /** True when the tokens at `o` and `o + 1` touch: `>` `>` is a shift, `>` `=` is `>=`. */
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

  compilationUnit(): ClassDecl[] {
    const out: ClassDecl[] = [];
    while (this.peek().k !== 'eof') {
      if (this.eat(';')) continue;
      if (this.is('package') || this.is('import')) {
        while (!this.eat(';')) if (this.next().k === 'eof') this.fail('Expected ";"');
        continue;
      }
      const { mods, line } = this.modifiers();
      if (!this.typeDeclStart()) this.fail('Expected a class, interface, enum or record');
      out.push(this.typeDecl(mods, line));
    }
    return out;
  }

  private annotation(): void {
    this.expect('@');
    this.ident();
    while (this.is('.') && this.isId(1)) {
      this.next();
      this.next();
    }
    if (this.is('(')) this.skipBalanced('(', ')');
  }

  private modifiers(): { mods: Set<string>; line: number | null } {
    const mods = new Set<string>();
    let line: number | null = null;
    for (;;) {
      if (this.is('@') && !this.is('interface', 1)) {
        this.annotation();
        continue;
      }
      if (this.is('non') && this.is('-', 1) && this.is('sealed', 2)) {
        line ??= this.peek().line;
        this.next();
        this.next();
        this.next();
        continue;
      }
      const t = this.peek();
      if (t.k === 'id' && MODIFIERS.has(t.v) && !(t.v === 'sealed' && !(this.peek(1).k === 'id'))) {
        // `default` starts a switch label only inside switch bodies, never here.
        line ??= t.line;
        mods.add(t.v);
        this.next();
        continue;
      }
      return { mods, line };
    }
  }

  private typeDeclStart(): boolean {
    return this.is('class') || this.is('interface') || this.is('enum') || (this.is('@') && this.is('interface', 1)) || (this.is('record') && this.isId(1) && (this.is('(', 2) || this.is('<', 2)));
  }

  private typeParams(): void {
    if (!this.is('<')) return;
    let depth = 0;
    do {
      const t = this.next();
      if (t.k === 'eof') this.fail('Expected ">"');
      if (t.v === '<') depth++;
      if (t.v === '>') depth--;
    } while (depth > 0);
  }

  private typeList(): TypeRef[] {
    const out = [this.type()];
    while (this.eat(',')) out.push(this.type());
    return out;
  }

  private typeDecl(mods: ReadonlySet<string>, modLine: number | null): ClassDecl {
    const line = modLine ?? this.peek().line;
    if (this.is('@')) {
      this.next();
      this.next();
      const c = newClass(this.ident(), line, 'annotation', mods);
      this.skipBalanced('{', '}');
      return c;
    }
    const kw = this.next().v;
    const kind = kw === 'class' ? 'class' : kw === 'interface' ? 'interface' : kw === 'enum' ? 'enum' : 'record';
    const c = newClass(this.ident(), line, kind, mods);
    this.typeParams();
    if (kind === 'record') {
      for (const p of this.params()) c.components.push(p);
    }
    if (this.eat('extends')) {
      if (kind === 'interface') c.interfaces.push(...this.typeList());
      else c.parent = this.type();
    }
    if (this.eat('implements')) c.interfaces.push(...this.typeList());
    if (this.eat('permits')) this.typeList();
    this.classBody(c);
    return c;
  }

  private classBody(c: ClassDecl): void {
    this.expect('{');
    if (c.kind === 'enum') this.enumConstants(c);
    while (!this.eat('}')) {
      if (this.peek().k === 'eof') this.fail('Expected "}" to close the class');
      this.member(c);
    }
  }

  private enumConstants(c: ClassDecl): void {
    while (!this.is(';') && !this.is('}')) {
      while (this.is('@')) this.annotation();
      const line = this.peek().line;
      const name = this.ident();
      const args = this.is('(') ? this.args() : [];
      let body: ClassDecl | null = null;
      if (this.is('{')) {
        body = newClass(`${c.name}.${name}`, line, 'class', new Set());
        body.parent = { text: c.name, simple: c.name, args: [], dims: 0, primitive: false };
        this.classBody(body);
      }
      c.constants.push({ name, line, args, body });
      if (!this.eat(',')) break;
    }
    this.eat(';');
  }

  private member(c: ClassDecl): void {
    if (this.eat(';')) return;
    if (this.is('{')) {
      c.inits.push({ isStatic: false, block: this.block() });
      return;
    }
    if (this.is('static') && this.is('{', 1)) {
      this.next();
      c.inits.push({ isStatic: true, block: this.block() });
      return;
    }
    const { mods, line: modLine } = this.modifiers();
    if (this.typeDeclStart()) {
      c.nested.push(this.typeDecl(mods, modLine));
      return;
    }
    this.typeParams();
    const line = modLine ?? this.peek().line;
    const saveLocals = this.localClasses;
    this.localClasses = [];
    try {
      if (this.isId() && this.peek().v === c.name && this.is('(', 1)) {
        this.next();
        const params = this.params();
        if (this.eat('throws')) this.typeList();
        c.methods.push({ name: 'constructor', line, kind: 'constructor', mods, params, body: this.block(), compact: false });
        return;
      }
      if (c.kind === 'record' && this.isId() && this.peek().v === c.name && this.is('{', 1)) {
        this.next();
        c.methods.push({ name: 'constructor', line, kind: 'constructor', mods, params: c.components, body: this.block(), compact: true });
        return;
      }
      const type = this.type();
      const name = this.ident();
      if (this.is('(')) {
        const params = this.params();
        while (this.is('[')) {
          this.next();
          this.expect(']');
        }
        if (this.eat('throws')) this.typeList();
        let body: Stmt | null = null;
        if (this.is('{')) body = this.block();
        else {
          if (this.eat('default')) this.varInit();
          this.expect(';');
        }
        c.methods.push({ name, line, kind: 'method', mods, params, body, compact: false });
        return;
      }
      let fieldName = name;
      let fieldLine = line;
      for (;;) {
        let dims = 0;
        while (this.is('[') && this.is(']', 1)) {
          this.next();
          this.next();
          dims++;
        }
        const init = this.eat('=') ? this.varInit() : null;
        const t: TypeRef = dims === 0 ? type : { ...type, text: type.text + '[]'.repeat(dims), dims: type.dims + dims };
        c.fields.push({ name: fieldName, line: fieldLine, type: t, mods, init });
        if (!this.eat(',')) break;
        fieldLine = this.peek().line;
        fieldName = this.ident();
      }
      this.expect(';');
    } finally {
      c.locals.push(...this.localClasses);
      this.localClasses = saveLocals;
    }
  }

  private params(): Array<{ name: string; type: TypeRef }> {
    this.expect('(');
    const out: Array<{ name: string; type: TypeRef }> = [];
    if (this.eat(')')) return out;
    do {
      this.modifiers();
      let type = this.type();
      if (this.eat('...')) type = { ...type, text: `${type.text}...`, dims: type.dims + 1 };
      if (this.is('this')) {
        this.next();
        continue;
      }
      const name = this.ident();
      while (this.is('[') && this.is(']', 1)) {
        this.next();
        this.next();
      }
      out.push({ name, type });
    } while (this.eat(','));
    this.expect(')');
    return out;
  }

  /** A type: primitive or a dotted name with type arguments, then any `[]`. */
  type(): TypeRef {
    while (this.is('@')) this.annotation();
    let base: string;
    let args: TypeRef[] = [];
    let diamond = false;
    let primitive = false;
    let simple: string;
    const t = this.peek();
    if (t.k === 'id' && PRIMITIVES.has(t.v)) {
      this.next();
      base = t.v;
      simple = t.v;
      primitive = true;
    } else {
      base = this.ident();
      simple = base;
      ({ args, diamond } = this.typeArgs());
      while (this.is('.') && (this.isId(1) || this.is('@', 1))) {
        this.next();
        while (this.is('@')) this.annotation();
        simple = this.ident();
        base += `.${simple}`;
        ({ args, diamond } = this.typeArgs());
      }
    }
    let dims = 0;
    while (this.is('[') && this.is(']', 1)) {
      this.next();
      this.next();
      dims++;
    }
    const text = `${base}${args.length > 0 ? `<${args.map((a) => a.text).join(', ')}>` : diamond ? '<>' : ''}${'[]'.repeat(dims)}`;
    return { text, simple, args, dims, primitive: primitive && dims === 0 };
  }

  private typeArgs(): { args: TypeRef[]; diamond: boolean } {
    if (!this.is('<')) return { args: [], diamond: false };
    this.next();
    if (this.eat('>')) return { args: [], diamond: true };
    const args: TypeRef[] = [];
    do {
      while (this.is('@')) this.annotation();
      if (this.eat('?')) {
        if (this.eat('extends') || this.eat('super')) {
          const b = this.type();
          args.push({ ...b, text: `? ${b.text}` });
          while (this.eat('&')) this.type();
        } else args.push({ text: '?', simple: '?', args: [], dims: 0, primitive: false });
      } else args.push(this.type());
    } while (this.eat(','));
    this.expect('>');
    return { args, diamond: false };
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
    const t = this.peek();
    const line = t.line;
    if (this.is('{')) return this.block();
    if (this.eat(';')) return { k: 'empty', line };
    if (t.k === 'id') {
      switch (t.v) {
        case 'if': {
          this.next();
          this.expect('(');
          const test = this.expr();
          this.expect(')');
          const then = this.statement();
          const otherwise = this.eat('else') ? this.statement() : null;
          return { k: 'if', line, test, then, else: otherwise };
        }
        case 'while': {
          this.next();
          this.expect('(');
          const test = this.expr();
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
        case 'switch': {
          const s = this.switchParts();
          return { k: 'switch', line, disc: s.disc, cases: s.cases };
        }
        case 'return': {
          this.next();
          const expr = this.is(';') ? null : this.expr();
          this.expect(';');
          return { k: 'return', line, expr };
        }
        case 'throw': {
          this.next();
          const expr = this.expr();
          this.expect(';');
          return { k: 'throw', line, expr };
        }
        case 'break': {
          this.next();
          const label = this.isId();
          if (label) this.next();
          this.expect(';');
          return { k: 'break', line, label };
        }
        case 'continue': {
          this.next();
          if (this.isId()) this.next();
          this.expect(';');
          return { k: 'continue', line };
        }
        case 'try':
          return this.tryStatement();
        case 'synchronized':
          if (this.is('(', 1)) {
            this.next();
            this.expect('(');
            const lock = this.expr();
            this.expect(')');
            return { k: 'sync', line, lock, block: this.block() };
          }
          break;
        case 'assert': {
          this.next();
          const exprs = [this.expr()];
          if (this.eat(':')) exprs.push(this.expr());
          this.expect(';');
          return { k: 'exprs', line, exprs };
        }
        case 'yield':
          if (!['=', '.', '[', '(', '++', '--', '+=', '-=', '*=', '/=', ';'].some((v) => this.is(v, 1))) {
            this.next();
            const expr = this.expr();
            this.expect(';');
            return { k: 'yield', line, expr };
          }
          break;
        default:
          break;
      }
      if (this.isId() && this.is(':', 1)) {
        this.next();
        this.next();
        return { k: 'labeled', line, stmt: this.statement() };
      }
    }
    if (this.is('final') || this.is('abstract') || this.is('static') || this.is('strictfp') || (this.is('@') && !this.is('interface', 1)) || this.typeDeclStart()) {
      const { mods, line: modLine } = this.modifiers();
      if (this.typeDeclStart()) {
        const decl = this.typeDecl(mods, modLine);
        this.localClasses.push(decl);
        return { k: 'class', line, decl };
      }
      const local = this.localDecl(true);
      if (local === null) this.fail('Expected a local variable declaration');
      this.expect(';');
      return local;
    }
    const local = this.localDecl(false);
    if (local !== null) {
      this.expect(';');
      return local;
    }
    const expr = this.expr();
    this.expect(';');
    return { k: 'expr', line, expr };
  }

  /** `Type a = …, b;` without the `;`, or null (nothing consumed) when the tokens are not one. */
  private localDecl(sure: boolean): Extract<Stmt, { k: 'local' }> | null {
    const save = this.i;
    const line = this.peek().line;
    let type: TypeRef | null = null;
    if (this.is('var') && this.isId(1)) this.next();
    else {
      type = sure ? this.type() : this.attempt(() => this.type());
      if (type === null) return null;
    }
    if (!(this.isId() && (this.is('=', 1) || this.is(';', 1) || this.is(',', 1) || this.is('[', 1) || this.is(':', 1)))) {
      if (sure) this.fail('Expected a variable name');
      this.i = save;
      return null;
    }
    const vars: LocalVar[] = [];
    do {
      const vline = this.peek().line;
      const name = this.ident();
      while (this.is('[') && this.is(']', 1)) {
        this.next();
        this.next();
      }
      const init = this.eat('=') ? this.varInit() : null;
      vars.push({ name, line: vline, init });
    } while (this.eat(','));
    return { k: 'local', line, type, vars };
  }

  private forStatement(): Stmt {
    const line = this.next().line;
    this.expect('(');
    const each = this.attempt(() => {
      this.modifiers();
      if (this.is('var') && this.isId(1)) this.next();
      else this.type();
      const name = this.ident();
      this.expect(':');
      return name;
    });
    if (each !== null) {
      const iter = this.expr();
      this.expect(')');
      return { k: 'foreach', line, name: each, iter, body: this.statement() };
    }
    const init: Stmt[] = [];
    if (!this.is(';')) {
      const sure = this.is('final') || this.is('@');
      if (sure) this.modifiers();
      const local = this.localDecl(sure);
      if (local !== null) init.push(local);
      else {
        const l = this.peek().line;
        const exprs = [this.expr()];
        while (this.eat(',')) exprs.push(this.expr());
        init.push({ k: 'exprs', line: l, exprs });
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

  private tryStatement(): Stmt {
    const line = this.next().line;
    const resources: Stmt[] = [];
    if (this.eat('(')) {
      while (!this.eat(')')) {
        const sure = this.is('final') || this.is('@');
        if (sure) this.modifiers();
        const local = this.localDecl(sure);
        if (local !== null) resources.push(local);
        else resources.push({ k: 'expr', line: this.peek().line, expr: this.expr() });
        this.eat(';');
      }
    }
    const block = this.block();
    const catches: Array<{ name: string; block: Stmt }> = [];
    while (this.eat('catch')) {
      this.expect('(');
      this.modifiers();
      this.type();
      while (this.eat('|')) this.type();
      const name = this.ident();
      this.expect(')');
      catches.push({ name, block: this.block() });
    }
    const fin = this.eat('finally') ? this.block() : null;
    if (catches.length === 0 && fin === null && resources.length === 0) this.fail('Expected "catch" or "finally"');
    return { k: 'try', line, resources, block, catches, fin };
  }

  private switchParts(): { disc: Expr; cases: SwitchCase[] } {
    this.expect('switch');
    this.expect('(');
    const disc = this.expr();
    this.expect(')');
    this.expect('{');
    const cases: SwitchCase[] = [];
    while (!this.eat('}')) {
      const line = this.peek().line;
      const labels: Expr[] = [];
      const patterns: TypeRef[] = [];
      if (!this.eat('default')) {
        this.expect('case');
        do {
          if (this.eat('default')) continue;
          const pat = this.attempt(() => {
            this.modifiers();
            const ty = this.type();
            this.ident();
            if (!(this.is('->') || this.is(':') || this.is(',') || this.is('when') || this.is('&&'))) this.fail('Expected a pattern');
            return ty;
          });
          if (pat !== null) patterns.push(pat);
          else labels.push(this.ternary(true));
        } while (this.eat(','));
      }
      const guard = this.eat('when') || this.eat('&&') ? this.expr() : null;
      if (this.eat('->')) {
        if (this.is('{')) cases.push({ line, labels, patterns, guard, arrow: true, body: [this.block()], expr: null });
        else if (this.is('throw')) cases.push({ line, labels, patterns, guard, arrow: true, body: [this.statement()], expr: null });
        else {
          const expr = this.expr();
          this.expect(';');
          cases.push({ line, labels, patterns, guard, arrow: true, body: [], expr });
        }
      } else {
        this.expect(':');
        const body: Stmt[] = [];
        while (!this.is('case') && !this.is('default') && !this.is('}')) {
          if (this.peek().k === 'eof') this.fail('Expected "}" to close the switch');
          body.push(this.statement());
        }
        cases.push({ line, labels, patterns, guard, arrow: false, body, expr: null });
      }
    }
    return { disc, cases };
  }

  // --- expressions ---

  private varInit(): Expr {
    return this.is('{') ? this.arrayInit() : this.expr();
  }

  private arrayInit(): Expr {
    const line = this.expect('{').line;
    const items: Expr[] = [];
    while (!this.eat('}')) {
      items.push(this.varInit());
      if (!this.eat(',')) {
        this.expect('}');
        break;
      }
    }
    return { k: 'arrayinit', line, items };
  }

  private args(): Expr[] {
    this.expect('(');
    const out: Expr[] = [];
    if (this.eat(')')) return out;
    do out.push(this.expr());
    while (this.eat(','));
    this.expect(')');
    return out;
  }

  expr(): Expr {
    const lambda = this.lambda();
    if (lambda !== null) return lambda;
    const left = this.ternary(false);
    const op = this.assignOp();
    if (op === null) return left;
    const line = left.line;
    for (let n = op.n; n > 0; n--) this.next();
    return { k: 'assign', line, op: op.op, left, right: this.expr() };
  }

  private assignOp(): { op: string; n: number } | null {
    const t = this.peek();
    if (t.k === 'op' && ASSIGN_OPS.has(t.v)) return { op: t.v, n: 1 };
    if (this.is('>') && this.touching(0) && this.is('>', 1)) {
      if (this.touching(1) && this.is('=', 2)) return { op: '>>=', n: 3 };
      if (this.touching(1) && this.is('>', 2) && this.touching(2) && this.is('=', 3)) return { op: '>>>=', n: 4 };
    }
    return null;
  }

  private lambda(): LambdaExpr | null {
    const line = this.peek().line;
    if (this.isId() && this.is('->', 1)) {
      const p = this.next().v;
      this.next();
      return { k: 'lambda', line, params: [p], body: this.is('{') ? this.block() : this.expr() };
    }
    if (!this.is('(')) return null;
    // Find the matching ")" and see whether "->" follows it.
    let depth = 0;
    let j = this.i;
    for (; j < this.toks.length; j++) {
      const t = this.toks[j];
      if (t === undefined || t.k === 'eof') return null;
      if (t.k === 'op' && t.v === '(') depth++;
      if (t.k === 'op' && t.v === ')') {
        depth--;
        if (depth === 0) break;
      }
    }
    const after = this.toks[j + 1];
    if (after === undefined || after.k !== 'op' || after.v !== '->') return null;
    const params: string[] = [];
    let last: string | null = null;
    let d = 0;
    for (let k = this.i + 1; k < j; k++) {
      const t = this.toks[k];
      if (t === undefined) break;
      if (t.k === 'op' && (t.v === '<' || t.v === '(')) d++;
      if (t.k === 'op' && (t.v === '>' || t.v === ')')) d--;
      if (d === 0 && t.k === 'op' && t.v === ',') {
        if (last !== null) params.push(last);
        last = null;
      } else if (d === 0 && t.k === 'id' && !RESERVED.has(t.v)) last = t.v;
    }
    if (last !== null) params.push(last);
    this.i = j + 2;
    return { k: 'lambda', line, params, body: this.is('{') ? this.block() : this.expr() };
  }

  private ternary(noLambda: boolean): Expr {
    const test = this.binary(1);
    if (!this.eat('?')) return test;
    const then = this.expr();
    this.expect(':');
    const otherwise = (noLambda ? null : this.lambda()) ?? this.ternary(noLambda);
    return { k: 'cond', line: test.line, test, then, else: otherwise };
  }

  private binaryOp(): { op: string; n: number } | null {
    const t = this.peek();
    if (t.k === 'id' && t.v === 'instanceof') return { op: 'instanceof', n: 1 };
    if (t.k !== 'op') return null;
    if (t.v === '>') {
      if (this.touching(0) && this.is('=', 1)) return { op: '>=', n: 2 };
      if (this.touching(0) && this.is('>', 1)) {
        if (this.touching(1) && this.is('>', 2)) {
          if (this.touching(2) && this.is('=', 3)) return null;
          return { op: '>>>', n: 3 };
        }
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
      if (op.op === 'instanceof') {
        this.eat('final');
        const type = this.type();
        if (this.is('(')) this.skipBalanced('(', ')');
        else if (this.isId()) this.next();
        left = { k: 'instanceof', line: left.line, expr: left, type };
        continue;
      }
      const right = this.binary(prec + 1);
      left = { k: 'binary', line: left.line, op: op.op, left, right };
    }
  }

  private startsOperand(): boolean {
    const t = this.peek();
    if (t.k === 'num' || t.k === 'str' || t.k === 'char') return true;
    if (t.k === 'id') return t.v !== 'instanceof';
    return t.k === 'op' && (t.v === '(' || t.v === '!' || t.v === '~');
  }

  private unary(): Expr {
    const t = this.peek();
    if (t.k === 'op' && ['++', '--', '+', '-', '!', '~'].includes(t.v)) {
      this.next();
      return { k: 'unary', line: t.line, op: t.v, expr: this.unary() };
    }
    if (this.is('(')) {
      const cast = this.attempt(() => {
        this.next();
        const type = this.type();
        while (this.eat('&')) this.type();
        this.expect(')');
        if (!type.primitive && !this.startsOperand()) this.fail('Not a cast');
        const expr = this.lambda() ?? this.unary();
        return { k: 'cast' as const, line: t.line, type, expr };
      });
      if (cast !== null) return cast;
    }
    return this.postfix(this.primary());
  }

  private primary(): Expr {
    const t = this.peek();
    const line = t.line;
    if (t.k === 'num') return this.next(), { k: 'lit', line, lit: 'num', value: t.v };
    if (t.k === 'str') return this.next(), { k: 'lit', line, lit: 'str', value: t.v };
    if (t.k === 'char') return this.next(), { k: 'lit', line, lit: 'char', value: t.v };
    if (t.k === 'id') {
      switch (t.v) {
        case 'true':
        case 'false':
          this.next();
          return { k: 'lit', line, lit: 'bool', value: t.v };
        case 'null':
          this.next();
          return { k: 'lit', line, lit: 'null', value: 'null' };
        case 'this':
          this.next();
          if (this.is('(')) return { k: 'call', line, obj: null, name: 'this', args: this.args() };
          return { k: 'this', line };
        case 'super':
          this.next();
          if (this.is('(')) return { k: 'call', line, obj: null, name: 'super', args: this.args() };
          return { k: 'super', line };
        case 'new':
          return this.creator(null);
        case 'switch': {
          const s = this.switchParts();
          return { k: 'switch', line, disc: s.disc, cases: s.cases };
        }
        default:
          break;
      }
      if (PRIMITIVES.has(t.v)) {
        const type = this.type();
        if (this.eat('::')) return { k: 'mref', line, obj: { k: 'name', line, name: type.text }, name: this.eat('new') ? 'new' : this.ident() };
        this.expect('.');
        this.expect('class');
        return { k: 'classlit', line, type: type.text };
      }
      const name = this.ident();
      if (this.is('(')) return { k: 'call', line, obj: null, name, args: this.args() };
      return { k: 'name', line, name };
    }
    if (this.eat('(')) {
      const e = this.expr();
      this.expect(')');
      return e;
    }
    return this.fail('Expected an expression');
  }

  private creator(outer: Expr | null): Expr {
    const line = outer?.line ?? this.peek().line;
    this.expect('new');
    if (this.is('<')) this.typeArgs();
    while (this.is('@')) this.annotation();
    // The type without array dimensions: `new int[3]`, `new String[] {…}`, `new Map<>()`.
    const t = this.peek();
    let type: TypeRef;
    if (t.k === 'id' && PRIMITIVES.has(t.v)) {
      this.next();
      type = { text: t.v, simple: t.v, args: [], dims: 0, primitive: true };
    } else {
      let base = this.ident();
      let simple = base;
      let { args, diamond } = this.typeArgs();
      while (this.is('.') && this.isId(1)) {
        this.next();
        simple = this.ident();
        base += `.${simple}`;
        ({ args, diamond } = this.typeArgs());
      }
      type = { text: `${base}${args.length > 0 ? `<${args.map((a) => a.text).join(', ')}>` : diamond ? '<>' : ''}`, simple, args, dims: 0, primitive: false };
    }
    if (this.is('[')) {
      const dims: Expr[] = [];
      while (this.eat('[')) {
        if (this.eat(']')) continue;
        dims.push(this.expr());
        this.expect(']');
      }
      const init = this.is('{') ? this.arrayInit() : null;
      return { k: 'newarray', line, type, dims, init };
    }
    const args = this.args();
    let body: ClassDecl | null = null;
    if (this.is('{')) {
      body = newClass(`${type.simple}$anonymous`, this.peek().line, 'anonymous', new Set());
      const saveLocals = this.localClasses;
      this.localClasses = [];
      try {
        this.classBody(body);
      } finally {
        body.locals.push(...this.localClasses);
        this.localClasses = saveLocals;
      }
    }
    return { k: 'new', line, type, args, body, outer };
  }

  private postfix(start: Expr): Expr {
    let e = start;
    for (;;) {
      if (this.is('.')) {
        this.next();
        if (this.is('new')) {
          e = this.creator(e);
          continue;
        }
        if (this.is('<')) this.typeArgs();
        if (this.eat('class')) {
          e = { k: 'classlit', line: e.line, type: exprText(e) };
          continue;
        }
        if (this.eat('this')) {
          e = { k: 'name', line: e.line, name: `${exprText(e)}.this` };
          continue;
        }
        if (this.is('super') && this.is('.', 1)) {
          this.next();
          e = { k: 'super', line: e.line };
          continue;
        }
        const name = this.ident();
        e = this.is('(') ? { k: 'call', line: e.line, obj: e, name, args: this.args() } : { k: 'get', line: e.line, obj: e, name };
        continue;
      }
      if (this.is('[')) {
        if (this.is(']', 1)) {
          // String[].class, int[]::new
          let text = exprText(e);
          while (this.is('[') && this.is(']', 1)) {
            this.next();
            this.next();
            text += '[]';
          }
          if (this.eat('::')) {
            e = { k: 'mref', line: e.line, obj: { k: 'name', line: e.line, name: text }, name: this.eat('new') ? 'new' : this.ident() };
            continue;
          }
          this.expect('.');
          this.expect('class');
          e = { k: 'classlit', line: e.line, type: text };
          continue;
        }
        this.next();
        const index = this.expr();
        this.expect(']');
        e = { k: 'index', line: e.line, obj: e, index };
        continue;
      }
      if (this.is('<') && e.k === 'name' && /^[A-Z]/.test(e.name)) {
        // Generic type before a method reference: `ArrayList<String>::new`.
        const ref = this.attempt(() => {
          this.typeArgs();
          this.expect('::');
          return this.eat('new') ? 'new' : this.ident();
        });
        if (ref !== null) {
          e = { k: 'mref', line: e.line, obj: e, name: ref };
          continue;
        }
      }
      if (this.eat('::')) {
        e = { k: 'mref', line: e.line, obj: e, name: this.eat('new') ? 'new' : this.ident() };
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

function exprText(e: Expr): string {
  if (e.k === 'name') return e.name;
  if (e.k === 'get') return `${exprText(e.obj)}.${e.name}`;
  if (e.k === 'this') return 'this';
  return '?';
}

// ---------------------------------------------------------------------------------------------
// Facts

type Call = NonNullable<CodeMethod['calls']>[number];

type Bind =
  | { readonly k: 'param'; readonly type?: string | null }
  | { readonly k: 'local'; readonly type?: string | null }
  | { readonly k: 'each'; readonly field: string; readonly stops: boolean; readonly elem: TypeRef | null }
  | { readonly k: 'alias'; readonly via: 'field' | 'lookup'; readonly field: string };

interface Ctx {
  readonly guarded: boolean;
  readonly returned: boolean;
  /** Inside a switch expression whose value is returned: `yield new X()` is returned too. */
  readonly yieldReturned: boolean;
  readonly env: Map<string, Bind>;
}

/** The single abstract method of the common java.util.function types: calling it calls the item itself. */
const SAM: Readonly<Record<string, string>> = {
  Runnable: 'run',
  Callable: 'call',
  Consumer: 'accept',
  BiConsumer: 'accept',
  IntConsumer: 'accept',
  LongConsumer: 'accept',
  DoubleConsumer: 'accept',
  Function: 'apply',
  BiFunction: 'apply',
  UnaryOperator: 'apply',
  BinaryOperator: 'apply',
  IntFunction: 'apply',
  LongFunction: 'apply',
  Supplier: 'get',
  Predicate: 'test',
  BiPredicate: 'test',
  IntPredicate: 'test',
  LongPredicate: 'test',
  ToIntFunction: 'applyAsInt',
  ToLongFunction: 'applyAsLong',
  ToDoubleFunction: 'applyAsDouble',
};
const COLLECT = new Set(['add', 'addAll', 'offer', 'push', 'put', 'putIfAbsent', 'addFirst', 'addLast', 'offerFirst', 'offerLast', 'set']);
const COLLECT_OTHER = new Set(['add', 'addAll', 'offer', 'push', 'put', 'putIfAbsent', 'addFirst', 'addLast', 'offerFirst', 'offerLast']);
const FILL = new Set(['add', 'offer', 'push', 'put', 'putIfAbsent', 'addFirst', 'addLast', 'offerFirst', 'offerLast', 'set']);
/** Calls that hand each item of a collection or stream to a callback. */
const ITER = new Set(['forEach', 'forEachOrdered', 'map', 'filter', 'anyMatch', 'allMatch', 'noneMatch', 'flatMap', 'mapToInt', 'mapToLong', 'mapToDouble', 'mapToObj', 'peek', 'removeIf', 'takeWhile', 'dropWhile']);
/** Stream steps after which the items are still the collection's items. */
const KEEPS = new Set(['stream', 'parallelStream', 'filter', 'sorted', 'peek', 'distinct', 'skip', 'limit', 'takeWhile', 'dropWhile', 'sequential', 'parallel', 'unordered']);
/** Steps that can end the walk before the last item (like JavaScript's some/every/find). */
const STOPS = new Set(['anyMatch', 'allMatch', 'noneMatch', 'findFirst', 'findAny', 'takeWhile']);
/** Static helpers whose arguments are the items of the collection they make. */
const MAKERS = new Set(['List.of', 'Set.of', 'Map.of', 'Map.entry', 'Map.ofEntries', 'Arrays.asList', 'Stream.of', 'EnumSet.of', 'Collections.singletonList', 'Collections.singleton', 'Collections.unmodifiableList', 'Collections.unmodifiableMap', 'Collections.unmodifiableSet', 'entry']);

const isCaps = (s: string): boolean => /^[A-Z][A-Z0-9_]*$/.test(s);

interface ClassFacts {
  readonly decl: ClassDecl;
  /** Methods with no parameters whose every return gives the same field: name → field. */
  readonly getters: ReadonlyMap<string, string>;
  readonly instanceFields: ReadonlySet<string>;
  readonly staticFields: ReadonlySet<string>;
  readonly fieldTypes: ReadonlyMap<string, TypeRef>;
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
  /** `this.f = new X()` / `f = new X()`: the first class constructed into each field. */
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

/** Names assigned with `=` anywhere in a body (not declarations): such a local is not an alias. */
function reassigned(root: Stmt | Expr | null, out: Set<string>): Set<string> {
  visit(root, (n) => {
    if ('k' in n && n.k === 'assign' && n.left.k === 'name') out.add(n.left.name);
    if ('k' in n && n.k === 'unary' && (n.op === '++' || n.op === '--') && n.expr.k === 'name') out.add(n.expr.name);
  });
  return out;
}

/** Visits every statement and expression node, not entering class bodies (anonymous or local). */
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
      return n.vars.flatMap((v) => (v.init === null ? [] : [v.init]));
    case 'expr':
      return [n.expr];
    case 'if':
      return [n.test, n.then, ...(n.else === null ? [] : [n.else])];
    case 'for':
      return [...n.init, ...(n.test === null ? [] : [n.test]), ...n.update, n.body];
    case 'foreach':
      return [n.iter, n.body];
    case 'while':
    case 'do':
      return [n.test, n.body];
    case 'switch':
      return [n.disc, ...n.cases.flatMap((c) => [...c.labels, ...(c.guard === null ? [] : [c.guard]), ...c.body, ...(c.expr === null ? [] : [c.expr])])];
    case 'return':
      return n.expr === null ? [] : [n.expr];
    case 'throw':
    case 'yield':
      return [n.expr];
    case 'try':
      return [...n.resources, n.block, ...n.catches.map((c) => c.block), ...(n.fin === null ? [] : [n.fin])];
    case 'sync':
      return [n.lock, n.block];
    case 'labeled':
      return [n.stmt];
    case 'exprs':
      return [...n.exprs];
    case 'get':
      return [n.obj];
    case 'call':
      return [...(n.obj === null ? [] : [n.obj]), ...n.args];
    case 'new':
      return [...(n.outer === null ? [] : [n.outer]), ...n.args];
    case 'newarray':
      return [...n.dims, ...(n.init === null ? [] : [n.init])];
    case 'arrayinit':
      return [...n.items];
    case 'index':
      return [n.obj, n.index];
    case 'assign':
    case 'binary':
      return [n.left, n.right];
    case 'instanceof':
      return [n.expr];
    case 'unary':
      return [n.expr];
    case 'cond':
      return [n.test, n.then, n.else];
    case 'lambda':
      return [n.body];
    case 'cast':
      return [n.expr];
    case 'mref':
      return [n.obj];
    default:
      return [];
  }
}

/** Every `new X(…)` (and `X::new`) class name in a class body, nested named classes excluded. */
function classCreates(c: ClassDecl): string[] {
  const out: string[] = [];
  const add = (n: string): void => {
    if (!out.includes(n)) out.push(n);
  };
  const scanClass = (d: ClassDecl): void => {
    for (const f of d.fields) scan(f.init);
    for (const m of d.methods) scan(m.body);
    for (const b of d.inits) scan(b.block);
    for (const k of d.constants) for (const a of k.args) scan(a);
  };
  const scan = (root: Stmt | Expr | null): void =>
    visit(root, (n) => {
      if (n.k === 'new') {
        add(n.type.simple);
        if (n.body !== null) scanClass(n.body);
      }
      if (n.k === 'mref' && n.name === 'new' && n.obj.k === 'name' && !n.obj.name.endsWith('[]')) add(n.obj.name.split('.').pop() ?? n.obj.name);
    });
  scanClass(c);
  return out;
}

/** Setter name → the fields it sets and from which parameter position. */
type Setters = ReadonlyMap<string, ReadonlyArray<{ readonly field: string; readonly index: number }>> | null;

class MethodWalker {
  readonly f = emptyFacts();
  private readonly handled = new Set<LambdaExpr>();
  private readonly reassigned: Set<string>;

  constructor(
    private readonly cls: ClassFacts,
    private readonly known: ReadonlySet<string>,
    body: Stmt | null,
    private readonly isStatic: boolean,
    /** For a constructor: this class's setters, whose stores a call from the constructor makes. */
    private readonly setters: Setters = null,
  ) {
    this.reassigned = reassigned(body, new Set());
  }

  private isField(name: string, env: ReadonlyMap<string, Bind>): boolean {
    return !env.has(name) && (this.cls.instanceFields.has(name) || this.cls.staticFields.has(name));
  }

  /** The field an expression is: `f`, `this.f`, `Own.STATIC`, or a local alias of a field. */
  private field(e: Expr, env: ReadonlyMap<string, Bind>): string | null {
    if (e.k === 'name') {
      const b = env.get(e.name);
      if (b !== undefined) return b.k === 'alias' && b.via === 'field' ? b.field : null;
      return this.isField(e.name, env) ? e.name : null;
    }
    if (e.k === 'get' && e.obj.k === 'this' && !this.isStatic) return e.name;
    if (e.k === 'get' && e.obj.k === 'name' && e.obj.name === this.cls.decl.name && !env.has(e.obj.name) && this.cls.staticFields.has(e.name)) return e.name;
    // A getter of this class that only returns a field: `tier().m()` is a call on what `tier` holds.
    if (e.k === 'call' && e.args.length === 0 && (e.obj === null || e.obj.k === 'this') && !this.isStatic) return this.cls.getters.get(e.name) ?? null;
    return null;
  }

  /** `f.get(k)`, `f[k]`, or a local alias of one: an item looked up in a held map. */
  private lookup(e: Expr, env: ReadonlyMap<string, Bind>): string | null {
    if (e.k === 'call' && e.name === 'get' && e.obj !== null) return this.field(e.obj, env);
    if (e.k === 'index') return this.field(e.obj, env);
    if (e.k === 'name') {
      const b = env.get(e.name);
      if (b?.k === 'alias' && b.via === 'lookup') return b.field;
    }
    return null;
  }

  /** The held collection a loop walks: `f`, `f.values()`, `new ArrayList<>(f)`, `List.copyOf(f)`. */
  private held(e: Expr, env: ReadonlyMap<string, Bind>): string | null {
    const direct = this.field(e, env);
    if (direct !== null) return direct;
    if (e.k === 'call' && e.obj !== null) {
      const f = this.field(e.obj, env);
      if (f !== null) return f;
      if (e.obj.k === 'name' && /^[A-Z]/.test(e.obj.name) && !env.has(e.obj.name) && /^(copyOf|unmodifiable\w*)$/.test(e.name) && e.args[0] !== undefined) return this.field(e.args[0], env);
    }
    if (e.k === 'new' && !this.known.has(e.type.simple) && e.args.length === 1 && e.args[0] !== undefined) return this.field(e.args[0], env);
    if (e.k === 'cast') return this.held(e.expr, env);
    return null;
  }

  /** The item type of a held collection: the last type argument (a Map's values), or the array element. */
  private elem(field: string): TypeRef | null {
    const t = this.cls.fieldTypes.get(field);
    if (t === undefined) return null;
    if (t.dims > 0) return { ...t, dims: 0, text: t.text.replace(/(\[\])+$/, '') };
    return t.args[t.args.length - 1] ?? null;
  }

  private isStaticRef(e: Expr, env: ReadonlyMap<string, Bind>): boolean {
    return e.k === 'name' && /^[A-Z]/.test(e.name) && !env.has(e.name) && !this.cls.instanceFields.has(e.name) && !this.cls.staticFields.has(e.name);
  }

  /** The learner's classes constructed as items of a collection expression. */
  private made(e: Expr): string[] {
    if (e.k === 'new') {
      if (this.known.has(e.type.simple)) return [e.type.simple];
      return e.body === null && /^(ArrayList|LinkedList|HashMap|LinkedHashMap|TreeMap|HashSet|LinkedHashSet|TreeSet|ArrayDeque|EnumMap|Vector)$/.test(e.type.simple) ? e.args.flatMap((a) => this.made(a)) : [];
    }
    if (e.k === 'arrayinit') return e.items.flatMap((a) => this.made(a));
    if (e.k === 'newarray') return e.init === null ? [] : this.made(e.init);
    if (e.k === 'call') {
      const key = e.obj === null ? e.name : e.obj.k === 'name' ? `${e.obj.name}.${e.name}` : e.obj.k === 'get' ? `${e.obj.name}.${e.name}` : '';
      if (MAKERS.has(key)) return e.args.flatMap((a) => this.made(a));
    }
    if (e.k === 'cast') return this.made(e.expr);
    return [];
  }

  private addBuild(field: string, classes: string[], line: number): void {
    if (classes.length === 0) return;
    const had = this.f.builds.find((b) => b.field === field);
    if (had !== undefined) had.classes.push(...classes);
    else this.f.builds.push({ field, classes: [...classes], line });
  }

  private typeField(e: Expr, env: ReadonlyMap<string, Bind>): boolean {
    if (e.k === 'get') return e.name === 'type' || e.name === 'kind';
    if (e.k === 'name') return (e.name === 'type' || e.name === 'kind') && this.isField(e.name, env);
    if (e.k === 'call') return e.args.length === 0 && ['getType', 'getKind', 'type', 'kind'].includes(e.name) && e.obj !== null;
    return false;
  }

  private literal(e: Expr): boolean {
    if (e.k === 'lit') return e.lit === 'str' || e.lit === 'char';
    return e.k === 'get' && e.obj.k === 'name' && /^[A-Z]/.test(e.obj.name) && isCaps(e.name);
  }

  private getClassCall(e: Expr): boolean {
    return (e.k === 'call' && e.name === 'getClass' && e.args.length === 0) || (e.k === 'call' && (e.name === 'getSimpleName' || e.name === 'getName') && e.obj !== null && this.getClassCall(e.obj));
  }

  walkBody(body: Stmt, params: ReadonlyArray<string>, types: ReadonlyArray<string | null> = []): void {
    const env = new Map<string, Bind>(params.map((p, i) => [p, { k: 'param', type: types[i] ?? null }]));
    this.stmt(body, { guarded: false, returned: false, yieldReturned: false, env });
  }

  walkExpr(e: Expr, env: Map<string, Bind>): void {
    this.expr(e, { guarded: false, returned: false, yieldReturned: false, env });
  }

  private declare(env: Map<string, Bind>, v: LocalVar, type: TypeRef | null = null): void {
    let b: Bind = { k: 'local', type: type === null ? null : type.text };
    if (v.init !== null && !this.reassigned.has(v.name)) {
      const f = this.field(v.init, env);
      const l = f === null ? this.lookup(v.init, env) : null;
      if (f !== null) b = { k: 'alias', via: 'field', field: f };
      else if (l !== null) b = { k: 'alias', via: 'lookup', field: l };
    }
    env.set(v.name, b);
  }

  /** A loop body can end the walk early: a return, or a break that leaves this loop. */
  private canStop(s: Stmt | Expr, depth = 0): boolean {
    if (s.k === 'return') return true;
    if (s.k === 'break') return s.label || depth === 0;
    if (s.k === 'lambda' || s.k === 'class') return false;
    const inner = s.k === 'for' || s.k === 'foreach' || s.k === 'while' || s.k === 'do' || s.k === 'switch' ? depth + 1 : depth;
    return children(s).some((k) => this.canStop(k, inner));
  }

  /** `x = x.f` inside a loop: following a chain of objects. */
  private scanFollows(s: Stmt): void {
    visit(s, (n) => {
      if (n.k === 'assign' && n.op === '=' && n.left.k === 'name' && n.right.k === 'get' && n.right.obj.k === 'name' && n.right.obj.name === n.left.name) this.f.follows.push({ field: n.right.name, line: n.line });
    });
  }

  private earlyExit(s: Stmt): boolean {
    if (s.k !== 'if') return false;
    const exits = (b: Stmt | null): boolean => b !== null && (b.k === 'return' || b.k === 'throw' || (b.k === 'block' && b.stmts.some((x) => x.k === 'return' || x.k === 'throw')));
    return exits(s.then) || exits(s.else);
  }

  private stmt(s: Stmt, ctx: Ctx): void {
    const g = ctx.guarded;
    const base = { ...ctx, returned: false };
    switch (s.k) {
      case 'block': {
        const env = new Map(ctx.env);
        let after = false;
        for (const st of s.stmts) {
          this.stmt(st, { ...base, guarded: g || after, env });
          if (st.k === 'local') for (const v of st.vars) this.declare(env, v, st.type);
          if (this.earlyExit(st)) after = true;
        }
        return;
      }
      case 'local':
        for (const v of s.vars) if (v.init !== null) this.expr(v.init, base);
        return;
      case 'expr':
        this.expr(s.expr, base);
        return;
      case 'exprs':
        for (const e of s.exprs) this.expr(e, base);
        return;
      case 'if':
        this.expr(s.test, { ...base, guarded: true });
        this.stmt(s.then, { ...base, guarded: true });
        if (s.else !== null) this.stmt(s.else, { ...base, guarded: true });
        return;
      case 'for': {
        const env = new Map(ctx.env);
        const inner = { ...base, guarded: true, env };
        for (const st of s.init) {
          this.stmt(st, inner);
          if (st.k === 'local') for (const v of st.vars) env.set(v.name, { k: 'local' });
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
        const viaValues = s.iter.k !== 'call' || s.iter.name === 'values' || s.iter.name === 'stream';
        env.set(s.name, coll !== null ? { k: 'each', field: coll, stops: this.canStop(s.body), elem: viaValues ? this.elem(coll) : null } : { k: 'local' });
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
      case 'switch':
        this.switchTypeChecks(s.disc, s.cases, s.line, ctx.env);
        this.expr(s.disc, base);
        this.cases(s.cases, { ...base, guarded: true }, false);
        return;
      case 'return':
        if (s.expr !== null) this.expr(s.expr, { ...base, returned: s.expr.k === 'new' || s.expr.k === 'cond' || s.expr.k === 'switch' });
        return;
      case 'yield':
        this.expr(s.expr, { ...base, returned: ctx.yieldReturned && (s.expr.k === 'new' || s.expr.k === 'cond' || s.expr.k === 'switch') });
        return;
      case 'throw':
        this.expr(s.expr, base);
        return;
      case 'try': {
        const env = new Map(ctx.env);
        for (const r of s.resources) {
          this.stmt(r, { ...base, env });
          if (r.k === 'local') for (const v of r.vars) env.set(v.name, { k: 'local' });
        }
        this.stmt(s.block, { ...base, env });
        for (const c of s.catches) this.stmt(c.block, { ...base, env: new Map([...ctx.env, [c.name, { k: 'local' }]]) });
        if (s.fin !== null) this.stmt(s.fin, base);
        return;
      }
      case 'sync':
        this.expr(s.lock, base);
        this.stmt(s.block, base);
        return;
      case 'labeled':
        this.stmt(s.stmt, base);
        return;
      default:
        return;
    }
  }

  private cases(cases: ReadonlyArray<SwitchCase>, ctx: Ctx, returned: boolean): void {
    // Colon-style cases share one scope, as in Java.
    const env = new Map(ctx.env);
    for (const c of cases) {
      const inner: Ctx = { ...ctx, env, yieldReturned: returned };
      for (const l of c.labels) this.expr(l, { ...inner, returned: false });
      if (c.guard !== null) this.expr(c.guard, { ...inner, returned: false });
      for (const st of c.body) {
        this.stmt(st, inner);
        if (st.k === 'local') for (const v of st.vars) this.declare(env, v, st.type);
      }
      if (c.expr !== null) this.expr(c.expr, { ...inner, returned });
    }
  }

  private switchTypeChecks(disc: Expr, cases: ReadonlyArray<SwitchCase>, line: number, env: ReadonlyMap<string, Bind>): void {
    if (this.typeField(disc, env)) this.f.typeChecks.push({ line, text: 'switch on a type field' });
    if (cases.some((c) => c.patterns.length > 0)) this.f.typeChecks.push({ line, text: 'switch on the class of an object' });
  }

  /** Lambdas handed the items of a held collection: `f.forEach(x -> …)`, `f.stream().filter(x -> …).findFirst()`. */
  private chain(top: CallExpr, ctx: Ctx): void {
    const ops: CallExpr[] = [];
    let cur: Expr = top;
    let root: string | null = null;
    while (cur.k === 'call' && cur.obj !== null) {
      ops.unshift(cur);
      const f = this.field(cur.obj, ctx.env);
      if (f !== null) {
        root = f;
        break;
      }
      cur = cur.obj;
    }
    if (root === null) return;
    const stops = ops.some((o) => STOPS.has(o.name));
    // Whether the items are still the collection's own items, and whether their type is known.
    let elemKnown = true;
    for (const [i, op] of ops.entries()) {
      if (i === 0 && (op.name === 'values' || op.name === 'entrySet' || op.name === 'keySet')) {
        elemKnown = op.name === 'values';
        continue;
      }
      if (ITER.has(op.name)) {
        const lam = op.args[0];
        if (lam !== undefined && lam.k === 'lambda' && !this.handled.has(lam)) {
          const mapForEach = i === 0 && op.name === 'forEach' && lam.params.length === 2;
          const p = mapForEach ? lam.params[1] : lam.params[0];
          if (p !== undefined) {
            this.handled.add(lam);
            const env = new Map(ctx.env);
            for (const q of lam.params) env.set(q, { k: 'local' });
            env.set(p, { k: 'each', field: root, stops, elem: elemKnown ? this.elem(root) : null });
            const inner: Ctx = { guarded: true, returned: false, yieldReturned: false, env };
            if (lam.body.k === 'block') this.stmt(lam.body as Stmt, inner);
            else this.expr(lam.body as Expr, inner);
          }
        }
      }
      if (!KEEPS.has(op.name)) break;
    }
  }

  private call(c: CallExpr, ctx: Ctx): void {
    const g = ctx.guarded;
    const env = ctx.env;
    this.chain(c, ctx);
    if (c.name === 'equals' && c.obj !== null && c.args.length === 1 && c.args[0] !== undefined) {
      const a = c.args[0];
      if ((this.typeField(c.obj, env) && this.literal(a)) || (this.literal(c.obj) && this.typeField(a, env))) this.f.typeChecks.push({ line: c.line, text: 'type field compared with a literal' });
      else if (this.getClassCall(c.obj) || this.getClassCall(a)) this.f.typeChecks.push({ line: c.line, text: 'getClass() comparison' });
    }
    if (c.name === 'isInstance' && c.obj?.k === 'classlit') this.f.typeChecks.push({ line: c.line, text: `instanceof ${c.obj.type}` });
    const obj = c.obj;
    if ((obj === null || obj.k === 'this') && this.setters !== null) {
      // The constructor hands its parameter to a setter of this class: the field is set from it.
      for (const st of this.setters.get(c.name) ?? []) {
        const a = c.args[st.index];
        if (a?.k === 'name' && env.get(a.name)?.k === 'param') this.f.stores.push({ field: st.field, param: a.name, line: c.line });
      }
    }
    if (obj === null) {
      if (c.name !== 'this' && c.name !== 'super') this.f.calls.push({ via: 'self', field: '', method: c.name, line: c.line, guarded: g });
      return;
    }
    if (obj.k === 'this') {
      this.f.calls.push({ via: 'self', field: '', method: c.name, line: c.line, guarded: g });
      return;
    }
    if (obj.k === 'super') return;
    const f = this.field(obj, env);
    if (f !== null) {
      if (COLLECT.has(c.name)) for (const a of c.args) if (a.k === 'name' && env.get(a.name)?.k === 'param') this.f.collects.push({ field: f, param: a.name, line: c.line, onThis: true });
      if (FILL.has(c.name)) this.addBuild(f, c.args.flatMap((a) => (a.k === 'new' && this.known.has(a.type.simple) ? [a.type.simple] : [])), c.line);
      this.f.calls.push({ via: 'field', field: f, method: c.name, line: c.line, guarded: g });
      return;
    }
    const b = obj.k === 'name' ? env.get(obj.name) : undefined;
    if (b?.k === 'each') {
      const sam = b.elem === null ? undefined : SAM[b.elem.simple];
      this.f.calls.push({ via: 'each', field: b.field, method: sam === c.name ? '()' : c.name, line: c.line, guarded: true, stops: b.stops });
      return;
    }
    const looked = this.lookup(obj, env);
    if (looked !== null) this.f.calls.push({ via: 'lookup', field: looked, method: c.name, line: c.line, guarded: g });
    else if (obj.k === 'get' && obj.obj.k !== 'this' && !this.isStaticRef(obj.obj, env)) this.f.calls.push({ via: 'member', field: obj.name, method: c.name, line: c.line, guarded: g });
    else if (obj.k === 'name' && (b?.k === 'param' || b?.k === 'local') && b.type !== undefined && b.type !== null && b.type !== 'var')
      this.f.calls.push({ via: 'typed', field: obj.name, method: c.name, line: c.line, guarded: g, declaredType: b.type });
    if (COLLECT_OTHER.has(c.name) && obj.k === 'get' && obj.obj.k !== 'this' && !this.isStaticRef(obj.obj, env) && this.field(obj, env) === null)
      for (const a of c.args) if (a.k === 'name') this.f.collects.push({ field: obj.name, param: a.name, line: c.line, onThis: false });
  }

  private assign(a: Extract<Expr, { k: 'assign' }>, env: ReadonlyMap<string, Bind>): void {
    const l = a.left;
    let target: string | null = null;
    if (l.k === 'name' && this.isField(l.name, env)) target = l.name;
    else if (l.k === 'get' && l.obj.k === 'this') target = l.name;
    else if (l.k === 'get' && l.obj.k === 'name' && l.obj.name === this.cls.decl.name && this.cls.staticFields.has(l.name)) target = l.name;
    if (target !== null) {
      const instance = !this.cls.staticFields.has(target);
      if (instance) this.f.writes.add(target);
      if (a.op === '=') {
        if (instance && a.right.k === 'name' && env.get(a.right.name)?.k === 'param') this.f.stores.push({ field: target, param: a.right.name, line: a.line });
        // A held collection filled with new objects; `f = new X()` itself is the field's class, not a build.
        if (!(a.right.k === 'new' && this.known.has(a.right.type.simple))) this.addBuild(target, this.made(a.right), a.line);
        if (a.right.k === 'new' && !this.f.newOf.has(target)) this.f.newOf.set(target, a.right.type.simple);
      }
    }
    if (l.k === 'get' && l.obj.k === 'name' && env.get(l.obj.name)?.k === 'param') this.f.paramWrites.push({ param: l.obj.name, field: l.name, line: a.line });
  }

  private expr(e: Expr, ctx: Ctx): void {
    const env = ctx.env;
    const plain: Ctx = { ...ctx, returned: false };
    switch (e.k) {
      case 'name':
        if (!env.has(e.name) && this.cls.instanceFields.has(e.name) && !this.isStatic) this.f.fieldsUsed.add(e.name);
        return;
      case 'get':
        if (e.obj.k === 'this') this.f.fieldsUsed.add(e.name);
        this.expr(e.obj, plain);
        return;
      case 'call':
        this.call(e, ctx);
        if (e.obj !== null) this.expr(e.obj, plain);
        for (const a of e.args) if (!(a.k === 'lambda' && this.handled.has(a))) this.expr(a, plain);
        return;
      case 'new':
        if (this.known.has(e.type.simple)) this.f.creates.push({ name: e.type.simple, line: e.line, returned: ctx.returned });
        if (e.outer !== null) this.expr(e.outer, plain);
        for (const a of e.args) this.expr(a, plain);
        return;
      case 'newarray':
        for (const d of e.dims) this.expr(d, plain);
        if (e.init !== null) this.expr(e.init, plain);
        return;
      case 'arrayinit':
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
          if (this.getClassCall(e.left) || this.getClassCall(e.right)) this.f.typeChecks.push({ line: e.line, text: 'getClass() comparison' });
        }
        const inner = e.op === '&&' || e.op === '||' ? { ...plain, guarded: true } : plain;
        this.expr(e.left, inner);
        this.expr(e.right, inner);
        return;
      }
      case 'instanceof':
        this.f.typeChecks.push({ line: e.line, text: `instanceof ${e.type.simple}` });
        this.expr(e.expr, plain);
        return;
      case 'unary':
      case 'cast':
        this.expr(e.expr, e.k === 'cast' ? ctx : plain);
        return;
      case 'cond': {
        const inner = { ...ctx, guarded: true, returned: ctx.returned };
        this.expr(e.test, inner);
        this.expr(e.then, inner);
        this.expr(e.else, inner);
        return;
      }
      case 'lambda': {
        const lenv = new Map(env);
        for (const p of e.params) lenv.set(p, { k: 'local' });
        if (e.body.k === 'block') this.stmt(e.body as Stmt, { ...plain, env: lenv });
        else this.expr(e.body as Expr, { ...plain, env: lenv, returned: true });
        return;
      }
      case 'mref':
        this.expr(e.obj, plain);
        return;
      case 'switch':
        this.switchTypeChecks(e.disc, e.cases, e.line, env);
        this.expr(e.disc, plain);
        this.cases(e.cases, { ...plain, guarded: true }, ctx.returned);
        return;
      default:
        return;
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Classes → CodeClass

const HARNESS = new Set(['Main', 'Op', 'Json', 'Odyssey']);

function allClasses(top: ReadonlyArray<ClassDecl>): ClassDecl[] {
  const out: ClassDecl[] = [];
  const add = (c: ClassDecl): void => {
    if (c.kind === 'annotation' || c.kind === 'anonymous') return;
    out.push(c);
    for (const k of c.constants) if (k.body !== null) out.push(k.body);
    for (const n of c.nested) add(n);
    for (const l of c.locals) add(l);
    // Named classes declared inside anonymous class bodies.
    const anon = (d: ClassDecl): void => {
      for (const l of d.locals) add(l);
      for (const n of d.nested) add(n);
    };
    visitAnon(c, anon);
  };
  for (const c of top) add(c);
  return out;
}

function visitAnon(c: ClassDecl, fn: (d: ClassDecl) => void): void {
  const scan = (root: Stmt | Expr | null): void =>
    visit(root, (n) => {
      if (n.k === 'new' && n.body !== null) {
        fn(n.body);
        visitAnon(n.body, fn);
      }
    });
  for (const f of c.fields) scan(f.init);
  for (const m of c.methods) scan(m.body);
  for (const b of c.inits) scan(b.block);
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

/** Initializer facts come first: field initializers run before the constructor body. */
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

/** A lambda or method reference that makes one of the learner's classes: `X::new`, `() -> new X()`. */
function makerOf(e: Expr, known: ReadonlySet<string>): string | null {
  if (e.k === 'mref' && e.name === 'new' && e.obj.k === 'name') {
    const n = e.obj.name.split('.').pop() ?? '';
    return known.has(n) ? n : null;
  }
  if (e.k === 'lambda') {
    const b = e.body;
    if (b.k === 'new') return known.has(b.type.simple) ? b.type.simple : null;
    if (b.k === 'block' && b.stmts.length === 1) {
      const r = b.stmts[0];
      if (r?.k === 'return' && r.expr?.k === 'new' && known.has(r.expr.type.simple)) return r.expr.type.simple;
    }
  }
  return null;
}

function creatorMapsOf(c: ClassDecl, known: ReadonlySet<string>): CreatorMap[] {
  const out: CreatorMap[] = [];
  const valuesOf = (e: Expr): Expr[] => {
    if (e.k !== 'call') return [];
    const key = e.obj?.k === 'name' ? `${e.obj.name}.${e.name}` : e.name;
    if (key === 'Map.of') return e.args.filter((_, i) => i % 2 === 1);
    if (key === 'Map.ofEntries') return e.args.flatMap(valuesOf);
    if (key === 'Map.entry' || key === 'entry') return e.args.slice(1);
    return [];
  };
  for (const f of c.fields) {
    const makes: string[] = [];
    let line = f.line;
    if (f.init !== null) for (const v of valuesOf(f.init)) makes.push(...[makerOf(v, known)].filter((x): x is string => x !== null));
    const puts: number[] = [];
    const scan = (root: Stmt | Expr | null): void =>
      visit(root, (n) => {
        if (n.k !== 'call' || (n.name !== 'put' && n.name !== 'putIfAbsent') || n.obj === null) return;
        const target = n.obj.k === 'name' ? n.obj.name : n.obj.k === 'get' && (n.obj.obj.k === 'this' || (n.obj.obj.k === 'name' && n.obj.obj.name === c.name)) ? n.obj.name : null;
        const v = n.args[1];
        if (target !== f.name || v === undefined) return;
        const m = makerOf(v, known);
        if (m !== null) {
          makes.push(m);
          puts.push(n.line);
        }
      });
    for (const m of c.methods) scan(m.body);
    for (const b of c.inits) scan(b.block);
    if (f.init === null || valuesOf(f.init).length === 0) line = puts[0] ?? f.line;
    const distinct = [...new Set(makes)];
    if (distinct.length >= 2) out.push({ name: `${c.name}.${f.name}`, line, makes: distinct });
  }
  if (c.kind === 'enum') {
    const makes = [...new Set(c.constants.flatMap((k) => k.args.flatMap((a) => [makerOf(a, known)].filter((x): x is string => x !== null))))];
    if (makes.length >= 2) out.push({ name: c.name, line: c.line, makes });
  }
  return out;
}

/** Reads the learner's Java files into language-neutral class facts. */
export function readJava(files: ReadonlyArray<{ readonly name: string; readonly content: string }>): ReadJava {
  const parsed: Array<{ file: string; classes: ClassDecl[] }> = [];
  for (const file of files) {
    try {
      const top = new Parser(tokenize(file.content)).compilationUnit();
      const base = (file.name.split(/[\\/]/).pop() ?? file.name).replace(/\.java$/, '');
      if (HARNESS.has(base) && top.some((c) => c.name === base)) continue;
      parsed.push({ file: file.name, classes: allClasses(top) });
    } catch (e) {
      if (e instanceof JavaSyntaxError) return { ok: false, message: e.message, file: file.name, line: e.line };
      throw e;
    }
  }
  const decls = parsed.flatMap((p) => p.classes.map((c) => ({ c, file: p.file })));
  const known = new Set(decls.map((d) => d.c.name));
  const byName = new Map<string, ClassDecl>();
  for (const { c } of decls) if (!byName.has(c.name)) byName.set(c.name, c);
  const fileOf: Record<string, string> = {};
  for (const { c, file } of decls) fileOf[c.name] ??= file;

  const facts = (c: ClassDecl): ClassFacts => {
    const instanceFields = new Set<string>();
    const staticFields = new Set<string>();
    const fieldTypes = new Map<string, TypeRef>();
    const isStaticField = (f: FieldDecl, owner: ClassDecl): boolean => f.mods.has('static') || owner.kind === 'interface';
    for (const f of c.fields) {
      (isStaticField(f, c) ? staticFields : instanceFields).add(f.name);
      fieldTypes.set(f.name, f.type);
    }
    for (const r of c.components) {
      instanceFields.add(r.name);
      fieldTypes.set(r.name, r.type);
    }
    // Inherited fields a subclass can use by bare name.
    const seen = new Set<string>([c.name]);
    let p = c.parent === null ? undefined : byName.get(c.parent.simple);
    while (p !== undefined && !seen.has(p.name)) {
      seen.add(p.name);
      for (const f of p.fields) {
        if (f.mods.has('private') || instanceFields.has(f.name) || staticFields.has(f.name)) continue;
        (isStaticField(f, p) ? staticFields : instanceFields).add(f.name);
        if (!fieldTypes.has(f.name)) fieldTypes.set(f.name, f.type);
      }
      p = p.parent === null ? undefined : byName.get(p.parent.simple);
    }
    const getters = new Map<string, string>();
    for (const m of c.methods) {
      if (m.kind !== 'method' || m.mods.has('static') || m.params.length > 0 || m.body === null) continue;
      const returns: Array<Expr | null> = [];
      const locals = new Set<string>();
      const scan = (n: Stmt | Expr): void => {
        if (n.k === 'lambda') return;
        if (n.k === 'return') returns.push(n.expr);
        if (n.k === 'local') for (const v of n.vars) locals.add(v.name);
        for (const k of children(n)) scan(k);
      };
      scan(m.body);
      const fieldOf = (e: Expr | null): string | null => (e === null ? null : e.k === 'name' && instanceFields.has(e.name) && !locals.has(e.name) ? e.name : e.k === 'get' && e.obj.k === 'this' && instanceFields.has(e.name) ? e.name : null);
      const got = new Set(returns.map(fieldOf));
      const only = [...got][0];
      if (returns.length > 0 && got.size === 1 && only !== null && only !== undefined) getters.set(m.name, only);
    }
    return { decl: c, instanceFields, staticFields, fieldTypes, getters };
  };

  const classes: CodeClass[] = [];
  const creatorMaps: CreatorMap[] = [];
  for (const { c, file } of decls) {
    const cf = facts(c);
    const isInterface = c.kind === 'interface';
    const walk = (body: Stmt | null, params: ReadonlyArray<string>, isStatic: boolean, setters: Setters = null, types: ReadonlyArray<string | null> = []): Facts => {
      const w = new MethodWalker(cf, known, body, isStatic, setters);
      if (body !== null) {
        w.walkBody(body, params, types);
      }
      w.f.params = [...params];
      w.f.throwsOnly = body !== null && body.k === 'block' && body.stmts.length === 1 && body.stmts[0]?.k === 'throw';
      return w.f;
    };
    // Field initializers and initializer blocks, as the statements they are.
    const initFacts = (isStatic: boolean): Facts => {
      const stmts: Stmt[] = [];
      for (const f of c.fields) {
        if ((f.mods.has('static') || isInterface) !== isStatic || f.init === null) continue;
        stmts.push({ k: 'expr', line: f.line, expr: { k: 'assign', line: f.line, op: '=', left: { k: 'name', line: f.line, name: f.name }, right: f.init } });
      }
      for (const b of c.inits) if (b.isStatic === isStatic) stmts.push(b.block);
      return walk({ k: 'block', line: c.line, stmts }, [], isStatic);
    };
    const inst = initFacts(false);
    const stat = initFacts(true);
    const firstInitLine = Math.min(...c.fields.filter((f) => f.init !== null && !f.mods.has('static')).map((f) => f.line), ...c.inits.filter((b) => !b.isStatic).map((b) => b.block.line), Number.MAX_SAFE_INTEGER);

    const newOf = new Map<string, string>();
    for (const [k, v] of inst.newOf) newOf.set(k, v);
    const methods: CodeMethod[] = [];
    let staticSelf: CodeClass['staticSelf'] = null;
    // Methods first, so a constructor that calls a setter of this class can be read through it.
    const walked = new Map<MethodDecl, Facts>();
    const setters = new Map<string, Array<{ field: string; index: number }>>();
    for (const m of c.methods) {
      if (m.kind !== 'method') continue;
      const f = walk(m.body, m.params.map((p) => p.name), m.mods.has('static'), null, m.params.map((p) => p.type.text));
      walked.set(m, f);
      if (!m.mods.has('static') && f.stores.length > 0) setters.set(m.name, [...(setters.get(m.name) ?? []), ...f.stores.map((st) => ({ field: st.field, index: m.params.findIndex((p) => p.name === st.param) }))]);
    }
    for (const m of c.methods) {
      const isStatic = m.mods.has('static');
      const f = walked.get(m) ?? walk(m.body, m.params.map((p) => p.name), isStatic, setters, m.params.map((p) => p.type.text));
      for (const [k, v] of f.newOf) if (!newOf.has(k)) newOf.set(k, v);
      if (m.kind === 'constructor') {
        const delegates = m.body?.k === 'block' && m.body.stmts[0]?.k === 'expr' && m.body.stmts[0].expr.k === 'call' && m.body.stmts[0].expr.obj === null && m.body.stmts[0].expr.name === 'this';
        if (!delegates) mergeFacts(f, inst);
        if (m.compact) for (const comp of c.components) f.stores.push({ field: comp.name, param: comp.name, line: m.line }), f.writes.add(comp.name);
      }
      const isAbstract = m.kind === 'method' && m.body === null && (m.mods.has('abstract') || (isInterface && !isStatic));
      methods.push(factsToMethod(m.name, m.line, m.kind, isStatic, m.mods.has('private'), isAbstract, f));
      if (isStatic && m.body !== null) {
        visit(m.body, (n) => {
          if (staticSelf !== null || n.k !== 'assign' || n.op !== '=' || n.right.k !== 'new' || n.right.type.simple !== c.name) return;
          const l = n.left;
          const target = l.k === 'name' ? l.name : l.k === 'get' && l.obj.k === 'name' && l.obj.name === c.name ? l.name : null;
          if (target !== null && cf.staticFields.has(target)) staticSelf = { field: target, line: n.line };
        });
      }
    }
    if (c.kind === 'record' && !c.methods.some((m) => m.kind === 'constructor' && (m.compact || m.params.length === c.components.length))) {
      const f = emptyFacts();
      f.params = c.components.map((r) => r.name);
      for (const r of c.components) {
        f.stores.push({ field: r.name, param: r.name, line: c.line });
        f.writes.add(r.name);
        f.fieldsUsed.add(r.name);
      }
      mergeFacts(f, inst);
      methods.unshift(factsToMethod('constructor', c.line, 'constructor', false, false, false, f));
    } else if (!c.methods.some((m) => m.kind === 'constructor') && hasWork(inst) && c.kind !== 'interface') {
      methods.unshift(factsToMethod('constructor', firstInitLine === Number.MAX_SAFE_INTEGER ? c.line : firstInitLine, 'constructor', false, false, false, inst));
    }
    if (hasWork(stat)) methods.push(factsToMethod('static {}', Math.min(...c.fields.filter((f) => f.init !== null && (f.mods.has('static') || isInterface)).map((f) => f.line), ...c.inits.filter((b) => b.isStatic).map((b) => b.block.line)), 'constructor', true, true, false, stat));

    for (const f of c.fields) {
      if (staticSelf === null && (f.mods.has('static') || isInterface) && f.init?.k === 'new' && f.init.type.simple === c.name && f.init.body === null) staticSelf = { field: f.name, line: f.line };
    }
    if (staticSelf === null) {
      for (const b of c.inits.filter((x) => x.isStatic))
        visit(b.block, (n) => {
          if (staticSelf === null && n.k === 'assign' && n.op === '=' && n.right.k === 'new' && n.right.type.simple === c.name && n.left.k === 'name' && cf.staticFields.has(n.left.name)) staticSelf = { field: n.left.name, line: n.line };
        });
    }

    const fields: CodeField[] = [
      ...c.components.map((r): CodeField => ({ name: r.name, line: c.line, isPrivate: true, newOf: null, declaredType: r.type.text })),
      ...c.fields
        .filter((f) => !f.mods.has('static') && !isInterface)
        .map((f): CodeField => ({ name: f.name, line: f.line, isPrivate: f.mods.has('private'), newOf: newOf.get(f.name) ?? null, declaredType: f.type.text })),
    ];
    classes.push({
      name: c.name,
      line: c.line,
      parent: c.parent?.simple ?? null,
      interfaces: c.interfaces.map((t) => t.simple),
      isInterface,
      isAbstract: c.mods.has('abstract'),
      methods,
      fields,
      creates: classCreates(c),
      staticSelf,
    });
    for (const m of creatorMapsOf(c, known)) {
      creatorMaps.push(m);
      fileOf[m.name] ??= file;
    }
  }
  return { ok: true, classes, creatorMaps, fileOf };
}
