/**
 * S-6: the learner writes their own `solve` for an implementation problem, and it is judged on
 * the problem's own cases.
 *
 * The contract is the reference's: `solve(input)` takes the problem's input (JSON) and returns
 * its output, compared with the problem's `equal` rule (deep equality, or numbers within the
 * problem's tolerance). Every `invalid` input must be refused by throwing an error whose message
 * contains the stated text. The recorder the reference uses for its trace is not part of the
 * learner's contract.
 *
 * This file never runs code itself. The caller passes a `SdRunner` (learner-js in the browser's
 * worker for JavaScript), so every verdict exists because a runner really ran the learner's
 * `solve` on that input: provenance `real`. A run that did not finish is reported as such, never
 * as passed.
 */

import type { BankProblem, CaseKind } from './types.js';

export interface SdLearnerContract {
  readonly id: string;
  /** What `solve` receives, from the problem. */
  readonly input: string;
  /** What it returns, from the problem. */
  readonly output: string;
  /** How outputs are compared. */
  readonly equalRule: string;
  /** How an invalid input must be refused. */
  readonly refusal: string;
  /** The texts the refusals must contain, one per invalid input. */
  readonly refusalTexts: ReadonlyArray<string>;
  /** The JavaScript the editor opens with. */
  readonly starter: string;
}

export type SdRunResult = { readonly ok: true; readonly output: unknown } | { readonly ok: false; readonly error: string; readonly line?: number; readonly budget?: boolean };

/** Runs the learner's `solve` once on a fresh copy of `input`. */
export type SdRunner = (input: unknown) => SdRunResult | Promise<SdRunResult>;

export type SdCaseStatus = 'pass' | 'wrong' | 'error' | 'limit' | 'not-refused' | 'wrong-refusal';

export interface SdCaseResult {
  readonly name: string;
  readonly kind: CaseKind | 'invalid';
  readonly status: SdCaseStatus;
  readonly input: unknown;
  /** The expected output, or for invalid inputs the text the refusal must contain. */
  readonly expected: unknown;
  readonly got?: unknown;
  readonly error?: string;
  readonly line?: number;
  /** Where the output first differs: a path like `[2].load`, with both values. */
  readonly firstDiff?: { readonly path: string; readonly expected: unknown; readonly got: unknown };
  readonly why: string;
}

export interface SdReport {
  readonly problemId: string;
  readonly results: ReadonlyArray<SdCaseResult>;
  readonly passed: number;
  readonly total: number;
  readonly provenance: 'real';
}

/** Deep equality on JSON-like values; object key order and undefined-valued keys do not matter. */
export function sameJson(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number') return Number.isNaN(a) && Number.isNaN(b);
  if (Array.isArray(a) || Array.isArray(b)) return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => sameJson(x, b[i]));
  if (a !== null && b !== null && typeof a === 'object' && typeof b === 'object') {
    const ka = Object.keys(a).filter((k) => (a as Record<string, unknown>)[k] !== undefined).sort();
    const kb = Object.keys(b).filter((k) => (b as Record<string, unknown>)[k] !== undefined).sort();
    return ka.length === kb.length && ka.every((k, i) => k === kb[i] && sameJson((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
  }
  return false;
}

/**
 * Same JSON shape: the same types all the way down, lists of the same length, objects with the
 * same keys. A problem's own `equal` (a numeric tolerance) is applied only to values of the same
 * shape, so `null` can never pass for `0` through arithmetic coercion.
 */
export function sameShape(a: unknown, b: unknown): boolean {
  if (a === null || b === null) return a === b;
  if (Array.isArray(a) || Array.isArray(b)) return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => sameShape(x, b[i]));
  if (typeof a !== typeof b) return false;
  if (typeof a === 'object') {
    const ka = Object.keys(a as object).filter((k) => (a as Record<string, unknown>)[k] !== undefined).sort();
    const kb = Object.keys(b as object).filter((k) => (b as Record<string, unknown>)[k] !== undefined).sort();
    return ka.length === kb.length && ka.every((k, i) => k === kb[i] && sameShape((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
  }
  return true;
}

/** The first place two values differ, for the failing-case panel. */
function diff(expected: unknown, got: unknown, path = ''): { path: string; expected: unknown; got: unknown } | undefined {
  if (sameJson(expected, got)) return undefined;
  if (Array.isArray(expected) && Array.isArray(got)) {
    for (let i = 0; i < Math.max(expected.length, got.length); i++) {
      const d = i < expected.length && i < got.length ? diff(expected[i], got[i], `${path}[${String(i)}]`) : { path: `${path}[${String(i)}]`, expected: expected[i], got: got[i] };
      if (d !== undefined) return d;
    }
  }
  if (expected !== null && got !== null && typeof expected === 'object' && typeof got === 'object' && !Array.isArray(expected) && !Array.isArray(got)) {
    const keys = [...new Set([...Object.keys(expected), ...Object.keys(got)])].sort();
    for (const k of keys) {
      const d = diff((expected as Record<string, unknown>)[k], (got as Record<string, unknown>)[k], `${path}.${k}`);
      if (d !== undefined) return d;
    }
  }
  return { path: path === '' ? '(the whole output)' : path, expected, got };
}

/** The learner's contract for one implementation problem. */
export function sdContract(p: BankProblem<never, never>): SdLearnerContract {
  const refusalTexts = p.invalid.map((x) => x.error);
  return {
    id: p.id,
    input: p.input,
    output: p.output,
    equalRule: p.equal === undefined ? 'Deep equality: the same values, in the same order for lists (the order of an object’s keys does not matter).' : 'Numbers may differ by the problem’s small tolerance (floating-point arithmetic); everything else must be equal.',
    refusal: refusalTexts.length === 0 ? 'This problem has no invalid inputs to refuse.' : 'Throw an Error whose message contains the stated text for each invalid input.',
    refusalTexts,
    starter: [
      '// The input and the output are described above. Return the output; do not print it.',
      ...(refusalTexts.length === 0 ? [] : ['// For an invalid input, throw an Error whose message contains the stated text.']),
      'function solve(input) {',
      '  return null;',
      '}',
      '',
    ].join('\n'),
  };
}

/** Runs the learner's solve on every case and every invalid input. */
export async function judgeSolve(p: BankProblem<never, never>, run: SdRunner): Promise<SdReport> {
  const eq = (p.equal as ((a: unknown, b: unknown) => boolean) | undefined) ?? sameJson;
  const results: SdCaseResult[] = [];
  for (const c of p.cases) {
    const r = await run(c.input);
    const base = { name: c.name, kind: c.kind, input: c.input, expected: c.expected, why: c.why };
    if (!r.ok) {
      results.push({ ...base, status: r.budget === true ? 'limit' : 'error', error: r.error, ...(r.line === undefined ? {} : { line: r.line }) });
      continue;
    }
    let same = false;
    try {
      same = sameShape(r.output, c.expected) && eq(r.output, c.expected);
    } catch {
      same = false;
    }
    if (same) results.push({ ...base, status: 'pass', got: r.output });
    else {
      const d = diff(c.expected, r.output);
      results.push({ ...base, status: 'wrong', got: r.output, ...(d === undefined ? {} : { firstDiff: d }) });
    }
  }
  for (const x of p.invalid) {
    const r = await run(x.input);
    const base = { name: x.name, kind: 'invalid' as const, input: x.input, expected: x.error, why: x.why };
    if (r.ok) results.push({ ...base, status: 'not-refused', got: r.output });
    else if (r.budget === true) results.push({ ...base, status: 'limit', error: r.error });
    else results.push({ ...base, status: r.error.includes(x.error) ? 'pass' : 'wrong-refusal', error: r.error, ...(r.line === undefined ? {} : { line: r.line }) });
  }
  return { problemId: p.id, results, passed: results.filter((r) => r.status === 'pass').length, total: results.length, provenance: 'real' };
}
