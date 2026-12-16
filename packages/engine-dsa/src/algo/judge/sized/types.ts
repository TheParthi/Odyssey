/**
 * A sized input: builds a problem's PARSED input at a chosen size n, past the problem's own
 * limits (which are small so traces stay watchable). Used only to measure growth, never to judge
 * or trace: nothing built here is shown to a learner as a test, and the growth report says when
 * these sizes were used.
 *
 * `make` must build a valid input for the problem (the same shape and rules `def.parse` would
 * produce and accept, only larger). `sizes` are the n to measure at; the default is
 * DEFAULT_SIZES. Keep n where the optimal listing stays well inside the growth budget.
 */
export interface SizedInput {
  readonly id: string;
  readonly sizes?: ReadonlyArray<number>;
  readonly make: (rand: () => number, n: number) => unknown;
}

export const DEFAULT_SIZES: ReadonlyArray<number> = [8, 16, 32, 64, 128, 256];
