/**
 * The C++/Java source rewriter for tracing and counting the learner's own code (design:
 * STUDIO-DEPTH-PLAN, "[B] Design: tracing and growth"). It is structural, not a full parser:
 *
 * - A tokenizer skips comments, strings, character literals, C++ raw strings and preprocessor lines.
 * - Every `{` is classified: a code block (function, method, lambda, control-statement or nested
 *   block), a class body, or an initializer. Only code blocks are instrumented.
 * - Inside a code block, a statement starts after `{`, after `;` outside parentheses, after a `}`
 *   that closed a code block, and after a `case …:` / `default:` label. Before each statement
 *   start, a step call is inserted ON THE SAME LINE, so compiler line numbers do not move.
 *   Not instrumented, and listed in `skipped`: the single-statement body of an if/else/for/while
 *   without braces, Java `super(…)`/`this(…)` constructor calls, and `case X ->` arms.
 * - Watched variables: the function's parameters and the locals declared (with a value) in earlier
 *   statements of the same or an enclosing block. A lambda body sees only its own parameters and
 *   locals (a C++ `[]` capture or a Java effectively-final rule would reject outer names), except
 *   a C++ lambda that captures everything by reference, `[&]`. An instance method of the Java
 *   class `Solution` also sees that class's instance fields. Variables
 *   declared directly inside a switch body are never watched (a later case may not have run their
 *   initializer). A name whose declaration the reader is not sure of is left out, never guessed.
 *
 * Proof: the corpus test rewrites every verified reference solution and checks that it still
 * compiles and passes the judge, and that the step count equals the trace length.
 */

export type RewriteMode = 'trace' | 'count';
type Lang = 'cpp' | 'java';

interface Tok {
  readonly t: string;
  readonly kind: 'id' | 'num' | 'str' | 'punct';
  readonly start: number;
  readonly line: number;
}

const PUNCT3 = ['<<=', '>>=', '...', '->*', '<=>', '>>>'];
const PUNCT2 = ['::', '->', '++', '--', '<<', '>>', '<=', '>=', '==', '!=', '&&', '||', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '.*'];

export function tokenize(src: string, lang: Lang): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  let line = 1;
  let lineStart = true;
  const n = src.length;
  while (i < n) {
    const c = src[i] ?? '';
    if (c === '\n') {
      line++;
      i++;
      lineStart = true;
      continue;
    }
    if (c === ' ' || c === '\t' || c === '\r' || c === '\f' || c === '\v') {
      i++;
      continue;
    }
    if (lang === 'cpp' && c === '#' && lineStart) {
      // A preprocessor line (with backslash continuations).
      while (i < n && src[i] !== '\n') {
        if (src[i] === '\\' && src[i + 1] === '\n') {
          line++;
          i += 2;
          continue;
        }
        i++;
      }
      continue;
    }
    lineStart = false;
    if (c === '/' && src[i + 1] === '/') {
      while (i < n && src[i] !== '\n') i++;
      continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) {
        if (src[i] === '\n') line++;
        i++;
      }
      i += 2;
      continue;
    }
    const start = i;
    const startLine = line;
    // C++ raw string R"delim( … )delim", with an optional u8/u/U/L prefix.
    const raw = lang === 'cpp' ? /^(?:u8|u|U|L)?R"([^(\s]{0,16})\(/.exec(src.slice(i, i + 24)) : null;
    if (raw !== null) {
      const close = `)${raw[1] ?? ''}"`;
      const end = src.indexOf(close, i + raw[0].length);
      const stop = end < 0 ? n : end + close.length;
      for (let k = i; k < stop; k++) if (src[k] === '\n') line++;
      i = stop;
      out.push({ t: src.slice(start, i), kind: 'str', start, line: startLine });
      continue;
    }
    if (lang === 'java' && src.startsWith('"""', i)) {
      const end = src.indexOf('"""', i + 3);
      const stop = end < 0 ? n : end + 3;
      for (let k = i; k < stop; k++) if (src[k] === '\n') line++;
      i = stop;
      out.push({ t: src.slice(start, i), kind: 'str', start, line: startLine });
      continue;
    }
    if (c === '"' || c === "'") {
      i++;
      while (i < n && src[i] !== c) {
        if (src[i] === '\\') i++;
        else if (src[i] === '\n') line++;
        i++;
      }
      i++;
      out.push({ t: src.slice(start, i), kind: 'str', start, line: startLine });
      continue;
    }
    if (/[A-Za-z_$]/.test(c)) {
      while (i < n && /[A-Za-z0-9_$]/.test(src[i] ?? '')) i++;
      // String/char prefixes in C++: u8"…", L'…'.
      if (lang === 'cpp' && (src[i] === '"' || src[i] === "'") && /^(u8|u|U|L)$/.test(src.slice(start, i))) continue;
      out.push({ t: src.slice(start, i), kind: 'id', start, line: startLine });
      continue;
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] ?? ''))) {
      while (i < n && /[0-9A-Za-z_.']/.test(src[i] ?? '')) {
        if ((src[i] === 'e' || src[i] === 'E' || src[i] === 'p' || src[i] === 'P') && (src[i + 1] === '+' || src[i + 1] === '-')) i++;
        i++;
      }
      out.push({ t: src.slice(start, i), kind: 'num', start, line: startLine });
      continue;
    }
    const three = src.slice(i, i + 3);
    const two = src.slice(i, i + 2);
    const p = PUNCT3.includes(three) ? three : PUNCT2.includes(two) ? two : c;
    i += p.length;
    out.push({ t: p, kind: 'punct', start, line: startLine });
  }
  return out;
}

const CONTROL = new Set(['if', 'for', 'while', 'switch', 'catch', 'synchronized']);
const BLOCK_STATEMENTS = new Set([...CONTROL, 'do', 'try']);
/** Container calls that can destroy an element a reference still points at. */
const REMOVERS = new Set(['erase', 'clear', 'pop', 'pop_back', 'pop_front', 'resize', 'extract', 'swap']);
const NOT_DECL_START = new Set(['return', 'if', 'for', 'while', 'switch', 'case', 'default', 'break', 'continue', 'delete', 'throw', 'else', 'do', 'new', 'goto', 'using', 'typedef', 'sizeof', 'try', 'yield', 'assert', 'this', 'super', 'co_return', 'co_yield', 'static_assert', 'namespace', 'template', 'class', 'struct', 'enum', 'union', 'friend', 'operator', 'throws']);
const MODIFIERS = new Set(['const', 'static', 'final', 'volatile', 'constexpr', 'inline', 'mutable', 'register', 'thread_local', 'unsigned', 'signed', 'transient']);
const CPP_SCALAR_WORDS = new Set(['int', 'long', 'short', 'char', 'bool', 'double', 'float', 'size_t', 'unsigned', 'signed', 'int64_t', 'int32_t', 'uint64_t', 'uint32_t', 'll', 'ull']);
const QUALIFIERS_AFTER_PARAMS = new Set(['const', 'override', 'noexcept', 'final', 'mutable', 'volatile', '&', '&&']);

type Ctx =
  | { kind: 'block'; vars: string[]; lambda: boolean; switchBody: boolean; isDo: boolean; fn: string | null; /** A C++ `[&]` lambda. */ byRef?: boolean; /** Names the statement around a lambda is still giving a value to. */ unset?: ReadonlyArray<string>; isStatic?: boolean }
  | { kind: 'class'; /** Instance fields of the Java class `Solution`. */ fields?: ReadonlyArray<string> }
  | { kind: 'init' };

export interface RewriteResult {
  readonly code: string;
  /** Lines that got at least one step. */
  readonly instrumented: ReadonlyArray<number>;
  /** Lines holding a statement that could not be instrumented (see the module comment). */
  readonly skipped: ReadonlyArray<number>;
}


/**
 * Puts braces round a single-statement body of if/else/for/while/do, so every statement sits in a
 * block the rewriter can instrument. Braces go on the body's own line, so line numbers do not move.
 */
export function braceBodies(src: string, lang: Lang): string {
  const toks = tokenize(src, lang);
  const ends = new Map<number, number>();
  {
    const st: number[] = [];
    toks.forEach((tk, k) => {
      if (tk.t === '(' || tk.t === '[' || tk.t === '{') st.push(k);
      else if (tk.t === ')' || tk.t === ']' || tk.t === '}') {
        const o = st.pop();
        if (o !== undefined) { ends.set(o, k); ends.set(k, o); }
      }
    });
  }
  /** The token after the statement that starts at k, or -1. A `}` ends it only when it closes a
   * control statement's own block: in `return a ? new int[] { 1 } : new int[] { 2 };` the braces
   * are initializers and the statement runs to its `;`. A trailing else/while belongs to the same
   * statement. */
  const closesBlock = (close: number, k: number): boolean => {
    const first = toks[k]?.t ?? '';
    if (first === '{') return ends.get(close) === k;
    const before = toks[(ends.get(close) ?? 0) - 1]?.t ?? '';
    return BLOCK_STATEMENTS.has(first) && (before === ')' || before === 'else' || before === 'do' || before === 'try' || before === 'finally');
  };
  const endOf = (k: number): number => {
    let d = 0;
    for (let i = k; i < toks.length; i++) {
      const t = toks[i]?.t ?? '';
      if (t === '(' || t === '[' || t === '{') d++;
      else if (t === ')' || t === ']' || t === '}') {
        d--;
        if (d <= 0 && t === '}' && closesBlock(i, k)) return tail(i + 1, k);
        if (d < 0) return i;
      } else if (d === 0 && t === ';') return tail(i + 1, k);
    }
    return -1;
  };
  /** After a statement's end at j: an else, or a do-while's while, continues it. An `else` belongs
   * to this statement only when the statement itself started with `if` (the dangling-else rule):
   * in `if (a) x; else y;` the else is the enclosing if's, not part of the body `x;`. */
  const tail = (j: number, k: number): number => {
    if (toks[j]?.t === 'else' && toks[k]?.t === 'if') return toks[j + 1]?.t === '{' ? skipBlock(j + 1, k) : endOf(j + 1);
    if (toks[j]?.t === 'while' && toks[k]?.t === 'do') return endOf(j);
    return j;
  };
  const skipBlock = (open: number, k: number): number => {
    const close = ends.get(open);
    if (close === undefined) return open + 1;
    return tail(close + 1, k);
  };
  const cuts: Array<{ at: number; text: string }> = [];
  const wrap = (bodyAt: number): void => {
    const b = toks[bodyAt];
    if (b === undefined || b.t === '{' || b.t === ';') return;
    const after = endOf(bodyAt);
    if (after < 0) return;
    // The closing brace goes right after the statement's last token, never after a trailing
    // comment (which would swallow it) and never on a later line.
    const lastTok = toks[after - 1];
    if (lastTok === undefined) return;
    const stop = lastTok.start + lastTok.t.length;
    cuts.push({ at: b.start, text: '{ ' });
    cuts.push({ at: stop, text: ' }' });
  };
  for (let k = 0; k < toks.length; k++) {
    const t = toks[k]?.t ?? '';
    if (t === 'if' || t === 'while' || t === 'for' || t === 'switch') {
      if (toks[k + 1]?.t !== '(') continue;
      const close = ends.get(k + 1);
      if (close === undefined) continue;
      if (t === 'while' && isDoWhile(toks, k)) continue;
      if (t !== 'switch') wrap(close + 1);
    } else if (t === 'else') {
      if (toks[k + 1]?.t !== 'if') wrap(k + 1);
    } else if (t === 'do') {
      wrap(k + 1);
    }
  }
  let out = src;
  for (const c of [...cuts].sort((a, b) => b.at - a.at || b.text.length - a.text.length)) out = out.slice(0, c.at) + c.text + out.slice(c.at);
  return out;
}

/** True when this `while` is the tail of a do-while. */
function isDoWhile(toks: Tok[], k: number): boolean {
  const prev = toks[k - 1]?.t ?? '';
  return prev === '}' || prev === ';';
}

/**
 * Inserts step calls (trace) or tick calls (count) into the learner's C++ or Java source.
 * `splitFrames` (Java): a method's body moves to a twin method, so its `try … finally` holds one
 * call. TeaVM's WebAssembly generator breaks on some nested loops inside a `try`.
 */
export function rewrite(source: string, lang: Lang, mode: RewriteMode, splitFrames = false): RewriteResult {
  const src = braceBodies(source, lang);
  const toks = tokenize(src, lang);
  // Matching parens and brackets, both ways.
  const match = new Map<number, number>();
  {
    const st: number[] = [];
    toks.forEach((tk, k) => {
      if (tk.t === '(' || tk.t === '[' || tk.t === '{') st.push(k);
      else if (tk.t === ')' || tk.t === ']' || tk.t === '}') {
        const o = st.pop();
        if (o !== undefined) {
          match.set(o, k);
          match.set(k, o);
        }
      }
    });
  }
  // `pri` orders two inserts at the same character: a frame opens before the first step.
  const inserts: Array<{ at: number; text: string; pri: number }> = [];
  const instrumented = new Set<number>();
  const skipped = new Set<number>();
  const stack: Ctx[] = [];
  const top = (): Ctx | undefined => stack[stack.length - 1];
  /** Variables pending for the next block: function or lambda parameters, for-loop variables. */
  let pending: { vars: string[]; lambda: boolean; switchBody: boolean; isDo: boolean } | null = null;
  let parenDepth = 0;
  let afterLabel = false;
  let skipNextWhile = false;

  /** The instance fields of `Solution`, inside one of its instance methods (Java). */
  const fieldsHere = (): ReadonlyArray<string> => {
    if (lang !== 'java') return [];
    for (let k = stack.length - 1; k > 0; k--) {
      const c = stack[k];
      const around = stack[k - 1];
      if (c === undefined || c.kind !== 'block') return [];
      if (around?.kind === 'class') return c.fn !== null && c.fn !== 'Solution' && c.isStatic !== true && !c.lambda ? (around.fields ?? []) : [];
    }
    return [];
  };

  const visible = (): string[] => {
    const own = new Set<string>();
    const out: string[] = [];
    for (let k = stack.length - 1; k >= 0; k--) {
      const c = stack[k];
      if (c === undefined || c.kind !== 'block') break;
      for (const v of c.switchBody ? [] : c.vars) if (!out.includes(v) && !own.has(v)) out.push(v);
      // `[&]` reaches the names around it; the variable it is being assigned to has no value yet,
      // and nor has one it helps to work out (`auto it = find_if(…, [&](int x) { … })`).
      if (c.lambda && c.byRef !== true) break;
      if (c.lambda && c.fn !== null) own.add(c.fn);
      for (const v of c.unset ?? []) own.add(v);
      if (!c.lambda && c.fn !== null) break;
    }
    for (const f of fieldsHere()) if (!out.includes(f)) out.push(f);
    return out;
  };

  /** Names declared by the statement starting at token k (a declaration with a value), or []. */
  const declaredAt = (k: number): string[] => {
    let j = k;
    const first = toks[j];
    if (first === undefined || first.kind !== 'id' || NOT_DECL_START.has(first.t)) return [];
    while (toks[j] !== undefined && MODIFIERS.has(toks[j]?.t ?? '')) j++;
    // The type: id(::id)* <…>? [*&]* (or several scalar words: unsigned long long).
    const typeStart = j;
    let scalarOnly = true;
    if (toks[j]?.kind !== 'id') return [];
    while (toks[j]?.kind === 'id' && CPP_SCALAR_WORDS.has(toks[j]?.t ?? '') && toks[j + 1]?.kind === 'id' && CPP_SCALAR_WORDS.has(toks[j + 1]?.t ?? '')) j++;
    if (!CPP_SCALAR_WORDS.has(toks[j]?.t ?? '') && toks[j]?.t !== 'auto' && toks[j]?.t !== 'var') scalarOnly = false;
    j++;
    while (toks[j]?.t === '::' || toks[j]?.t === '.') {
      if (toks[j + 1]?.kind !== 'id') return [];
      j += 2;
      scalarOnly = false;
    }
    if (toks[j]?.t === '<') {
      // Template arguments: balance < > (with >> counting as two).
      let d = 0;
      for (; j < toks.length; j++) {
        const t = toks[j]?.t ?? '';
        if (t === '<') d++;
        else if (t === '>') d--;
        else if (t === '>>') d -= 2;
        else if (t === '>>>') d -= 3;
        else if (t === ';' || t === '{' || t === ')' || t === '=') return [];
        if (d <= 0) {
          j++;
          break;
        }
      }
      scalarOnly = false;
    }
    while (toks[j]?.t === '[' && toks[j + 1]?.t === ']') {
      j += 2; // Java array type int[]
      scalarOnly = false;
    }
    let pointer = false;
    let reference = false;
    while (toks[j]?.t === '*' || toks[j]?.t === '&' || toks[j]?.t === '&&' || toks[j]?.t === 'const') {
      if (toks[j]?.t === '*') pointer = true;
      else if (toks[j]?.t !== 'const') reference = true;
      j++;
    }
    // A C++ reference local (`list<int>& old = buckets[k]`) dangles once its container drops the
    // element (`buckets.erase(k)`); reading it for the trace would then read freed memory. If the
    // rest of its block removes anything from a container, the reference is not watched.
    if (lang === 'cpp' && reference) {
      let d = 0;
      for (let q = j; q < toks.length && d >= 0; q++) {
        const t = toks[q]?.t ?? '';
        if (t === '{') d++;
        else if (t === '}') d--;
        else if (REMOVERS.has(t) && toks[q + 1]?.t === '(' && (toks[q - 1]?.t === '.' || toks[q - 1]?.t === '->')) return [];
      }
    }
    if (j === typeStart) return [];
    const names: string[] = [];
    // name [= …] (, name [= …])* ;
    for (;;) {
      const nm = toks[j];
      if (nm === undefined || nm.kind !== 'id' || NOT_DECL_START.has(nm.t) || MODIFIERS.has(nm.t)) return names;
      const after = toks[j + 1]?.t ?? '';
      if (!['=', ';', ',', '{', '(', '['].includes(after)) return names;
      // Is there a value? (Java needs one; C++ scalars too, or they are unread garbage.)
      const hasValue = after === '=' || after === '{' || after === '(';
      if (after === '(' && lang === 'cpp') {
        // `T name(args)` is a constructor call only inside a code block; that is where we are.
      }
      if (hasValue || (lang === 'cpp' && !scalarOnly && !pointer && after !== '[')) names.push(nm.t);
      // Skip to the next top-level comma or the end of the statement.
      let d = 0;
      let k2 = j + 1;
      for (; k2 < toks.length; k2++) {
        const t = toks[k2]?.t ?? '';
        if (t === '(' || t === '[' || t === '{') d++;
        else if (t === ')' || t === ']' || t === '}') d--;
        else if (t === '<' && d === 0) {
          /* comparisons and templates both occur; commas inside <> are rare in initializers */
        }
        if (d < 0) return names;
        if (d === 0 && (t === ';' || t === ',')) break;
      }
      if (toks[k2]?.t !== ',') return names;
      j = k2 + 1;
    }
  };

  /** Parameter names of the parenthesized list opening at token o. */
  const paramsOf = (o: number): string[] => {
    const c = match.get(o);
    if (c === undefined) return [];
    const names: string[] = [];
    let d = 0;
    let last: string | null = null;
    let sawEq = false;
    for (let k = o + 1; k <= c; k++) {
      const t = toks[k];
      if (t === undefined) break;
      if (k === c || (d === 0 && t.t === ',')) {
        if (last !== null && !sawEq) names.push(last);
        else if (last !== null && sawEq) names.push(last);
        last = null;
        sawEq = false;
        continue;
      }
      if (t.t === '(' || t.t === '[' || t.t === '{' || t.t === '<') d++;
      else if (t.t === ')' || t.t === ']' || t.t === '}' || t.t === '>') d--;
      else if (t.t === '>>') d -= 2;
      else if (t.t === '>>>') d -= 3;
      if (d !== 0 || sawEq) continue;
      if (t.t === '=') sawEq = true;
      else if (t.kind === 'id' && !MODIFIERS.has(t.t) && t.t !== 'final') last = t.t;
    }
    // A single-name lambda parameter list `(x)` or a type-only list `(int)`: keep names that look like names.
    return names.filter((x) => !CPP_SCALAR_WORDS.has(x) && x !== 'void' && x !== 'auto' && x !== 'var');
  };

  /** A lambda is known by the variable it is assigned to (`dfs = [&](…)`, `f = x -> …`), if it is. */
  const lambdaName = (start: number): string => (toks[start - 1]?.t === '=' && toks[start - 2]?.kind === 'id' ? (toks[start - 2]?.t ?? 'lambda') : 'lambda');

  /** The names declared by the statement the token at `from` is part of. */
  const beingDeclared = (from: number): string[] => {
    let q = from - 1;
    for (; q >= 0; q--) {
      const t = toks[q]?.t ?? '';
      if (t === ';' || t === '{' || t === '}') break;
      if (t === ')' || t === ']') q = match.get(q) ?? q;
    }
    return declaredAt(q + 1);
  };

  /** `Box(int n) : a(n), b{0} {`: the parameter list is the one before the colon, not the last initializer's. */
  const beforeInitializers = (open: number): number => {
    let o = open;
    for (;;) {
      const sep = toks[o - 2]?.t;
      const prev = toks[o - 3]?.t;
      if (lang !== 'cpp' || (sep !== ':' && sep !== ',') || (prev !== ')' && prev !== '}')) return o;
      const from = match.get(o - 3);
      if (from === undefined) return o;
      o = from;
    }
  };

  /** What kind of `{` is at token k, and what it brings into scope. */
  const classify = (k: number): Ctx => {
    const cur = top();
    // Right after one of these a brace can only open a list of values: `memo(v.size(), {-1, -1})`.
    if (['=', ',', '(', '[', 'return'].includes(toks[k - 1]?.t ?? '')) return { kind: 'init' };
    // C++ `) -> T {`, where T may hold `<…>` and commas: the parameter list is the one before the arrow.
    let arrow = k - 1;
    while (lang === 'cpp' && arrow > 0 && (toks[arrow]?.kind === 'id' || toks[arrow]?.kind === 'num' || ['::', '<', '>', '>>', '*', '&', '&&', ','].includes(toks[arrow]?.t ?? ''))) arrow--;
    let beforeArrow = arrow - 1;
    while (QUALIFIERS_AFTER_PARAMS.has(toks[beforeArrow]?.t ?? '')) beforeArrow--;
    const trailing = lang === 'cpp' && toks[arrow]?.t === '->' && toks[beforeArrow]?.t === ')';
    let p = trailing ? beforeArrow : k - 1;
    // Walk back over qualifiers after a parameter list: ) const noexcept override -> T {
    let sawArrow = trailing;
    while (!trailing && (p >= 0 && (QUALIFIERS_AFTER_PARAMS.has(toks[p]?.t ?? '') || toks[p]?.kind === 'id' || toks[p]?.t === '::' || toks[p]?.t === '>' || toks[p]?.t === '<' || toks[p]?.t === '*' || toks[p]?.t === ','))) {
      // Stop at a class header (`class X`), and at Java `throws A, B`.
      if (toks[p]?.t === 'throws') {
        p--;
        continue;
      }
      if (toks[p]?.kind === 'id' && toks[p - 1]?.t === '->') {
        sawArrow = true;
        p -= 2;
        break;
      }
      if (toks[p]?.kind === 'id' && !QUALIFIERS_AFTER_PARAMS.has(toks[p]?.t ?? '')) {
        // An identifier right before `{` that is not a qualifier: a class/enum/namespace header,
        // `else`, `do`, `try`, `finally`, `static {`, or an initializer (`int a{3}`).
        break;
      }
      p--;
    }
    const prev = toks[k - 1];
    const prevT = prev?.t ?? '';
    const block = (vars: string[], lambda = false, switchBody = false, isDo = false, fn: string | null = null): Ctx => ({ kind: 'block', vars, lambda, switchBody, isDo, fn });
    if (prevT === '->' && lang === 'java') {
      const open = toks[k - 2]?.t === ')' ? (match.get(k - 2) ?? k - 2) : k - 2;
      return block(pending?.vars ?? [], true, false, false, lambdaName(open));
    }
    if (toks[p]?.t === ')' || sawArrow || (lang === 'cpp' && toks[p]?.t === '}' && toks[(match.get(p) ?? 0) - 1]?.kind === 'id' && [':', ','].includes(toks[(match.get(p) ?? 0) - 2]?.t ?? ''))) {
      const close = p;
      // `Box(int n) : a{n} {` ends its parameter part with an initializer's brace, not a parenthesis.
      const braced = lang === 'cpp' && toks[close]?.t === '}' && toks[(match.get(close) ?? 0) - 1]?.kind === 'id' && [':', ','].includes(toks[(match.get(close) ?? 0) - 2]?.t ?? '') && [')', '}'].includes(toks[(match.get(close) ?? 0) - 3]?.t ?? '');
      const at = toks[close]?.t === ')' || braced ? close : -1;
      const last = at >= 0 ? (match.get(at) ?? -1) : -1;
      const open = last >= 0 ? beforeInitializers(last) : -1;
      const head = toks[open - 1];
      if (open >= 0 && head !== undefined) {
        if (CONTROL.has(head.t)) return block(pending?.vars ?? [], false, head.t === 'switch');
        if (head.t === ']' && lang === 'cpp') {
          const from = match.get(open - 1) ?? open;
          const byRef = open - 1 === from + 2 && toks[from + 1]?.t === '&';
          return { ...(block(paramsOf(open), true, false, false, lambdaName(from)) as Extract<Ctx, { kind: 'block' }>), byRef, unset: beingDeclared(from) }; // C++ lambda
        }
        if (lang === 'java' && head.kind === 'id' && toks[open - 2]?.t === 'new') return { kind: 'class' }; // anonymous class
        if (lang === 'java') {
          // `record Road(String to, long minutes) {`: a class whose header looks like a method's.
          let q = open - 1;
          while (q > 0 && (toks[q]?.t === '<' || toks[q]?.t === '>' || toks[q]?.t === ',' || (toks[q]?.kind === 'id' && toks[q]?.t !== 'record'))) q--;
          if (toks[q]?.t === 'record' && q < open - 1) return { kind: 'class' };
        }
        if (lang === 'java' && head.kind === 'id') {
          // `new Foo<Bar>() {` also an anonymous class.
          let q = open - 1;
          while (q >= 0 && (toks[q]?.kind === 'id' || toks[q]?.t === '.' || toks[q]?.t === '<' || toks[q]?.t === '>' || toks[q]?.t === ',')) q--;
          if (toks[q + 1]?.t === 'new' || toks[q]?.t === 'new') return { kind: 'class' };
        }
        if (head.kind === 'id' || head.t === '>' || head.t === ']' || head.t === 'operator') {
          if (cur === undefined || cur.kind === 'class') {
            let q = open - 1;
            while (q >= 0 && ![';', '{', '}', 'static'].includes(toks[q]?.t ?? '')) q--;
            return { ...(block(paramsOf(open), false, false, false, head.kind === 'id' ? head.t : 'solve') as Extract<Ctx, { kind: 'block' }>), isStatic: toks[q]?.t === 'static' }; // function or method body
          }
          if (cur.kind === 'block' && lang === 'java' && toks[open - 1]?.t === '->') return block(paramsOf(open), true);
          // Inside a code block, `x(…) {` is a Java lambda body `(a, b) -> {` handled above, or a local class method.
          return block(paramsOf(open), false);
        }
        if (head.t === '->') return block(paramsOf(open), true);
      }
      if (lang === 'java' && toks[at + 1]?.t === '->') return block(paramsOf(open), true);
    }
    if (prevT === 'else' || prevT === 'try' || prevT === 'finally') return block([]);
    if (prevT === 'do') return block([], false, false, true);
    if (prevT === 'static' && lang === 'java' && (cur === undefined || cur.kind === 'class')) return block([]);
    // Inside parentheses a brace after `:` is the list a for-each walks (`for (int d : {1, 6})`), not a block.
    if (cur !== undefined && cur.kind === 'block' && parenDepth === 0 && (prevT === '{' || prevT === '}' || prevT === ';' || prevT === ':')) return block([]);
    if (cur === undefined || cur.kind === 'class') {
      // class/struct/enum/namespace header, or an initializer after `=`.
      if (prevT === '=' || prevT === ',' || prevT === '(' || prevT === '[' || prevT === 'return') return { kind: 'init' };
      let q = k - 1;
      while (q >= 0 && toks[q]?.t !== ';' && toks[q]?.t !== '{' && toks[q]?.t !== '}') {
        if (toks[q]?.t === 'enum') return { kind: 'init' };
        q--;
      }
      return { kind: 'class' };
    }
    return { kind: 'init' };
  };

  const stepText = (line: number): string => {
    if (mode === 'count') return lang === 'cpp' ? 'ody::tick(); ' : 'Ody.tick(); ';
    const vs = visible();
    if (lang === 'cpp') return `ody::step(${String(line)}, {${vs.map((v) => `ody::v("${v}", ${v})`).join(', ')}}); `;
    return `Ody.step(${String(line)}${vs.map((v) => `, "${v}", ${v}`).join('')}); `;
  };


  /**
   * A function or lambda body gets a frame, so a trace carries the real call stack: C++ an RAII
   * guard (its destructor fires on every return path), Java `try { … } finally { Ody.exit(); }`.
   * Both go on the body's own lines, so line numbers do not move. A Java constructor whose first
   * statement is `super(…)` or `this(…)` is left alone: that call must stay first.
   */
  const frame = (open: number, name: string, params: ReadonlyArray<string>): void => {
    const close = match.get(open);
    if (close === undefined) return;
    const first = toks[open + 1];
    if (first === undefined) return;
    const endLine = toks[close]?.line ?? first.line;
    // The parameter names as a JSON array inside a string literal, the same in both languages.
    const list = JSON.stringify(JSON.stringify(params));
    if (lang === 'cpp') {
      inserts.push({ at: first.start, text: `ody::Frame _ody_f("${name}", ${String(first.line)}, ${String(endLine)}, ${list}); `, pri: 1 });
      return;
    }
    if ((first.t === 'super' || first.t === 'this') && toks[open + 2]?.t === '(') return;
    const enter = `Ody.enter("${name}", ${String(first.line)}, ${list}); try { `;
    const twin = splitFrames ? twinOf(open, name, params) : null;
    if (twin !== null) {
      inserts.push({ at: first.start, text: `${enter}${twin.call} } finally { Ody.exit(${String(endLine)}); } } ${twin.header} { `, pri: 1 });
      return;
    }
    inserts.push({ at: first.start, text: enter, pri: 1 });
    const last = toks[close];
    if (last !== undefined) inserts.push({ at: last.start, text: `} finally { Ody.exit(${String(endLine)}); } `, pri: 0 });
  };

  /** A Java method's second half (see `splitFrames`): the call to it and its header, or null for a constructor or a lambda. */
  const twinOf = (open: number, name: string, params: ReadonlyArray<string>): { readonly call: string; readonly header: string } | null => {
    if (stack[stack.length - 2]?.kind !== 'class') return null;
    let close = open - 1;
    while (close > 0 && toks[close]?.t !== ')') close--;
    const paren = match.get(close);
    const at = paren === undefined ? undefined : toks[paren - 1];
    if (paren === undefined || at?.t !== name) return null;
    let from = paren - 1;
    while (from > 0 && ![';', '{', '}'].includes(toks[from - 1]?.t ?? '')) from--;
    while (toks[from]?.t === '@') from += 2;
    const lead = toks.slice(from, paren - 1);
    if (lead.every((x) => ['public', 'private', 'protected'].includes(x.t))) return null; // a constructor
    const text = (a: number, b: number): string => src.slice(toks[a]?.start ?? 0, toks[b]?.start ?? 0).replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ' ').replace(/\s+/g, ' ').trim();
    const twin = `${name}_ody`;
    return {
      call: `${lead[lead.length - 1]?.t === 'void' ? '' : 'return '}${twin}(${params.join(', ')});`,
      header: `${text(from, paren - 1)} ${twin}${text(paren, open)}`,
    };
  };

  /**
   * A Java class of the learner's whose objects link to their own kind (`Node next`, or `left` and
   * `right`, beside a `val`, `value`, `data` or `key`) is given `OdyLinked`, so the trace can follow
   * it: TeaVM has no reflection. Both inserts go on the class's opening line.
   */
  const linkable = (open: number): void => {
    let kw = open - 1;
    while (kw >= 0 && !['class', 'interface', 'enum', 'record', 'new', ';', '{', '}'].includes(toks[kw]?.t ?? '')) kw--;
    if (toks[kw]?.t !== 'class') return;
    const cls = toks[kw + 1]?.t ?? '';
    const close = match.get(open);
    if (close === undefined) return;
    const fields = new Map<string, { readonly type: string; readonly array: boolean }>();
    let from = open + 1;
    let assigned = false;
    for (let i = open + 1; i < close; i++) {
      const t = toks[i]?.t ?? '';
      if (t === '(' || t === '[') i = match.get(i) ?? i;
      else if (t === '{') {
        i = match.get(i) ?? i;
        if (!assigned) from = i + 1; // a method or a nested class, not a field's initializer
      } else if (t === '=') assigned = true;
      else if (t === ';') {
        readFields(from, i, fields);
        from = i + 1;
        assigned = false;
      }
    }
    const value = ['val', 'value', 'data', 'key'].find((k) => fields.has(k));
    const self = (f: string): boolean => fields.get(f)?.type === cls && fields.get(f)?.array === false;
    const links = self('left') && self('right') ? ['left', 'right'] : self('next') ? ['next'] : null;
    // A trie node: an array of its own kind, or a map of them.
    const children = ['children', 'next', 'child', 'kids', 'links'].find((f) => {
      const field = fields.get(f);
      return field !== undefined && (field.array ? field.type === cls : ['Map', 'HashMap', 'TreeMap', 'LinkedHashMap'].includes(field.type));
    });
    let parts: ReadonlyArray<string>;
    if (value !== undefined && links !== null) parts = [value, ...links];
    else if (children !== undefined) {
      const end = [...fields].find(([name, f]) => !f.array && /^(?:is_?)?(?:end|word|leaf|terminal)(?:s|_?(?:of_?)?word)?$/i.test(name) && ['boolean', 'int', 'long', 'String'].includes(f.type));
      const ends = end === undefined ? 'false' : end[1].type === 'boolean' ? end[0] : end[1].type === 'String' ? `${end[0]} != null` : `${end[0]} > 0`;
      parts = ['Ody.KIDS', `Boolean.valueOf(${ends})`, children];
    } else return;
    const at = toks[open];
    const impl = toks.slice(kw, open).find((x) => x.t === 'implements');
    if (impl !== undefined) inserts.push({ at: impl.start + impl.t.length, text: ' OdyLinked,', pri: 0 });
    else if (at !== undefined) inserts.push({ at: at.start, text: 'implements OdyLinked ', pri: 0 });
    if (at !== undefined) inserts.push({ at: at.start + 1, text: ` public Object[] odyNode() { return new Object[] { ${parts.join(', ')} }; }`, pri: 0 });
  };

  /** The instance fields declared by the tokens of one class-body statement. */
  const readFields = (from: number, end: number, out: Map<string, { readonly type: string; readonly array: boolean }>): void => {
    let j = from;
    for (;;) {
      const t = toks[j]?.t ?? '';
      if (t === '@') j += 2;
      else if (['private', 'public', 'protected', 'final', 'volatile', 'transient'].includes(t)) j++;
      else break;
    }
    const type = toks[j];
    if (type === undefined || type.kind !== 'id' || type.t === 'static' || type.t === 'abstract') return;
    j++;
    let depth = 0;
    if (toks[j]?.t === '<') {
      for (; j < end; j++) {
        const t = toks[j]?.t ?? '';
        depth += t === '<' ? 1 : t === '>' ? -1 : t === '>>' ? -2 : t === '>>>' ? -3 : 0;
        if (depth <= 0) break;
      }
      j++;
    }
    let array = false;
    while (toks[j]?.t === '[') {
      array = true;
      j += 2;
    }
    while (j < end) {
      const name = toks[j];
      const after = toks[j + 1]?.t ?? '';
      if (name?.kind !== 'id' || !['=', ',', ';', '['].includes(after)) return;
      out.set(name.t, { type: type.t, array: array || after === '[' });
      for (j++; j < end && toks[j]?.t !== ','; j++) if (toks[j]?.t === '(' || toks[j]?.t === '[' || toks[j]?.t === '{') j = match.get(j) ?? j;
      j++;
    }
  };

  /** The instance fields of the class whose body opens at token `open`. */
  const fieldsOf = (open: number): string[] => {
    const out = new Map<string, { readonly type: string; readonly array: boolean }>();
    const close = match.get(open) ?? open;
    for (let k = open + 1, from = k; k < close; k++) {
      const t = toks[k]?.t ?? '';
      // A method or nested class body ends the statement it belongs to; an initializer does not.
      if (t === '{' && toks[k - 1]?.t !== '=' && toks[k - 1]?.t !== ']') {
        k = match.get(k) ?? k;
        from = k + 1;
      } else if (t === '(' || t === '[' || t === '{') k = match.get(k) ?? k;
      else if (t === ';') {
        readFields(from, k + 1, out);
        from = k + 1;
      }
    }
    return [...out.keys()];
  };

  const markStatement = (k: number): void => {
    const tk = toks[k];
    if (tk === undefined) return;
    const c = top();
    if (c === undefined || c.kind !== 'block') return;
    if (tk.t === '}' || tk.t === ';' || tk.t === 'else' || tk.t === 'catch' || tk.t === 'finally' || tk.t === 'case' || tk.t === 'default') return;
    if (tk.t === 'while' && skipNextWhile) {
      skipNextWhile = false;
      return;
    }
    if (lang === 'java' && (tk.t === 'super' || tk.t === 'this') && toks[k + 1]?.t === '(') {
      skipped.add(tk.line);
      return;
    }
    inserts.push({ at: tk.start, text: stepText(tk.line), pri: 0 });
    instrumented.add(tk.line);
    c.vars.push(...declaredAt(k));
  };

  /** Lines of a single-statement body after `)` of if/for/while or after else/do, without braces. */
  const noteUnbraced = (k: number): void => {
    const next = toks[k + 1];
    if (next !== undefined && next.t !== '{' && next.t !== ';') skipped.add(next.line);
  };

  for (let k = 0; k < toks.length; k++) {
    const tk = toks[k];
    if (tk === undefined) break;
    const c = top();
    if (tk.t === '(' || tk.t === '[') {
      // A `for (` header declares loop variables for its body block.
      if (tk.t === '(' && toks[k - 1]?.t === 'for' && c?.kind === 'block') {
        const close = match.get(k) ?? k;
        const inner = toks.slice(k + 1, close);
        // With a `;` before it the colon belongs to a `? :`, not to a for-each.
        const found = inner.findIndex((x) => x.t === ':' || x.t === ';');
        const colon = inner[found]?.t === ':' ? found : -1;
        const names: string[] = [];
        if (colon > 0 && inner[colon - 1]?.kind === 'id' && inner[colon - 1]?.t !== 'auto') names.push(inner[colon - 1]?.t ?? '');
        else {
          const semi = inner.findIndex((x) => x.t === ';');
          const eq = inner.findIndex((x) => x.t === '=');
          if (eq > 1 && (semi < 0 || eq < semi) && inner[eq - 1]?.kind === 'id' && (inner[eq - 2]?.kind === 'id' || inner[eq - 2]?.t === '>')) names.push(inner[eq - 1]?.t ?? '');
        }
        pending = { vars: names.filter((x) => x !== ''), lambda: false, switchBody: false, isDo: false };
        const after = toks[close + 1];
        if (after !== undefined && after.t !== '{') noteUnbraced(close);
      } else if (tk.t === '(' && c?.kind === 'block' && (toks[k - 1]?.t === 'if' || toks[k - 1]?.t === 'while')) {
        const close = match.get(k) ?? k;
        const after = toks[close + 1];
        // `do { } while (c);` has no body.
        if (after !== undefined && after.t !== '{' && after.t !== ';') noteUnbraced(close);
      }
      parenDepth++;
      continue;
    }
    if (tk.t === ')' || tk.t === ']') {
      parenDepth = Math.max(0, parenDepth - 1);
      continue;
    }
    if (parenDepth > 0 && c?.kind !== 'block') continue;
    if (tk.t === '{') {
      if (parenDepth > 0) {
        // A brace inside parentheses: a lambda body passed as an argument, or an initializer.
        const ctx = classify(k);
        stack.push(ctx);
        if (ctx.kind === 'block' && ctx.fn !== null && mode === 'trace') frame(k, ctx.fn, ctx.vars);
        const savedDepth = parenDepth;
        parenDepth = 0;
        (ctx as unknown as { savedDepth: number }).savedDepth = savedDepth;
        pending = null;
        if (ctx.kind === 'block') markStatement(k + 1);
        continue;
      }
      const ctx = classify(k);
      stack.push(ctx);
      if (ctx.kind === 'class' && lang === 'java' && mode === 'trace' && toks[k - 1]?.t === 'Solution' && toks[k - 2]?.t === 'class') ctx.fields = fieldsOf(k);
      if (ctx.kind === 'block' && ctx.fn !== null && mode === 'trace') frame(k, ctx.fn, ctx.vars);
      if (ctx.kind === 'class' && lang === 'java' && mode === 'trace') linkable(k);
      pending = null;
      if (ctx.kind === 'block') markStatement(k + 1);
      continue;
    }
    if (tk.t === '}') {
      const closed = stack.pop();
      const saved = (closed as unknown as { savedDepth?: number } | undefined)?.savedDepth;
      if (saved !== undefined) parenDepth = saved;
      if (closed?.kind === 'block' && top()?.kind === 'block' && parenDepth === 0) {
        if (closed.isDo) skipNextWhile = true;
        markStatement(k + 1);
      }
      continue;
    }
    if (c?.kind !== 'block' || parenDepth > 0) continue;
    if (tk.t === ';') {
      markStatement(k + 1);
      continue;
    }
    if (tk.t === 'else') {
      if (toks[k + 1]?.t !== '{' && toks[k + 1]?.t !== 'if') noteUnbraced(k);
      continue;
    }
    if (tk.t === 'do' && toks[k + 1]?.t !== '{') {
      noteUnbraced(k);
      skipNextWhile = true;
      continue;
    }
    if (tk.t === 'case' || tk.t === 'default') {
      // To the label's colon (not `::`, not inside ?: — a case label has none).
      let q = k + 1;
      let d = 0;
      for (; q < toks.length; q++) {
        const t = toks[q]?.t ?? '';
        if (t === '(' || t === '[') d++;
        else if (t === ')' || t === ']') d--;
        else if (d === 0 && (t === ':' || t === '->')) break;
      }
      if (toks[q]?.t === '->') {
        skipped.add(toks[q + 1]?.line ?? tk.line);
        k = q;
        continue;
      }
      afterLabel = true;
      k = q;
      markStatement(q + 1);
      afterLabel = false;
      continue;
    }
  }
  void afterLabel;
  for (const l of instrumented) skipped.delete(l);
  // Apply the inserts from the end.
  let code = src;
  for (const ins of [...inserts].sort((a, b) => b.at - a.at || a.pri - b.pri)) code = code.slice(0, ins.at) + ins.text + code.slice(ins.at);
  return { code, instrumented: [...instrumented].sort((a, b) => a - b), skipped: [...skipped].sort((a, b) => a - b) };
}
