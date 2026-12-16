import { classify, tracedRunner, type Vars } from '../algorithms/rest/engine.js';
import { MAX_STEPS as MAX_TRACE_STEPS, StepBudgetExceeded, Tracer } from '../tracer.js';
import type { AlgorithmDef, FieldError, Trace, TraceStep, Viz } from '../types.js';
import { problemShape } from './learner-data.js';
import { liveFrame, structurePictures, type RecordedHeap } from './learner-picture.js';
import { LexError, matching, tokenize } from './lexer.js';

type Def = AlgorithmDef<unknown, unknown>;

/**
 * Traces the learner's own code in the same step player the reference listings use, through the
 * line-by-line instrumenter of `algorithms/rest/engine.ts` (each step is emitted by the line that
 * ran, with the variables at that moment).
 *
 * That instrumenter needs one statement per line. The learner's code is first tidied without
 * changing what it does — comments and blank lines are removed — and the tidied code is what the
 * player shows. A line it still cannot trace (two statements on one line, a statement split over
 * lines) is refused with its line number and the rule, instead of being traced wrongly; judging
 * and growth measurement do not need this and work on any code.
 */

const KEYWORDS = new Set([
  'break', 'case', 'catch', 'class', 'const', 'continue', 'debugger', 'default', 'delete', 'do', 'else', 'export', 'extends', 'false', 'finally', 'for', 'function',
  'if', 'import', 'in', 'instanceof', 'let', 'new', 'null', 'of', 'return', 'super', 'switch', 'this', 'throw', 'true', 'try', 'typeof', 'undefined', 'var',
  'void', 'while', 'with', 'yield', 'async', 'await', 'static', 'get', 'set',
]);

/** Removes comments and blank lines; keeps everything else exactly. */
export function tidyForTrace(src: string): string {
  const tokens = tokenize(src);
  let out = '';
  let last = 0;
  for (const t of tokens) {
    if (t.kind !== 'comment') continue;
    out += src.slice(last, t.start);
    last = t.end;
  }
  out += src.slice(last);
  return out
    .split('\n')
    .map((l) => l.replace(/\s+$/, ''))
    .filter((l) => l.trim() !== '')
    .join('\n');
}

/** Variable names worth showing: parameters first, then declared names, in order of appearance. */
export function watchNames(src: string, max = 12): string[] {
  const t = tokenize(src).filter((x) => x.kind !== 'comment');
  const names: string[] = [];
  const add = (n: string): void => {
    if (!KEYWORDS.has(n) && !names.includes(n) && n !== 'solve') names.push(n);
  };
  const collect = (from: number, to: number): void => {
    // Names in a parameter list or a destructuring pattern; skips `key:` renames and defaults' values.
    let depthDefault = 0;
    for (let i = from; i <= to; i++) {
      const x = t[i];
      if (x === undefined) continue;
      if (x.text === '=') depthDefault++;
      else if (x.text === ',' || x.text === '}' || x.text === ']' || x.text === ')') depthDefault = 0;
      else if (x.kind === 'name' && depthDefault === 0 && t[i + 1]?.text !== ':') add(x.text);
    }
  };
  for (let i = 0; i < t.length; i++) {
    const x = t[i];
    if (x === undefined) continue;
    if (x.kind === 'name' && x.text === 'function') {
      let p = i + 1;
      if (t[p]?.kind === 'name') p++;
      if (t[p]?.text === '(') {
        const j = matching(t, p);
        if (j > p) collect(p + 1, j - 1);
      }
    } else if (x.kind === 'name' && (x.text === 'let' || x.text === 'const' || x.text === 'var')) {
      const nx = t[i + 1];
      if (nx?.kind === 'name') add(nx.text);
      else if (nx?.text === '{' || nx?.text === '[') {
        const j = matching(t, i + 1);
        if (j > i) collect(i + 2, j - 1);
      }
    }
  }
  return names.slice(0, max);
}

/**
 * The names a learner actually uses to index `arrName`: those written inside its `[ ]`, plus the names those are
 * computed from (`mid = (lo + hi) >> 1` makes `lo` and `hi` positions too). A sum or a key that merely happens to
 * be a small whole number is not a position and must not be drawn as one.
 */
export function indexNames(source: string, arrName: string): ReadonlySet<string> {
  const t = tokenize(source).filter((x) => x.kind !== 'comment');
  const subscripts = (only: string | null): Set<string> => {
    const out = new Set<string>();
    for (let i = 0; i < t.length; i++) {
      const x = t[i];
      if (x?.kind !== 'name' || (only !== null && x.text !== only) || t[i + 1]?.text !== '[') continue;
      const end = matching(t, i + 1);
      for (let k = i + 2; k < end; k++) {
        const n = t[k];
        const next = t[k + 1]?.text;
        if (n?.kind === 'name' && next !== '[' && next !== '.' && next !== '(' && t[k - 1]?.text !== '.') out.add(n.text);
      }
    }
    return out;
  };
  let out = subscripts(arrName);
  if (out.size === 0) out = subscripts(null); // the array is indexed through another name, such as a copy
  for (let size = -1; size !== out.size; ) {
    size = out.size;
    for (let i = 0; i + 1 < t.length; i++) {
      const x = t[i];
      if (x?.kind !== 'name' || !out.has(x.text) || t[i + 1]?.text !== '=' || t[i + 2]?.text === '=') continue;
      for (let k = i + 2; k < t.length; k++) {
        const n = t[k];
        if (n === undefined || n.text === ';' || n.text === ',' || source.slice(t[k - 1]!.end, n.start).includes('\n')) break;
        const next = t[k + 1]?.text;
        if (n.kind === 'name' && next !== '[' && next !== '.' && next !== '(' && t[k - 1]?.text !== '.') out.add(n.text);
      }
    }
  }
  return out;
}

/** The picture for a learner's step: the first number array in scope, index variables as pointers, every variable in the table. */
/** A real value as a learner would write it: `{6: 0}` for a Map, `Infinity` rather than JSON's `null`. */
export function readableValue(v: unknown, depth = 0): string {
  if (typeof v === 'string') return JSON.stringify(v);
  if (typeof v !== 'object' || v === null) return String(v);
  if (depth >= 4) return '…';
  const show = (x: unknown) => readableValue(x, depth + 1);
  if (v instanceof Map) return `{${[...v].map(([k, x]) => `${show(k)}: ${show(x)}`).join(', ')}}`;
  if (v instanceof Set) return `{${[...v].map(show).join(', ')}}`;
  if (Array.isArray(v)) return `[${v.map(show).join(', ')}]`;
  return `{${Object.entries(v).map(([k, x]) => `${k}: ${show(x)}`).join(', ')}}`;
}

/** `printed`, when the tracer already gave each variable as text, is what the table shows. */
function learnerPic(watch: ReadonlyArray<string>, source: string, printed?: ReadonlyMap<string, string>): (v: Vars) => Viz {
  const positions = new Map<string, ReadonlySet<string>>();
  return (v: Vars): Viz => {
    const arrName = watch.find((n) => Array.isArray(v[n]) && (v[n] as unknown[]).every((x) => typeof x === 'number'));
    const values = arrName === undefined ? [] : (v[arrName] as number[]).slice(0, 64);
    const marks: Record<string, number> = {};
    let used = arrName === undefined ? undefined : positions.get(arrName);
    if (used === undefined && arrName !== undefined) positions.set(arrName, (used = indexNames(source, arrName)));
    for (const n of watch) {
      if (!used?.has(n)) continue;
      const x = v[n];
      if (n !== arrName && typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < values.length) marks[n] = x;
    }
    const table = watch.flatMap((n) => {
      const x = v[n];
      if (x === undefined || typeof x === 'function') return [];
      let text = printed?.get(n);
      if (text === undefined) {
        try {
          text = readableValue(x);
        } catch {
          text = String(x);
        }
      }
      return [{ key: n, value: text.length > 80 ? `${text.slice(0, 77)}…` : text }];
    });
    return { kind: 'hash', values, marks, highlight: Object.values(marks), table, hot: null, found: null, title: 'Your variables' };
  };
}

export type LearnerTrace =
  | { readonly ok: false; readonly errors: ReadonlyArray<FieldError> }
  | { readonly ok: false; readonly refused: string; readonly line: number | null }
  | {
      readonly ok: true;
      /** The tidied code the steps point into. */
      readonly listing: string;
      readonly trace: Trace<unknown>;
      readonly expected: unknown;
      readonly agrees: boolean;
      /** The thrown error's message, when the learner's code threw part-way. */
      readonly threw: string | null;
    };

/** Traces `source` on one input the learner typed into the problem's fields. */
export function traceLearner(def: Def, source: string, raw: Readonly<Record<string, string>>): LearnerTrace {
  const parsed = def.parse(raw);
  if (!parsed.ok) return { ok: false, errors: parsed.errors };
  let listing: string;
  let watch: string[];
  try {
    listing = tidyForTrace(source);
    watch = watchNames(listing);
  } catch (e) {
    if (e instanceof LexError) return { ok: false, refused: e.message, line: null };
    throw e;
  }
  const lines = listing.split('\n');
  for (let k = 0; k < lines.length; k++) {
    try {
      const text = lines[k] ?? '';
      classify(text);
      const toks = tokenize(text);
      let depth = 0;
      let semis = 0;
      for (const x of toks) {
        if (x.kind !== 'punct') continue;
        if (x.text === '(' || x.text === '[' || x.text === '{') depth++;
        else if (x.text === ')' || x.text === ']' || x.text === '}') depth--;
        else if (x.text === ';' && depth === 0) semis++;
      }
      if (semis > 1) throw new Error('it holds more than one statement; put each on its own line.');
      const first = toks[0];
      if (first?.kind === 'name' && (first.text === 'for' || first.text === 'while') && toks[toks.length - 1]?.text !== '{') {
        throw new Error('a loop body must be in { } with its statements on their own lines.');
      }
    } catch (e) {
      const why = e instanceof Error ? e.message : String(e);
      return { ok: false, refused: `Line ${String(k + 1)} cannot be traced step by step: ${why} (Judging and growth measurement still work on this code.)`, line: k + 1 };
    }
  }
  let run: (input: unknown, t: Tracer) => unknown;
  try {
    run = tracedRunner<unknown, unknown>({ listing, notes: [], watch, complexity: { time: '—', space: '—', reason: 'The learner’s own code.' } }, learnerPic(watch, listing));
  } catch (e) {
    return { ok: false, refused: `Your code could not be prepared for tracing: ${e instanceof Error ? e.message : String(e)}`, line: null };
  }
  const t = new Tracer();
  let output: unknown = null;
  let truncated = false;
  let threw: string | null = null;
  try {
    output = run(parsed.input, t);
  } catch (e) {
    if (e instanceof StepBudgetExceeded) truncated = true;
    else {
      truncated = true;
      threw = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
    }
  }
  const expected = def.oracle(structuredClone(parsed.input));
  let agrees = false;
  if (!truncated) {
    try {
      agrees = def.format(output) === def.format(expected);
    } catch {
      agrees = false;
    }
  }
  return { ok: true, listing, trace: { algorithmId: `${def.id}#learner`, steps: t.steps, output: truncated ? null : output, truncated }, expected, agrees, threw };
}

/* ------------------------------------------------------------------------------------------------
 * Any-style tracing (P2). `@odyssey/learner-js` parses the learner's code with acorn and records a
 * step before every statement, however the code is laid out. engine-dsa does not depend on it
 * (learner-js already depends on engine-dsa for its tests); the caller passes its `runTraced` in.
 * The shapes below are learner-js's, restated structurally so any compatible tracer fits.
 * ---------------------------------------------------------------------------------------------- */

/** A value as learner-js shows it: a plain copy, cut at a depth and length. */
export type ShownValue =
  | { readonly kind: 'primitive'; readonly text: string }
  | { readonly kind: 'array'; readonly items: ReadonlyArray<ShownValue>; readonly more: number }
  | { readonly kind: 'object'; readonly className: string | null; readonly entries: ReadonlyArray<readonly [string, ShownValue]>; readonly more: number }
  | { readonly kind: 'seen'; readonly text: string };

export interface AnyStyleStep {
  readonly index: number;
  /** 1-based line in the learner's own code. */
  readonly line: number;
  readonly vars: ReadonlyArray<readonly [string, ShownValue]>;
  /** Linked-list and tree nodes at this step, when the recorder provides them. */
  readonly heap?: RecordedHeap;
  /** The live calls, outermost first (an innermost slice when very deep), and the true depth. */
  readonly frames?: ReadonlyArray<{ readonly fn: string; readonly args: ReadonlyArray<readonly [string, ShownValue]> }>;
  readonly depth?: number;
}

export type AnyStyleRun =
  | { readonly kind: 'ok'; readonly value: unknown; readonly steps: ReadonlyArray<AnyStyleStep> }
  | { readonly kind: 'compile-error'; readonly message: string; readonly line?: number; readonly column?: number }
  | { readonly kind: 'error' | 'budget'; readonly message: string; readonly steps: ReadonlyArray<AnyStyleStep> };

/** `runTraced` from `@odyssey/learner-js`, or anything with its shape. */
export type AnyStyleTracer = (source: string, entry: string, args: ReadonlyArray<unknown>, traceBudget?: number) => AnyStyleRun;

/** A map key that arrives as a shown value of its own (C++ non-string keys) is printed as one. */
function keyText(k: string): string {
  if (!k.startsWith('{"kind":')) return k;
  try {
    return shownText(JSON.parse(k) as ShownValue);
  } catch {
    return k;
  }
}

/** Printed the way the step table prints values. */
export function shownText(s: ShownValue): string {
  switch (s.kind) {
    case 'primitive':
    case 'seen':
      return s.text;
    case 'array':
      return `[${[...s.items.map(shownText), ...(s.more > 0 ? [`…${String(s.more)} more`] : [])].join(', ')}]`;
    case 'object':
      return `${s.className === null || s.className === 'Object' ? '' : `${s.className} `}{${[...s.entries.map(([k, v]) => (s.className === 'Set' ? shownText(v) : `${keyText(k)}: ${shownText(v)}`)), ...(s.more > 0 ? [`…${String(s.more)} more`] : [])].join(', ')}}`;
  }
}

/** Back to plain data for the picture (numbers, strings, booleans, arrays, objects); anything else stays its text. */
function shownPlain(s: ShownValue): unknown {
  switch (s.kind) {
    case 'primitive': {
      const t = s.text;
      if (t === 'true') return true;
      if (t === 'false') return false;
      if (t === 'null') return null;
      if (t === 'undefined') return undefined;
      if (t === 'Infinity') return Infinity;
      if (t === '-Infinity') return -Infinity;
      if (t === '-0') return -0;
      if (t.startsWith('"')) {
        try {
          return JSON.parse(t) as unknown;
        } catch {
          return t;
        }
      }
      const n = Number(t);
      return t !== '' && !Number.isNaN(n) ? n : t;
    }
    case 'array':
      return s.items.map(shownPlain);
    case 'object':
      return Object.fromEntries(s.entries.map(([k, v]) => [k, shownPlain(v)]));
    case 'seen':
      return s.text;
  }
}

/**
 * Traces `source` on one input through an any-style tracer: no layout rule, the steps point into
 * the learner's code exactly as written. Code the tracer cannot run (a syntax error, a reserved
 * name) is refused with its line; a run that hits the step cap is reported as truncated, with no
 * answer claimed.
 */
export function traceLearnerAnyStyle(def: Def, source: string, raw: Readonly<Record<string, string>>, tracer: AnyStyleTracer, opts: { readonly together?: boolean } = {}): LearnerTrace {
  const parsed = def.parse(raw);
  if (!parsed.ok) return { ok: false, errors: parsed.errors };
  const r = tracer(source, 'solve', [structuredClone(parsed.input)], MAX_TRACE_STEPS);
  if (r.kind === 'compile-error') {
    return { ok: false, refused: `Your code could not be prepared for tracing: ${r.message}${r.line === undefined ? '' : ` (line ${String(r.line)})`}`, line: r.line ?? null };
  }
  const steps: TraceStep[] = [];
  let last = new Map<string, string>();
  const pictures = structurePictures(source, r.steps, problemShape(parsed.input), opts);
  // A stack of one frame is just `solve`: it is shown only for a run that made nested calls.
  const nested = r.steps.some((s) => (s.depth ?? 0) > 1);
  const printed = new Map<object, ReturnType<typeof liveFrame>>();
  for (const [at, s] of r.steps.entries()) {
    const vars = s.vars.map(([k, v]) => [k, shownText(v)] as const);
    const now = new Map(vars);
    const changed = vars.filter(([k, t]) => last.get(k) !== t).map(([k, t]) => `${k} = ${t.length > 40 ? `${t.slice(0, 37)}…` : t}`);
    last = now;
    const plain: Vars = Object.fromEntries(s.vars.map(([k, v]) => [k, shownPlain(v)]));
    const watch = s.vars.map(([k]) => k);
    steps.push({
      index: steps.length,
      op: 'step',
      line: s.line,
      explain: changed.length === 0 || steps.length === 0 ? `Line ${String(s.line)} runs next.` : `Line ${String(s.line)} runs next. Since the last step: ${changed.join(', ')}.`,
      viz: pictures[at] ?? learnerPic(watch, source, now)(plain),
      vars,
      ...(nested && s.frames !== undefined
        ? {
            stack: {
              frames: s.frames.map((f) => {
                let had = printed.get(f);
                if (had === undefined) printed.set(f, (had = liveFrame(f.fn, f.args.map(([k, v]) => [k, shownText(v)] as const))));
                return had;
              }),
              depth: s.depth ?? s.frames.length,
            },
          }
        : {}),
    });
  }
  const truncated = r.kind !== 'ok';
  const threw = r.kind === 'error' ? r.message : null;
  const output = r.kind === 'ok' ? r.value : null;
  const expected = def.oracle(structuredClone(parsed.input));
  let agrees = false;
  if (!truncated) {
    try {
      agrees = def.format(output) === def.format(expected);
    } catch {
      agrees = false;
    }
  }
  return { ok: true, listing: source, trace: { algorithmId: `${def.id}#learner`, steps, output: truncated ? null : output, truncated }, expected, agrees, threw };
}
