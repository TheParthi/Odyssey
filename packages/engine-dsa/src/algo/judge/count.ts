import { LexError, matching, tokenize, type Token } from './lexer.js';

/**
 * Step counting for any JavaScript `solve`: the learner's own, or a problem's reference listing.
 *
 * The code is rewritten so that one step is counted
 * - every time a loop tests whether to run again (`while`, `do … while`, classic `for`), and on
 *   every item a `for … of` / `for … in` hands out;
 * - every time a function, method or arrow function with a `{ … }` body is entered (so recursion
 *   is counted call by call).
 *
 * - and, while the code runs, the work of built-in array and string methods that walk their whole
 *   length (`sort` as n·⌈log₂ n⌉; `includes`, `indexOf`, `slice`, `map`, `split` … as their length).
 *
 * Brute force, optimal and the learner's code are all counted this same way, so their numbers can
 * be compared with each other. What is not counted, and is said so wherever the numbers are shown:
 * `Map`/`Set` operations and spreads (`[...a]`, `Math.max(...a)`) count as one step, and an arrow
 * function without braces (`x => x + 1`) is not counted on entry.
 */

export class StepLimitExceeded extends Error {
  constructor(readonly reason: 'steps' | 'time') {
    super(reason === 'steps' ? 'step budget used up' : 'time budget used up');
    this.name = 'StepLimitExceeded';
  }
}

export interface Budget {
  /** Most steps one run may count. */
  readonly steps: number;
  /** Most wall-clock milliseconds one run may take. */
  readonly ms: number;
}

export const DEFAULT_BUDGET: Budget = { steps: 2_000_000, ms: 2_000 };

/** A compile failure, with the 1-based line it points at when known. */
export class CompileError extends Error {
  constructor(
    message: string,
    readonly line: number | null,
  ) {
    super(message);
    this.name = 'CompileError';
  }
}

const NOT_METHOD = new Set(['if', 'for', 'while', 'switch', 'catch', 'function', 'with', 'return', 'typeof', 'await', 'yield', 'new', 'do', 'else']);
const BEFORE_METHOD = new Set(['{', '}', ';', ',', 'static', 'async', 'get', 'set', '*']);

interface Edit {
  readonly at: number;
  readonly text: string;
  /** Replaces this many characters at `at` (0 = insert). */
  readonly cut: number;
}

function lineOf(src: string, offset: number): number {
  let n = 1;
  for (let k = 0; k < offset && k < src.length; k++) if (src[k] === '\n') n++;
  return n;
}

/** The rewritten source, counting as described above. Throws `CompileError` on unbalanced code. */
export function instrumentForCount(src: string): string {
  let all: Token[];
  try {
    all = tokenize(src);
  } catch (e) {
    if (e instanceof LexError) throw new CompileError(e.message, lineOf(src, e.offset));
    throw e;
  }
  const t = all.filter((x) => x.kind !== 'comment');
  const edits: Edit[] = [];
  const at = (i: number): Token | undefined => t[i];
  const close = (i: number, what: string): number => {
    const j = matching(t, i);
    if (j < 0) throw new CompileError(`An opening "${t[i]?.text ?? ''}" ${what} is never closed.`, lineOf(src, t[i]?.start ?? 0));
    return j;
  };
  const bodyAfter = (i: number): void => {
    // `i` is the index of a `{` that opens a function body.
    const b = at(i);
    if (b?.text === '{') edits.push({ at: b.end, text: ' __t();', cut: 0 });
  };

  for (let i = 0; i < t.length; i++) {
    const tok = t[i];
    if (tok === undefined) continue;
    if (tok.kind === 'name' && tok.text === 'while' && at(i + 1)?.text === '(') {
      const j = close(i + 1, 'after while');
      edits.push({ at: t[i + 1]?.end ?? 0, text: '__t() && (', cut: 0 });
      edits.push({ at: t[j]?.start ?? 0, text: ')', cut: 0 });
      continue;
    }
    if (tok.kind === 'name' && tok.text === 'for') {
      let p = i + 1;
      if (at(p)?.text === 'await') p++;
      if (at(p)?.text !== '(') continue;
      const j = close(p, 'after for');
      const semis: number[] = [];
      let ofIn = -1;
      let depth = 0;
      for (let q = p + 1; q < j; q++) {
        const x = t[q];
        if (x === undefined) continue;
        if (x.kind === 'punct' && (x.text === '(' || x.text === '[' || x.text === '{')) depth++;
        else if (x.kind === 'punct' && (x.text === ')' || x.text === ']' || x.text === '}')) depth--;
        else if (depth === 0 && x.kind === 'punct' && x.text === ';') semis.push(q);
        else if (depth === 0 && ofIn < 0 && x.kind === 'name' && (x.text === 'of' || x.text === 'in')) ofIn = q;
      }
      if (semis.length === 2) {
        const [s1, s2] = semis as [number, number];
        const from = t[s1]?.end ?? 0;
        const to = t[s2]?.start ?? 0;
        if (s2 === s1 + 1) edits.push({ at: from, text: ' __t()', cut: 0 });
        else {
          edits.push({ at: t[s1 + 1]?.start ?? from, text: '__t() && (', cut: 0 });
          edits.push({ at: to, text: ')', cut: 0 });
        }
      } else if (ofIn >= 0) {
        const kw = t[ofIn];
        if (kw !== undefined) {
          edits.push(kw.text === 'of' ? { at: kw.end, text: ' __it(', cut: 0 } : { at: kw.start, text: 'of __keys(', cut: kw.end - kw.start });
          edits.push({ at: t[j]?.start ?? 0, text: ')', cut: 0 });
        }
      }
      continue;
    }
    if (tok.kind === 'name' && tok.text === 'function') {
      let p = i + 1;
      if (at(p)?.text === '*') p++;
      if (at(p)?.kind === 'name') p++;
      if (at(p)?.text !== '(') continue;
      const j = close(p, 'after function');
      bodyAfter(j + 1);
      continue;
    }
    if (tok.kind === 'punct' && tok.text === '=>') {
      bodyAfter(i + 1);
      continue;
    }
    if (tok.kind === 'name' && !NOT_METHOD.has(tok.text) && at(i + 1)?.text === '(') {
      const prev = at(i - 1);
      if (prev !== undefined && !BEFORE_METHOD.has(prev.text)) continue;
      const j = matching(t, i + 1);
      if (j >= 0 && at(j + 1)?.text === '{') bodyAfter(j + 1);
    }
  }
  edits.sort((a, b) => b.at - a.at);
  let out = src;
  for (const e of edits) out = out.slice(0, e.at) + e.text + out.slice(e.at + e.cut);
  return out;
}

/**
 * Built-in methods whose work grows with the array or string, charged while the code runs so a
 * hidden loop is not free: `sort` costs n·⌈log₂ n⌉, the others cost the length they walk. The
 * prototypes are patched only for the duration of one run and always restored.
 */
const ARRAY_CHARGED: ReadonlyArray<string> = [
  'includes', 'indexOf', 'lastIndexOf', 'slice', 'concat', 'reverse', 'fill', 'join', 'map', 'filter', 'forEach', 'reduce', 'reduceRight',
  'some', 'every', 'find', 'findIndex', 'findLast', 'findLastIndex', 'flat', 'toSorted', 'toReversed', 'splice', 'shift', 'unshift', 'copyWithin',
];
const STRING_CHARGED: ReadonlyArray<string> = ['includes', 'indexOf', 'lastIndexOf', 'slice', 'substring', 'split', 'repeat', 'startsWith', 'endsWith', 'replace', 'replaceAll', 'trim', 'toUpperCase', 'toLowerCase', 'padStart', 'padEnd'];

function withBuiltinCharges<T>(charge: (n: number) => void, f: () => T): T {
  const saved: [object, string, unknown][] = [];
  const patch = (proto: object, name: string, cost: (self: unknown, args: unknown[]) => number): void => {
    const orig = (proto as Record<string, unknown>)[name];
    if (typeof orig !== 'function') return;
    saved.push([proto, name, orig]);
    Object.defineProperty(proto, name, {
      configurable: true,
      writable: true,
      value: function (this: unknown, ...args: unknown[]): unknown {
        charge(cost(this, args));
        return (orig as (...a: unknown[]) => unknown).apply(this, args);
      },
    });
  };
  const len = (self: unknown): number => (typeof self === 'string' ? self.length : Array.isArray(self) ? self.length : 1);
  for (const m of ARRAY_CHARGED) patch(Array.prototype, m, (self) => Math.max(1, len(self)));
  patch(Array.prototype, 'sort', (self) => {
    const n = len(self);
    return Math.max(1, n * Math.ceil(Math.log2(Math.max(2, n))));
  });
  for (const m of STRING_CHARGED) patch(String.prototype, m, (self) => Math.max(1, String(self).length));
  try {
    return f();
  } finally {
    for (let k = saved.length - 1; k >= 0; k--) {
      const [proto, name, orig] = saved[k] as [object, string, unknown];
      Object.defineProperty(proto, name, { configurable: true, writable: true, value: orig });
    }
  }
}

/** A counting run's result. */
export type CountedRun =
  | { readonly ok: true; readonly output: unknown; readonly steps: number; readonly ms: number }
  | { readonly ok: false; readonly kind: 'limit'; readonly reason: 'steps' | 'time'; readonly steps: number; readonly ms: number }
  | { readonly ok: false; readonly kind: 'error'; readonly message: string; readonly steps: number; readonly ms: number };

/** A compiled, counted `solve`. Call `run` once per input. */
export interface Counted {
  readonly run: (input: unknown, budget?: Budget) => CountedRun;
}

/**
 * Compiles source that defines `function solve(…)` into a counted runner. Throws `CompileError`
 * when the code does not parse or does not define `solve`.
 */
export function compileCounted(src: string): Counted {
  const code = instrumentForCount(src);
  let state = { steps: 0, limit: DEFAULT_BUDGET.steps, deadline: 0, tripped: null as 'steps' | 'time' | null };
  const tick = (): true => {
    state.steps++;
    if (state.steps > state.limit) {
      state.tripped = 'steps';
      throw new StepLimitExceeded('steps');
    }
    if ((state.steps & 1023) === 0 && Date.now() > state.deadline) {
      state.tripped = 'time';
      throw new StepLimitExceeded('time');
    }
    return true;
  };
  function* it(x: Iterable<unknown>): Generator<unknown> {
    for (const v of x) {
      tick();
      yield v;
    }
  }
  const keys = (o: object): Generator<unknown> => it(Object.keys(Object(o) as object));
  let make: (t: () => true, i: typeof it, k: typeof keys) => unknown;
  try {
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    make = new Function('__t', '__it', '__keys', `${code}\nreturn typeof solve === 'function' ? solve : undefined;`) as typeof make;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new CompileError(`Your code does not compile: ${msg}`, null);
  }
  let solve: unknown;
  try {
    solve = make(tick, it, keys);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new CompileError(`Your code threw while loading: ${msg}`, null);
  }
  if (typeof solve !== 'function') throw new CompileError('Define a function named solve, with the same parameters as the starter code.', null);
  const fn = solve as (input: unknown) => unknown;
  return {
    run(input: unknown, budget: Budget = DEFAULT_BUDGET): CountedRun {
      const started = Date.now();
      state = { steps: 0, limit: budget.steps, deadline: started + budget.ms, tripped: null };
      try {
        const copy = structuredClone(input);
        const output = withBuiltinCharges((n) => {
          state.steps += n;
          if (state.steps > state.limit) {
            state.tripped = 'steps';
            throw new StepLimitExceeded('steps');
          }
        }, () => fn(copy));
        const ms = Date.now() - started;
        // A run that caught our limit error and carried on still used up its budget.
        if (state.tripped !== null) return { ok: false, kind: 'limit', reason: state.tripped, steps: state.steps, ms };
        return { ok: true, output, steps: state.steps, ms };
      } catch (e) {
        const ms = Date.now() - started;
        if (state.tripped !== null || e instanceof StepLimitExceeded) return { ok: false, kind: 'limit', reason: state.tripped ?? 'steps', steps: state.steps, ms };
        const message = e instanceof RangeError && /call stack/i.test(e.message) ? 'Too much recursion (the call stack overflowed).' : e instanceof Error ? `${e.name}: ${e.message}` : `Threw ${String(e)}`;
        return { ok: false, kind: 'error', message, steps: state.steps, ms };
      }
    },
  };
}
