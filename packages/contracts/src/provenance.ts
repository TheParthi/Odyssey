/**
 * The four provenance values, fixed by owner decision Q-2.
 *
 * Q-2 is load-bearing and easy to misread: **provenance describes the CLAIM, not the
 * mechanism.** A number computed in JavaScript is `real` when the claim it makes is
 * "the engine reported this"; a number read out of the engine is `derived` when the claim
 * it makes is "we reasoned this from what the engine reported".
 */
export type Provenance = 'real' | 'derived' | 'modelled' | 'curated';

/**
 * Every value a learner can see is wrapped. There is no untagged display path: the union is
 * discriminated so that reading `.value` without narrowing is a type error, which is what
 * makes "render an untagged number" unwritable rather than merely discouraged (ADR-0008).
 */
export type Tagged<T> =
  | {
      readonly provenance: 'real';
      readonly value: T;
      /** Engine identity, e.g. `pglite@0.6.1`. Required: a `real` claim names its witness. */
      readonly engine: string;
      /** ISO-8601. When the engine produced it. */
      readonly executedAt: string;
    }
  | {
      readonly provenance: 'derived';
      readonly value: T;
      /** What this was reasoned from, in learner-readable terms. */
      readonly derivedFrom: string;
      /** The plan node this reconciles with, when S4's refusal rule found one. */
      readonly reconciledWith?: string;
    }
  | {
      readonly provenance: 'modelled';
      readonly value: T;
      /** Why a model stands in here. Required: an unexplained model is a lie by omission. */
      readonly reason: string;
    }
  | {
      readonly provenance: 'curated';
      readonly value: T;
      /** Where the human-authored content came from. */
      readonly source: string;
      /** Reviewer identity, or null when not yet reviewed (Q-G9 release gate). */
      readonly reviewedBy: string | null;
    };
