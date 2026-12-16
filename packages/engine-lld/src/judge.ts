/**
 * L-1 / L-2: the learner's own classes, run against a problem's scenarios.
 *
 * The contract is the same for every LLD problem and every language: the learner's program
 * defines classes of their own design plus one entry function, `simulate(script)`, with the same
 * input and output as the reference `simulate`. Every `case` must produce exactly the expected
 * output, and every `invalid` script must be refused (an error whose message contains the
 * stated text).
 *
 * This file never runs code itself. The caller passes a `Runner` (learner-js in the browser for
 * JavaScript; a Java or C++ runner later). So a verdict here exists only because a runner really
 * ran the learner's program on that script: `provenance` is `real`, and a scenario the runner
 * could not finish is reported as such, never as passed.
 */

import type { LldProblem } from './bank/types.js';

/** What a runner reports for one script. */
export type RunResult =
  | { readonly ok: true; readonly output: unknown }
  | {
      readonly ok: false;
      readonly error: string;
      /** The learner's source line that threw, when the runner knows it. */
      readonly line?: number;
      /** True when the run was stopped by the step or time budget, not by the learner's code. */
      readonly budget?: boolean;
    };

export type Runner = (script: unknown) => RunResult | Promise<RunResult>;

export type ScenarioStatus =
  /** Output equals the expected output / the refusal message contains the stated text. */
  | 'pass'
  /** Ran to the end with a different output. */
  | 'wrong'
  /** A valid script threw. */
  | 'error'
  /** Stopped by the budget. */
  | 'limit'
  /** An invalid script ran to the end without refusing. */
  | 'not-refused'
  /** An invalid script was refused, but with a different message. */
  | 'wrong-refusal';

export interface ScenarioResult {
  readonly name: string;
  readonly kind: 'example' | 'edge' | 'failure' | 'invalid';
  readonly status: ScenarioStatus;
  readonly script: unknown;
  /** The expected output, or for invalid scripts the text the refusal must contain. */
  readonly expected: unknown;
  readonly got?: unknown;
  readonly error?: string;
  readonly line?: number;
  /** For list outputs: the first step whose output differs (0-based), with both values. */
  readonly firstDiff?: { readonly index: number; readonly expected: unknown; readonly got: unknown };
  /** Why this scenario exists, from the problem. */
  readonly why: string;
}

export interface ScenarioReport {
  readonly problemId: string;
  readonly results: ReadonlyArray<ScenarioResult>;
  readonly passed: number;
  readonly total: number;
  /** Every result comes from a real run of the learner's program. */
  readonly provenance: 'real';
}

/** Structural equality on JSON-like values (what simulate returns). */
export function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => sameValue(x, b[i]));
  const ka = Object.keys(a as object).sort();
  const kb = Object.keys(b as object).sort();
  return sameValue(ka, kb) && ka.every((k) => sameValue((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
}

function firstDiff(expected: unknown, got: unknown): ScenarioResult['firstDiff'] {
  if (!Array.isArray(expected) || !Array.isArray(got)) return undefined;
  const n = Math.max(expected.length, got.length);
  for (let i = 0; i < n; i++) {
    const e: unknown = expected[i];
    const g: unknown = got[i];
    if (i >= expected.length || i >= got.length || !sameValue(e, g)) return { index: i, expected: i < expected.length ? e : '(no more output)', got: i < got.length ? g : '(no more output)' };
  }
  return undefined;
}

/** Run every case and every invalid script of `problem` through `run`. */
export async function judgeScenarios(problem: LldProblem<never, never>, run: Runner): Promise<ScenarioReport> {
  const results: ScenarioResult[] = [];
  for (const c of problem.cases) {
    const r = await run(c.input);
    const base = { name: c.name, kind: c.kind, script: c.input as unknown, expected: c.expected as unknown, why: c.why };
    if (r.ok) {
      const ok = sameValue(r.output, c.expected);
      const diff = ok ? undefined : firstDiff(c.expected, r.output);
      results.push({ ...base, status: ok ? 'pass' : 'wrong', got: r.output, ...(diff === undefined ? {} : { firstDiff: diff }) });
    } else {
      results.push({ ...base, status: r.budget === true ? 'limit' : 'error', error: r.error, ...(r.line === undefined ? {} : { line: r.line }) });
    }
  }
  for (const v of problem.invalid) {
    const r = await run(v.input);
    const base = { name: v.name, kind: 'invalid' as const, script: v.input as unknown, expected: v.error, why: v.why };
    if (r.ok) results.push({ ...base, status: 'not-refused', got: r.output });
    else if (r.budget === true) results.push({ ...base, status: 'limit', error: r.error });
    else results.push({ ...base, status: r.error.includes(v.error) ? 'pass' : 'wrong-refusal', error: r.error, ...(r.line === undefined ? {} : { line: r.line }) });
  }
  return { problemId: problem.id, results, passed: results.filter((x) => x.status === 'pass').length, total: results.length, provenance: 'real' };
}
