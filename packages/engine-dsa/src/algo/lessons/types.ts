import type { SourceCredit } from '../types.js';

/**
 * A learning item of the Odyssey Sheet (a theory page rather than a problem). Odyssey teaches it
 * in its own words: a summary, the key points, one worked example and the usual pitfalls, and
 * links to the original page and to the bank problems that practise it.
 */
export interface Lesson {
  /** Stable id, e.g. 'lesson-basic-hashing'. */
  readonly id: string;
  readonly title: string;
  /** The sheet item's catalogue id(s), e.g. ['a019']. */
  readonly catalogueIds: ReadonlyArray<string>;
  /** Position in the Odyssey Sheet (1–495). */
  readonly sheetPosition: number;
  readonly source: SourceCredit;
  /** What the lesson is about and why it matters: two to four sentences. */
  readonly summary: string;
  /** The key ideas, each one sentence or two. At least three. */
  readonly points: ReadonlyArray<string>;
  /** One small worked example in Odyssey's own data. `body` may hold short code or a dry run. */
  readonly example: { readonly title: string; readonly body: string };
  /** Mistakes learners make with this topic. At least two. */
  readonly pitfalls: ReadonlyArray<string>;
  /** Ids of bank problems (AlgorithmDef ids) that practise this lesson. May be empty for pure orientation pages. */
  readonly related: ReadonlyArray<string>;
}
