import { seeded } from '../inputs.js';
import type { AlgorithmDef } from '../types.js';
import { CompileError, DEFAULT_BUDGET, type Budget, type Counted, type CountedRun } from './count.js';
import { jsRunner } from './runner.js';
import { shrink } from './shrink.js';

type Raw = Readonly<Record<string, string>>;
type Def = AlgorithmDef<unknown, unknown>;

/**
 * Judges a learner's own `solve` against a problem: the problem's examples (shown to the learner)
 * and hidden tests drawn from the problem's own generator, all within the problem's stated limits.
 * Every answer is checked against the problem's independent oracle through the problem's own
 * `format`, so a problem that accepts any valid answer (it prints a validity check) accepts any
 * valid answer here too. On the first failure the input is shrunk to the smallest one that still
 * fails, and expected and got are shown side by side.
 *
 * Everything runs in the learner's browser (or in Node for the tests); nothing is sent anywhere.
 */

export type TestStatus = 'pass' | 'wrong' | 'error' | 'limit';

export interface TestOutcome {
  readonly name: string;
  /** Examples are visible; generated tests are hidden until one fails. */
  readonly visible: boolean;
  readonly raw: Raw;
  readonly status: TestStatus;
  readonly steps: number;
  readonly ms: number;
  readonly expected: string;
  /** The learner's answer, printed by the problem's format; null when the run did not finish. */
  readonly got: string | null;
  /** What went wrong, for `error` and `limit`. */
  readonly message: string | null;
}

export interface JudgeFailure {
  readonly first: TestOutcome;
  /** The smallest failing input found, run again so its expected/got are its own. */
  readonly shrunk: TestOutcome;
  readonly shrinkTries: number;
}

export type JudgeReport =
  | { readonly kind: 'compile-error'; readonly message: string; readonly line: number | null }
  | {
      readonly kind: 'judged';
      readonly passed: number;
      /** Tests run (the run stops after `stopAfter` failures). */
      readonly ran: number;
      /** Tests planned: every example plus the hidden ones. */
      readonly total: number;
      readonly outcomes: ReadonlyArray<TestOutcome>;
      readonly failure: JudgeFailure | null;
      readonly budget: Budget;
    };

export interface JudgeOptions {
  /** Hidden generated tests, on top of the examples. Default 40. */
  readonly hidden?: number;
  readonly seed?: number;
  readonly budget?: Budget;
  /** Stop running tests after this many failures. Default 1 (the first failure is shrunk). */
  readonly stopAfter?: number;
}

/** The starter code: the reference listing's `solve` signature with an empty body. */
export function starterCode(def: Pick<Def, 'listing'>): string {
  const sig = /^function solve\([^)]*\)\s*\{/m.exec(def.listing)?.[0] ?? 'function solve(input) {';
  return `${sig}\n  // Write your solution here. Return the answer.\n  return null;\n}\n`;
}

/**
 * The answers an untouched starter gives for an answer of this kind. JavaScript's starter returns
 * null; Java, C++ and Python return the zero of the answer's own type — so only that type's zero:
 * a boolean problem's starter returns false, never an empty list (which `format` might print as
 * "true", since [] is truthy in JavaScript).
 */
function emptyAnswers(answer: unknown): unknown[] {
  if (typeof answer === 'boolean') return [null, false];
  if (typeof answer === 'number') return [null, 0];
  if (typeof answer === 'string') return [null, ''];
  if (Array.isArray(answer)) return [null, []];
  if (answer !== null && typeof answer === 'object') return [null, {}];
  return [null];
}

/**
 * True when an untouched starter would FAIL this test: its expected answer is none of the empty
 * answers of its type, compared the way the judge compares (through `format`).
 */
export function discriminates(def: Def, raw: Raw): boolean {
  const p = def.parse(raw);
  if (!p.ok) return false;
  let answer: unknown;
  let expected: string;
  try {
    answer = def.oracle(structuredClone(p.input));
    expected = def.format(structuredClone(answer));
  } catch {
    return false;
  }
  for (const e of emptyAnswers(answer)) {
    try {
      if (def.format(structuredClone(e)) === expected) return false;
    } catch {
      // Not a value this problem can print: an empty solution returning it fails the test.
    }
  }
  return true;
}

/** A judged test. `added` marks the one hidden test made visible because no example discriminates. */
export interface JudgeTest {
  readonly name: string;
  readonly visible: boolean;
  readonly raw: Raw;
  readonly added?: true;
}

/**
 * The judge's test list: every example, then `hidden` generated inputs the examples do not repeat.
 * Every teaching example stays visible. If NONE of them would fail an untouched starter (two-sum's
 * examples include "no pair", and an empty solution returns an empty array), the first hidden test
 * that would is made visible as well, so a learner never sees a pass their code did not earn.
 * It is one of the problem's own judged tests, not an invented one.
 */
export function judgeTests(def: Def, hidden = 40, seed = 0x5eed): ReadonlyArray<JudgeTest> {
  const tests = rawJudgeTests(def, hidden, seed);
  const examples = tests.filter((t) => t.visible);
  if (examples.some((t) => discriminates(def, t.raw))) return tests;
  const pick = tests.findIndex((t) => !t.visible && discriminates(def, t.raw));
  if (pick < 0) return tests;
  return tests.map((t, i) => (i === pick ? { name: 'A test an empty solution fails', visible: true, raw: t.raw, added: true as const } : t));
}

/**
 * At most this share of the hidden tests may be ones an untouched starter passes (an expected
 * answer of [], 0, false, "" or null). Random generators often make "no answer" the common case:
 * two-sum's random targets rarely have a pair, so an empty starter used to pass 34 of 45 tests.
 * Those genuine "nothing found" cases are kept, just not as the majority. When the generator
 * cannot make enough other inputs, the rest are filled with what it makes, as before.
 */
export const MAX_EMPTY_SHARE = 0.25;

function rawJudgeTests(def: Def, hidden: number, seed: number): JudgeTest[] {
  const out: { name: string; visible: boolean; raw: Raw }[] = def.examples.map((e) => ({ name: e.name, visible: true, raw: e.raw }));
  const seen = new Set(out.map((x) => JSON.stringify(x.raw)));
  const rand = seeded(seed + def.id.length * 7919);
  const emptyCap = Math.floor(hidden * MAX_EMPTY_SHARE);
  const picked: Raw[] = [];
  const spare: Raw[] = [];
  let empties = 0;
  for (let k = 0; picked.length < hidden && k < hidden * 20; k++) {
    const raw = def.generate(rand);
    const key = JSON.stringify(raw);
    if (seen.has(key) || !def.parse(raw).ok) continue;
    seen.add(key);
    if (!discriminates(def, raw)) {
      if (empties >= emptyCap) { spare.push(raw); continue; }
      empties++;
    }
    picked.push(raw);
  }
  while (picked.length < hidden && spare.length > 0) picked.push(spare.shift() as Raw);
  picked.forEach((raw, i) => out.push({ name: `Hidden test ${String(i + 1)}`, visible: false, raw }));
  return out;
}

function printed(def: Def, v: unknown): string {
  try {
    return def.format(v);
  } catch {
    try {
      return JSON.stringify(v) ?? String(v);
    } catch {
      return String(v);
    }
  }
}

/** Runs one test. The input is parsed by the problem; an input the problem refuses is never run. */
export function runTest(def: Def, counted: Counted, test: { readonly name: string; readonly visible: boolean; readonly raw: Raw }, budget: Budget): TestOutcome {
  const parsed = def.parse(test.raw);
  if (!parsed.ok) throw new Error(`judge test "${test.name}" does not parse for ${def.id}`);
  const expected = def.format(def.oracle(structuredClone(parsed.input)));
  const r: CountedRun = counted.run(parsed.input, budget);
  const base = { name: test.name, visible: test.visible, raw: test.raw, steps: r.steps, ms: r.ms, expected };
  if (r.ok) {
    const got = printed(def, r.output);
    return { ...base, status: got === expected ? 'pass' : 'wrong', got, message: null };
  }
  if (r.kind === 'limit') {
    const what = r.reason === 'steps' ? `more than ${budget.steps.toLocaleString('en-US')} steps` : `more than ${String(budget.ms)} ms`;
    return { ...base, status: 'limit', got: null, message: `Stopped after ${what}: too slow for this input, or a loop that never ends.` };
  }
  return { ...base, status: 'error', got: null, message: r.message };
}

/** Judges `source` against `def`. */
export function judge(def: Def, source: string, opts: JudgeOptions = {}): JudgeReport {
  let counted: Counted;
  try {
    counted = jsRunner(source);
  } catch (e) {
    if (e instanceof CompileError) return { kind: 'compile-error', message: e.message, line: e.line };
    throw e;
  }
  const budget = opts.budget ?? DEFAULT_BUDGET;
  const stopAfter = opts.stopAfter ?? 1;
  const tests = judgeTests(def, opts.hidden ?? 40, opts.seed);
  const outcomes: TestOutcome[] = [];
  let failures = 0;
  for (const t of tests) {
    const o = runTest(def, counted, t, budget);
    outcomes.push(o);
    if (o.status !== 'pass' && ++failures >= stopAfter) break;
  }
  const first = outcomes.find((o) => o.status !== 'pass') ?? null;
  let failure: JudgeFailure | null = null;
  if (first !== null) {
    const fails = (raw: Raw): boolean => runTest(def, counted, { name: 'shrink', visible: false, raw }, budget).status !== 'pass';
    // A run that hits the budget takes the whole budget, so a slow failure gets fewer shrink tries.
    const s = shrink(def, first.raw, fails, first.status === 'limit' ? 40 : 400);
    failure = { first, shrunk: runTest(def, counted, { name: 'Smallest failing input', visible: true, raw: s.raw }, budget), shrinkTries: s.tries };
  }
  return { kind: 'judged', passed: outcomes.filter((o) => o.status === 'pass').length, ran: outcomes.length, total: tests.length, outcomes, failure, budget };
}
