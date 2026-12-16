/**
 * A planted bug: a small, deliberate edit to one of a problem's reference listings, of the kind a
 * learner really makes. `mutants.test.ts` applies each one and checks that the judge catches it.
 */
export interface Mutant {
  /** The problem's id in the registry. */
  readonly id: string;
  /** Which listing is edited. Default: the optimal one. */
  readonly listing?: 'optimal' | 'brute' | 'better';
  /**
   * The kind of mistake.
   * - `off-by-one`, `wrong-comparison`, `missing-edge-case`, `wrong-update`, `wrong-init`: the answer
   *   is wrong on some input; the judge must fail it and shrink the failing input.
   * - `wrong-complexity`: the answer is right but the work grows faster than the optimal solution's;
   *   the judge must pass it and the growth measurement must not call it optimal.
   */
  readonly bug: 'off-by-one' | 'wrong-comparison' | 'missing-edge-case' | 'wrong-update' | 'wrong-init' | 'wrong-complexity';
  /** One sentence: what the edit does, in a learner's terms. */
  readonly what: string;
  /** Exact text in the listing, occurring exactly once. */
  readonly from: string;
  /** What it becomes. */
  readonly to: string;
}
