import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, Complexity, Example, InputField, LineNote, Parsed, SourceCredit, Teaching, Viz } from '../../types.js';

/**
 * The engine behind the "rest of the list" problems (builder C).
 *
 * Every other problem in the bank keeps two copies of its algorithm: the listing the learner reads
 * and a hand-instrumented TypeScript `run` that is supposed to do the same thing. Here there is
 * one copy. The listing itself is instrumented line by line and executed, so each trace step is
 * emitted by the very line of the very code on the screen, at the moment it ran (ADR-0015: an
 * execution happened and was instrumented). The trace can never drift from the listing, because
 * it *is* the listing running.
 *
 * Instrumentation rules (the listing author keeps to them; `instrument` refuses anything else):
 * - one statement per line; no comments; no statement spread over several lines;
 * - a line that is only closing brackets, or `} else {`, is syntax and gets no step;
 * - `function f(...) {` and a class method `name(...) {` record a step on entry (with the arguments);
 * - `class Name {` records a step where it is declared; a class body holds methods only (set
 *   fields in the constructor, never as field lines);
 * - `for (...) {` / `while (...) {` record a step at the top of every pass;
 * - `if (cond) {`, `if (cond) stmt;` record a step *before*, with the condition's value
 *   (conditions must have no side effects — they are evaluated once more for the record);
 * - `} else if (cond) {` records a step when that branch is taken;
 * - `return expr;` records the value returned; `break;` / `continue;` / `throw` record before;
 * - every other statement records a step *after* it ran, so the step shows its effect.
 */

export type Vars = Readonly<Record<string, unknown>>;
/** Explains one step. `cond` is the condition's value on condition lines, the returned value on return lines. */
export type Say<I> = (v: Vars, input: I, cond: unknown) => string;
/** Draws one step. */
export type Pic<I> = (v: Vars, input: I, line: number) => Viz;

export const SYNTAX = /^(\}\s*else\s*\{|[})\];,]*)$/;

type Kind = 'syntax' | 'enter' | 'class' | 'loop' | 'elseif' | 'check' | 'return' | 'jump' | 'step';

interface LineInfo {
  readonly kind: Kind;
  readonly cond: string | null;
}

/** The text inside the parentheses that open at `from` (balanced; quotes respected). */
function parenText(s: string, from: number): string {
  let depth = 0;
  let quote: string | null = null;
  for (let k = from; k < s.length; k++) {
    const c = s[k];
    if (quote !== null) {
      if (c === '\\') k++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') quote = c;
    else if (c === '(') depth++;
    else if (c === ')') {
      depth--;
      if (depth === 0) return s.slice(from + 1, k);
    }
  }
  throw new Error(`Unbalanced parentheses in "${s}"`);
}

export function classify(text: string): LineInfo {
  const t = text.trim();
  if (SYNTAX.test(t)) return { kind: 'syntax', cond: null };
  if (/^(async\s+)?function\b.*\{$/.test(t)) return { kind: 'enter', cond: null };
  if (/^class\s+[A-Za-z_$][\w$]*(\s+extends\s+[A-Za-z_$][\w$]*)?\s*\{$/.test(t)) return { kind: 'class', cond: null };
  if (/^(static\s+)?[A-Za-z_$][\w$]*\s*\(.*\)\s*\{$/.test(t) && !/^(if|for|while|switch|catch|function)\b/.test(t)) return { kind: 'enter', cond: null };
  if (/^(for|while)\s*\(.*\{$/.test(t)) return { kind: 'loop', cond: t.startsWith('while') ? parenText(t, t.indexOf('(')) : null };
  if (/^\}\s*else\s+if\s*\(.*\{$/.test(t)) return { kind: 'elseif', cond: parenText(t, t.indexOf('(')) };
  if (/^if\s*\(/.test(t)) return { kind: 'check', cond: parenText(t, t.indexOf('(')) };
  if (/^return\b/.test(t)) return { kind: 'return', cond: null };
  if (/^(break|continue|throw)\b/.test(t)) return { kind: 'jump', cond: null };
  if (t.endsWith('{') || t.startsWith('//') || t.startsWith('/*') || t.length === 0) {
    throw new Error(`Line "${t}" cannot be instrumented: keep one complete statement per line, no comments.`);
  }
  if (!t.endsWith(';')) throw new Error(`Line "${t}" must end with a semicolon.`);
  return { kind: 'step', cond: null };
}

/** The listing's syntax-only lines (1-based). */
export function syntaxLinesOf(listing: string): number[] {
  return listing.split('\n').flatMap((l, k) => (SYNTAX.test(l.trim()) ? [k + 1] : []));
}

const IDENT = /[A-Za-z_$][\w$]*/g;

/** The text with string and template literals blanked out (same length), so braces and names inside them are not counted. */
function blankStrings(s: string): string {
  let out = '';
  let quote: string | null = null;
  for (let k = 0; k < s.length; k++) {
    const c = s[k] ?? '';
    if (quote !== null) {
      if (c === '\\') {
        out += '  ';
        k++;
        continue;
      }
      if (c === quote) quote = null;
      out += c === quote || quote === null ? c : ' ';
      continue;
    }
    if (c === "'" || c === '"' || c === '`') quote = c;
    out += c;
  }
  return out;
}

/** Splits at commas that are not inside brackets. */
function topSplit(s: string, at: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let from = 0;
  for (let k = 0; k < s.length; k++) {
    const c = s[k];
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') depth--;
    else if (c === at && depth === 0) {
      parts.push(s.slice(from, k));
      from = k + 1;
    }
  }
  parts.push(s.slice(from));
  return parts;
}

/** The names a let/const declaration on this line binds (patterns included; `key: alias` binds alias). */
function declaredOn(code: string): string[] {
  const names: string[] = [];
  for (const m of code.matchAll(/\b(let|const)\s+/g)) {
    let rest = code.slice((m.index ?? 0) + m[0].length);
    // A declaration ends at the first top-level ';' or ')' (a for header), or at ' of ' / ' in '.
    let depth = 0;
    let end = rest.length;
    for (let k = 0; k < rest.length; k++) {
      const c = rest[k];
      if (c === '(' || c === '[' || c === '{') depth++;
      else if (c === ')' || c === ']' || c === '}') {
        if (depth === 0) {
          end = k;
          break;
        }
        depth--;
      } else if (c === ';' && depth === 0) {
        end = k;
        break;
      }
    }
    rest = rest.slice(0, end).split(/\s(?:of|in)\s/)[0] ?? '';
    for (const d of topSplit(rest, ',')) {
      const pattern = (topSplit(d, '=')[0] ?? '').replace(/[A-Za-z_$][\w$]*\s*:/g, ' ');
      names.push(...(pattern.match(IDENT) ?? []));
    }
  }
  return names;
}

/**
 * For each line, the watched names that are certainly unreadable there: every let/const
 * declaration of the name is in the same function as the line and further down. Names that are
 * also parameters, var/function/class names or catch bindings anywhere are never skipped. Returns
 * null (skip nothing) if the listing's blocks cannot be followed line by line.
 */
function deadNames(listing: string, watch: ReadonlyArray<string>): Map<number, Set<string>> | null {
  const roots = new Set(watch.filter((w) => !w.includes('.') && w !== 'this'));
  if (roots.size === 0) return null;
  const raw = listing.split('\n');
  const lines = raw.map(blankStrings);
  const unsafe = new Set<string>();
  const decl = new Map<string, Array<{ line: number; fn: number }>>();
  const fnOf: number[] = [];
  const stack: number[] = [0];
  let nextFn = 1;
  for (let k = 0; k < lines.length; k++) {
    const code = lines[k] ?? '';
    const t = code.trim();
    const kind = classify(raw[k] ?? '').kind;
    let lead = 0;
    while (t[lead] === '}') lead++;
    const opens = t.endsWith('{') ? 1 : 0;
    const middle = t.slice(lead, t.length - opens);
    const inner = (middle.match(/\{/g) ?? []).length - (middle.match(/\}/g) ?? []).length;
    if (inner !== 0 && kind !== 'syntax') return null;
    for (let p = 0; p < lead; p++) {
      stack.pop();
      if (stack.length === 0) return null;
    }
    if (kind === 'syntax' && inner !== 0) {
      for (let p = 0; p < -inner; p++) stack.pop();
      if (stack.length === 0 || inner > 0) return null;
    }
    if (opens === 1) stack.push(kind === 'enter' ? nextFn++ : (stack[stack.length - 1] ?? 0));
    const fn = stack[stack.length - 1] ?? 0;
    // The snapshot of a line that opens a block runs inside that block; any other line's runs where the line is.
    fnOf[k + 1] = kind === 'check' || kind === 'class' ? (opens === 1 ? (stack[stack.length - 2] ?? 0) : fn) : fn;
    if (kind === 'enter') for (const p of parenText(t.slice(lead), t.slice(lead).indexOf('(')).match(IDENT) ?? []) unsafe.add(p);
    for (const m of code.matchAll(/\(([^()]*)\)\s*=>|([A-Za-z_$][\w$]*)\s*=>/g)) for (const p of (m[1] ?? m[2] ?? '').match(IDENT) ?? []) unsafe.add(p);
    for (const m of code.matchAll(/\b(?:var|function|class)\s+([A-Za-z_$][\w$]*)|\bcatch\s*\(([^)]*)\)/g)) for (const p of (m[1] ?? m[2] ?? '').match(IDENT) ?? []) unsafe.add(p);
    for (const name of declaredOn(code)) {
      if (!roots.has(name)) continue;
      const list = decl.get(name) ?? [];
      list.push({ line: k + 1, fn });
      decl.set(name, list);
    }
  }
  if (stack.length !== 1) return null;
  const out = new Map<number, Set<string>>();
  for (let line = 1; line <= lines.length; line++) {
    const skip = new Set<string>();
    for (const name of roots) {
      const ds = decl.get(name);
      if (ds === undefined || unsafe.has(name)) continue;
      if (ds.every((d) => d.fn === fnOf[line] && d.line > line)) skip.add(name);
    }
    if (skip.size > 0) out.set(line, skip);
  }
  return out;
}

/** Rewrites the listing with a recording call on every meaningful line. */
export function instrument(listing: string, watch: ReadonlyArray<string>): string {
  for (const w of watch) if (!/^(this|[A-Za-z_$][\w$]*)(\.[A-Za-z_$][\w$]*)*$/.test(w)) throw new Error(`"${w}" is not a variable name`);
  // `a.b` is read as `a?.b`: same value (undefined) when a is null, without a thrown error per step.
  // typeof on an undeclared root gives 'undefined' instead of throwing, so a name out of scope no
  // longer costs a thrown error per step (a name in its TDZ still throws and __g still catches it).
  const read = (w: string): string => `${JSON.stringify(w)}: __g(() => typeof ${w.split(/[.[]/)[0] ?? w} === 'undefined' ? undefined : ${w.split('.').join('?.')})`;
  // A name whose every let/const declaration is in the same function as this line and further down
  // can only be out of scope or in its dead zone here, so it reads as undefined either way. Leaving
  // it out of this line's snapshot records exactly the same values without a thrown error per step.
  const dead = deadNames(listing, watch);
  const snaps = new Map<string, string>();
  const snapAt = (line: number): string => {
    const skip = dead?.get(line);
    const key = skip === undefined ? '' : [...skip].join('|');
    let s = snaps.get(key);
    if (s === undefined) {
      s = `{${watch.map((w) => (skip?.has(w) === true ? `${JSON.stringify(w)}: undefined` : read(w))).join(', ')}}`;
      snaps.set(key, s);
    }
    return s;
  };
  return listing
    .split('\n')
    .map((text, k) => {
      const line = k + 1;
      const snap = snapAt(line);
      const info = classify(text);
      const indent = /^\s*/.exec(text)?.[0] ?? '';
      const t = text.trim();
      switch (info.kind) {
        case 'syntax':
          return text;
        case 'enter':
        case 'loop':
        case 'elseif':
          return `${text} __s(${String(line)}, ${snap}, ${info.cond === null ? 'undefined' : `() => (${info.cond})`});`;
        case 'class':
          return `${indent}__s(${String(line)}, ${snap}, undefined); ${t}`;
        case 'check':
          return `${indent}__s(${String(line)}, ${snap}, () => (${info.cond ?? 'undefined'})); ${t}`;
        case 'return': {
          const expr = t.replace(/^return\b\s*/, '').replace(/;\s*$/, '');
          return expr === ''
            ? `${indent}__s(${String(line)}, ${snap}, undefined); return;`
            : `${indent}return __r(${String(line)}, () => (${snap}), (${expr}));`;
        }
        case 'jump':
          return `${indent}__s(${String(line)}, ${snap}, undefined); ${t}`;
        case 'step':
          return `${text} __s(${String(line)}, ${snap}, undefined);`;
      }
    })
    .join('\n');
}

const NO_FAST = Symbol('no fast copy');
const isPrim = (v: unknown): boolean => v === null || v === undefined || typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean' || typeof v === 'bigint';

/**
 * The same copy structuredClone makes, for the shapes listings watch on almost every step
 * (primitives, plain arrays, plain objects, Maps and Sets, nested a few levels), without
 * structuredClone's per-call cost. Anything else (class instances, cycles, deep nesting)
 * returns NO_FAST and goes through structuredClone as before.
 */
function fastCopy(v: unknown, depth: number): unknown {
  if (isPrim(v)) return v;
  if (depth > 4 || typeof v !== 'object') return NO_FAST;
  const proto = Object.getPrototypeOf(v) as unknown;
  if (Array.isArray(v) && proto === Array.prototype) {
    const out: unknown[] = new Array<unknown>(v.length);
    for (let k = 0; k < v.length; k++) {
      if (!(k in v)) continue;
      const c = fastCopy(v[k], depth + 1);
      if (c === NO_FAST) return NO_FAST;
      out[k] = c;
    }
    return out;
  }
  if (v instanceof Map && proto === Map.prototype) {
    const out = new Map<unknown, unknown>();
    for (const [a, b] of v as Map<unknown, unknown>) {
      const ca = fastCopy(a, depth + 1);
      const cb = fastCopy(b, depth + 1);
      if (ca === NO_FAST || cb === NO_FAST) return NO_FAST;
      out.set(ca, cb);
    }
    return out;
  }
  if (v instanceof Set && proto === Set.prototype) {
    const out = new Set<unknown>();
    for (const a of v as Set<unknown>) {
      const ca = fastCopy(a, depth + 1);
      if (ca === NO_FAST) return NO_FAST;
      out.add(ca);
    }
    return out;
  }
  if (proto === Object.prototype || proto === null) {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(v as object)) {
      const d = Object.getOwnPropertyDescriptor(v as object, k);
      if (d === undefined || !('value' in d)) return NO_FAST;
      const c = fastCopy(d.value, depth + 1);
      if (c === NO_FAST) return NO_FAST;
      out[k] = c;
    }
    return out;
  }
  return NO_FAST;
}

function copy(v: unknown): unknown {
  const fast = fastCopy(v, 0);
  if (fast !== NO_FAST) return fast;
  try {
    return structuredClone(v);
  } catch {
    return String(v);
  }
}

/** JSON text that survives cycles (a linked list with a loop) by printing a repeat as "…". */
function safeJson(v: unknown): string {
  const seen = new WeakSet<object>();
  return JSON.stringify(v, (_k, x: unknown) => {
    if (x instanceof Map) return Object.fromEntries([...x].map(([a, b]) => [String(a), b as unknown]));
    if (x instanceof Set) return [...x];
    if (x !== null && typeof x === 'object') {
      if (seen.has(x)) return '…';
      seen.add(x);
    }
    return x;
  });
}

/** Printed form of a watched value for the variables panel. */
export function printVar(v: unknown): unknown {
  if (v instanceof Map) return `Map{${[...v].map(([k, x]) => `${String(printVar(k))}→${String(printVar(x))}`).join(', ')}}`;
  if (v instanceof Set) return `Set{${[...v].map((x) => String(printVar(x))).join(', ')}}`;
  if (Array.isArray(v)) return v.map((x) => (x instanceof Map || x instanceof Set || (x !== null && typeof x === 'object' && !Array.isArray(x)) ? printVar(x) : x));
  if (v !== null && typeof v === 'object') return safeJson(v);
  return v;
}

function brief(v: unknown): string {
  return briefOf(printVar(v));
}

/** brief() from an already printed value, so a step prints each variable once. */
function briefOf(p: unknown): string {
  if (typeof p === 'string') return /^(Map|Set)\{/.test(p) || p.startsWith('{') ? p : JSON.stringify(p);
  if (Array.isArray(p)) return `[${p.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(', ')}]`;
  return String(p);
}

/** "i = 2, best = 7": the watched variables that exist at this step. */
export function varsText(v: Vars): string {
  const parts = Object.entries(v)
    .filter(([, x]) => x !== undefined && typeof x !== 'function')
    .map(([k, x]) => `${k} = ${brief(x)}`);
  return parts.join(', ');
}

export interface Impl<I> {
  readonly listing: string;
  readonly notes: ReadonlyArray<LineNote>;
  /** Variables shown in the panel and passed to `pic` / `say`, in display order. */
  readonly watch: ReadonlyArray<string>;
  readonly say?: Readonly<Record<number, Say<I>>>;
  readonly complexity: Complexity;
  /** Draws a step; falls back to the problem's `pic`. */
  readonly pic?: Pic<I>;
}

/** Values of the names a condition mentions, from the watched variables and the input. */
function condValues(condText: string, v: Vars, input: unknown): string {
  const names = [...new Set(condText.match(/[A-Za-z_$][\w$]*/g) ?? [])];
  const inp = (input !== null && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const parts: string[] = [];
  const lookup = (n: string): unknown => (v[n] !== undefined ? v[n] : inp[n]);
  for (const m of new Set(condText.match(/[A-Za-z_$][\w$]*\[[A-Za-z_$][\w$]*\]/g) ?? [])) {
    const [arr, idx] = m.slice(0, -1).split('[') as [string, string];
    const a = lookup(arr);
    const i = lookup(idx);
    if (Array.isArray(a) && typeof i === 'number' && a[i] !== undefined) parts.push(`${m} = ${brief(a[i])}`);
  }
  for (const n of names) {
    if (v[n] !== undefined && typeof v[n] !== 'function') parts.push(`${n} = ${brief(v[n])}`);
    else if (n in inp && !Array.isArray(inp[n])) parts.push(`${n} = ${brief(inp[n])}`);
  }
  return parts.join(', ');
}

/**
 * The default explanation: the line's own note, then what this run actually did there — the
 * condition with its values and result, the value returned, or the variables the line changed.
 */
function defaultSay(note: LineNote | undefined, kind: Kind, condText: string | null, cond: unknown, v: Vars, changed: string, input: unknown): string {
  const what = note?.what ?? 'Runs this line.';
  if (kind === 'check' || kind === 'elseif' || (kind === 'loop' && condText !== null)) {
    const val = typeof cond === 'boolean' ? (cond ? 'true' : 'false') : brief(cond);
    const cv = condValues(condText ?? '', v, input);
    return `${what} Here ${condText ?? ''} is ${val}${cv === '' ? '' : ` (${cv})`}.`;
  }
  if (kind === 'return') return `${what} Returns ${brief(cond)}.`;
  if (changed !== '') return `${what} Now ${changed}.`;
  const vt = varsText(v);
  return vt === '' ? what : `${what} (${vt})`;
}

const OPS: Readonly<Record<Kind, string>> = { syntax: 'syntax', enter: 'call', class: 'class', loop: 'loop', elseif: 'branch', check: 'check', return: 'return', jump: 'jump', step: 'step' };

/** Turns an implementation into a traced runner: the listing, instrumented and executed. */
export function tracedRunner<I, O>(impl: Impl<I>, pic: Pic<I>): (input: I, t: Tracer) => O {
  const lines = impl.listing.split('\n');
  const infos = lines.map((l) => classify(l));
  const byLine = new Map(impl.notes.map((n) => [n.line, n]));
  const code = instrument(impl.listing, impl.watch);
  const make = new Function('__s', '__r', '__g', `${code}\nreturn solve;`) as (
    s: (line: number, v: Vars, cond: unknown) => void,
    r: (line: number, v: () => Vars, value: unknown) => unknown,
    g: (f: () => unknown) => unknown,
  ) => (input: unknown) => unknown;
  const draw = impl.pic ?? pic;
  return (input: I, t: Tracer): O => {
    let last = new Map<string, string>();
    const record = (line: number, v: Vars, cond: unknown): void => {
      const info = infos[line - 1] ?? { kind: 'step' as Kind, cond: null };
      let c = cond;
      if (typeof cond === 'function') {
        try {
          c = (cond as () => unknown)();
        } catch {
          c = undefined;
        }
      }
      const say = impl.say?.[line];
      const entries = Object.entries(v);
      const pv = entries.map(([, x]) => (x === undefined ? undefined : printVar(x)));
      const printed = new Map(entries.map(([k, x], n) => [k, x === undefined ? '' : briefOf(pv[n])]));
      const changed = [...printed].filter(([k, x]) => x !== '' && last.get(k) !== x).map(([k, x]) => `${k} = ${x}`).join(', ');
      last = printed;
      const explain = say !== undefined ? say(v, input, c) : defaultSay(byLine.get(line), info.kind, info.cond, c, v, changed, input);
      const vars = entries.flatMap(([k, x], n) => (x === undefined ? [] : [[k, pv[n]] as const]));
      t.emit(OPS[info.kind], line, explain, draw(v, input, line), vars);
    };
    const ret = (line: number, v: () => Vars, value: unknown): unknown => {
      record(line, v(), copy(value));
      return value;
    };
    const grab = (f: () => unknown): unknown => {
      try {
        return copy(f());
      } catch {
        return undefined;
      }
    };
    const solve = make(record, ret, grab);
    return solve(structuredClone(input)) as O;
  };
}

export interface ApproachSpec<I> extends Impl<I> {
  readonly name: string;
  readonly idea: string;
}

export interface ProblemSpec<I, O> {
  readonly id: string;
  readonly title: string;
  readonly source: SourceCredit;
  readonly family: AlgorithmDef['family'];
  readonly catalogueIds: ReadonlyArray<string>;
  readonly fields: ReadonlyArray<InputField>;
  readonly limits: string;
  readonly parse: (raw: Readonly<Record<string, string>>) => Parsed<I>;
  readonly oracle: (input: I) => O;
  readonly format: (output: O) => string;
  readonly pic: Pic<I>;
  readonly brute: ApproachSpec<I>;
  readonly better?: ApproachSpec<I>;
  readonly optimal: ApproachSpec<I>;
  readonly teaching: Teaching;
  readonly examples: ReadonlyArray<Example>;
  readonly generate: (rand: () => number) => Readonly<Record<string, string>>;
}

function toApproach<I, O>(key: 'brute' | 'better', a: ApproachSpec<I>, pic: Pic<I>): Approach<I, O> {
  return {
    key,
    name: a.name,
    idea: a.idea,
    listing: a.listing,
    syntaxLines: syntaxLinesOf(a.listing),
    notes: a.notes,
    complexity: a.complexity,
    run: tracedRunner<I, O>(a, pic),
  };
}

/** Builds a full problem: the optimal listing is the main one, brute (and better) come first in teaching order. */
export function problem<I, O>(p: ProblemSpec<I, O>): AlgorithmDef<I, O> {
  const approaches: Approach<I, O>[] = [toApproach<I, O>('brute', p.brute, p.pic)];
  if (p.better !== undefined) approaches.push(toApproach<I, O>('better', p.better, p.pic));
  return {
    id: p.id,
    title: p.title,
    source: p.source,
    family: p.family,
    catalogueIds: p.catalogueIds,
    fields: p.fields,
    limits: p.limits,
    parse: p.parse,
    run: tracedRunner<I, O>(p.optimal, p.pic),
    oracle: p.oracle,
    format: p.format,
    listing: p.optimal.listing,
    syntaxLines: syntaxLinesOf(p.optimal.listing),
    notes: p.optimal.notes,
    complexity: p.optimal.complexity,
    teaching: p.teaching,
    examples: p.examples,
    generate: p.generate,
    approaches,
    optimalName: p.optimal.name,
  };
}
