/**
 * The shapes a data structure execution produces.
 *
 * ADR-0015 decision 1: a counter here is **not** an assertion. Every counter is incremented at
 * the site that does the work — the comparison site increments `comparisons`, the assignment
 * site increments `writes` — so a count is a residue of the execution rather than a claim about
 * it. Nothing in this package is allowed to set a counter to a number it did not reach by
 * counting.
 */

/** What the work cost, counted where the work happened. */
export interface Counters {
  /** Two element values were compared against each other. */
  readonly comparisons: number;
  /** A slot or field was read. */
  readonly reads: number;
  /** A slot or field was assigned. */
  readonly writes: number;
  /** An element was shifted from one index to another. */
  readonly moves: number;
  /** Backing storage was allocated, e.g. a dynamic array growing its capacity. */
  readonly allocations: number;
  /** A pointer between nodes was written. */
  readonly links: number;
}

export const ZERO_COUNTERS: Counters = {
  comparisons: 0,
  reads: 0,
  writes: 0,
  moves: 0,
  allocations: 0,
  links: 0,
};

export const COUNTER_NAMES = [
  'comparisons',
  'reads',
  'writes',
  'moves',
  'allocations',
  'links',
] as const satisfies ReadonlyArray<keyof Counters>;

/**
 * One structural rule the structure must satisfy at all times.
 *
 * ADR-0015 decision 3, half two: this is the corroborator DSA has and SQL does not. It is what
 * makes a *silent wrong* visible — an operation that was accepted and quietly corrupted the
 * structure is named here rather than drawn as though nothing happened.
 */
export interface InvariantResult {
  readonly name: string;
  readonly holds: boolean;
  /** Learner-readable. On a break this says what was found, not just that something broke. */
  readonly detail: string;
}

export interface ArrayCell {
  readonly index: number;
  readonly value: number | null;
}

export interface ListNode {
  readonly id: number;
  readonly value: number;
  readonly next: number | null;
}

export interface TreeNode {
  readonly id: number;
  readonly value: number;
  readonly left: number | null;
  readonly right: number | null;
}

/**
 * What the structure looked like after a step.
 *
 * Deliberately contains **no coordinates**. The engine has no opinion about pixels, and drawing
 * positions are `derived` in the interface rather than `real` here (ADR-0015 decision 1) —
 * x/y is the easiest place in the whole product to fabricate a measurement.
 */
export type Snapshot =
  | {
      readonly kind: 'array';
      readonly cells: ReadonlyArray<ArrayCell>;
      readonly length: number;
      readonly capacity: number;
      /** Indices the step touched. Empty is meaningful: a step that touched nothing. */
      readonly cursor: ReadonlyArray<number>;
      /** A half-open index window a search has narrowed to, when one applies. */
      readonly window?: { readonly lo: number; readonly hi: number };
    }
  | {
      readonly kind: 'list';
      readonly nodes: ReadonlyArray<ListNode>;
      readonly head: number | null;
      readonly cursor: ReadonlyArray<number>;
    }
  | {
      readonly kind: 'tree';
      readonly nodes: ReadonlyArray<TreeNode>;
      readonly root: number | null;
      readonly cursor: ReadonlyArray<number>;
    };

export type StructureId = Snapshot['kind'];

/** Everything true after one step. This whole object is what the engine mints as `real`. */
export interface Frame {
  readonly snapshot: Snapshot;
  /** Cumulative, from the start of the program. */
  readonly counters: Counters;
  /** Checked after every step, never assumed. */
  readonly invariants: ReadonlyArray<InvariantResult>;
}

/** What a program answered, where it answers anything. */
export interface DsaOutcome {
  /** The last operation's answer: a found index, a boolean, a height. */
  readonly answer: number | boolean | null;
  /** Learner-readable account of what the program did overall. */
  readonly note: string;
  readonly finalCounters: Counters;
  /** True when every invariant held after every step. */
  readonly intact: boolean;
}

export const ENGINE_ID = 'dsa-ref@1';
/** Named in the interface so a learner knows what witnessed a `real` claim. */
export const ENGINE_LABEL = 'dsa-ref@1 reported this';
