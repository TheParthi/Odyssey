import { StepBudgetExceeded, Tracer } from './tracer.js';
import type { AlgorithmDef, FieldError, Trace } from './types.js';

export type TraceResult<O> =
  | { readonly ok: true; readonly trace: Trace<O>; readonly expected: O; readonly agrees: boolean }
  | { readonly ok: false; readonly errors: ReadonlyArray<FieldError> };

/**
 * Validate the learner's input, run the traced algorithm on it, and run the independent oracle
 * on the same input.
 *
 * `agrees` compares the two by their printed form. It is reported rather than assumed: if the
 * traced implementation and the oracle ever disagreed on a learner's input, the interface says
 * so beside the answer instead of picking one.
 */
export function traceAlgorithm<I, O>(def: AlgorithmDef<I, O>, raw: Readonly<Record<string, string>>): TraceResult<O> {
  const parsed = def.parse(raw);
  if (!parsed.ok) return { ok: false, errors: parsed.errors };
  const t = new Tracer();
  let output: O | null = null;
  let truncated = false;
  try {
    output = def.run(parsed.input, t);
    // `null` can be a real answer (an empty list, reversed), so "did it finish" is `truncated`,
    // never `output === null`.
  } catch (e) {
    if (!(e instanceof StepBudgetExceeded)) throw e;
    // The steps recorded so far stay inspectable; no answer is claimed for a run that did not
    // finish, and the oracle's answer is never passed off as the trace's.
    truncated = true;
  }
  const expected = def.oracle(parsed.input);
  return {
    ok: true,
    trace: { algorithmId: def.id, steps: t.steps, output, truncated },
    expected,
    agrees: !truncated && def.format(output as O) === def.format(expected),
  };
}

/**
 * Turn a listing into a callable `solve`. The listing is plain JavaScript and is the code the
 * learner reads, so this is how the tests show the code on the screen is code that runs.
 */
export function compileListing(listing: string): (input: unknown) => unknown {
  // eslint-disable-next-line @typescript-eslint/no-implied-eval
  return new Function(`${listing}\nreturn solve;`)() as (input: unknown) => unknown;
}

/**
 * Run one of a problem's slower approaches (`def.approaches[index]`) on the learner's input,
 * traced, beside the same oracle. Same contract as `traceAlgorithm`.
 */
export function traceApproach<I, O>(def: AlgorithmDef<I, O>, index: number, raw: Readonly<Record<string, string>>): TraceResult<O> {
  const approach = def.approaches?.[index];
  if (approach === undefined) throw new Error(`${def.id} has no approach ${String(index)}`);
  const parsed = def.parse(raw);
  if (!parsed.ok) return { ok: false, errors: parsed.errors };
  const t = new Tracer();
  let output: O | null = null;
  let truncated = false;
  try {
    output = approach.run(parsed.input, t);
  } catch (e) {
    if (!(e instanceof StepBudgetExceeded)) throw e;
    truncated = true;
  }
  const expected = def.oracle(parsed.input);
  return {
    ok: true,
    trace: { algorithmId: `${def.id}#${approach.key}`, steps: t.steps, output, truncated },
    expected,
    agrees: !truncated && def.format(output as O) === def.format(expected),
  };
}
