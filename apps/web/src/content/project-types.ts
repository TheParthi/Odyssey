import type { Tagged } from '@odyssey/contracts';
import type { HttpCase } from '@odyssey/engine-http';
import type { TestCase } from '@odyssey/engine-prog';
import { curated } from '@odyssey/provenance';

/**
 * The shapes the Project Engineering Lab is built out of, in one module.
 *
 * They live apart from the projects themselves because each project is now its own file —
 * three implemented projects in one 1,400-line module was a file nobody would read twice — and
 * because a project file importing its types from a module that imports the project back is a
 * cycle waiting to bite. Types only here, plus the one shared provenance value.
 */

export const AUTHOR = curated(null, 'docs/content/projects', null) as Extract<
  Tagged<null>,
  { provenance: 'curated' }
>;

export type PartStatus = 'implemented' | 'not-implementable';

export interface ProjectPart {
  readonly n: number;
  readonly title: string;
  readonly body: string;
  readonly status: PartStatus;
  /** Why, when a part cannot be delivered. Required so nothing is quietly skipped. */
  readonly absent?: string;
}

/**
 * A piece of work the learner does, and the engine that marks it.
 *
 * The three shapes are not interchangeable and are deliberately not flattened into one: a SQL
 * milestone is marked by comparing two real result sets, an Ody milestone by running cases
 * against the interpreter, an HTTP milestone by holding a handler to HTTP's rules. A single
 * `cases: unknown[]` would have let a project claim a kind of marking it does not get.
 */
export type Work =
  | {
      readonly engine: 'ody';
      readonly starter: string;
      readonly cases: ReadonlyArray<TestCase>;
    }
  | {
      readonly engine: 'sql';
      readonly starter: string;
      /**
       * The query whose result set defines the answer. Run against the same engine and the same
       * dataset as the learner's, never trusted blind — see `verifyWriteQuery`.
       */
      readonly reference: string;
      /** Columns the answer must contain. An extra helper column is not a failure. */
      readonly expectColumns: ReadonlyArray<string>;
      /** True when the milestone is about ordering and row order is part of the answer. */
      readonly ordered?: boolean;
    }
  | {
      readonly engine: 'http';
      readonly starter: string;
      readonly cases: ReadonlyArray<HttpCase>;
    };

export type EngineKind = Work['engine'];

export type Milestone = {
  readonly id: string;
  readonly title: string;
  /** What this slice must do. Vertical: it works end to end on its own. */
  readonly goal: string;
  readonly hints: ReadonlyArray<string>;
} & Work;

export interface DecisionPrompt {
  readonly id: string;
  readonly at: string;
  readonly question: string;
  readonly options: ReadonlyArray<string>;
  /**
   * What the change request in part 9 does to each choice. The journal's whole value is that
   * the consequence is revealed **later**, against a decision already recorded.
   */
  readonly consequence: Readonly<Record<string, string>>;
}

export interface Project {
  readonly id: string;
  readonly number: number;
  readonly title: string;
  readonly summary: string;
  readonly dependsOn: string;
  readonly provenance: Extract<Tagged<unknown>, { provenance: 'curated' }>;
  /** Which engine marks this project's work. One per project, throughout. */
  readonly engine: EngineKind;
  /** The dataset a SQL project runs against. Absent for the others. */
  readonly datasetId?: string;
  readonly parts: ReadonlyArray<ProjectPart>;
  readonly milestones: ReadonlyArray<Milestone>;
  readonly decisions: ReadonlyArray<DecisionPrompt>;
  /** Part 8: a defect with a realistic symptom, for the learner to diagnose. */
  readonly defect: {
    readonly symptom: string;
    readonly hints: ReadonlyArray<string>;
    readonly explanation: string;
  } & Work;
  /** Part 9: the change request, chosen to interact with the recorded decisions. */
  readonly change: {
    readonly request: string;
    readonly hints: ReadonlyArray<string>;
  } & Work;
  readonly review: ReadonlyArray<string>;
}

/** A candidate project that is not implemented, with the reason it is not. */
export interface PlannedProject {
  readonly number: number;
  readonly title: string;
  readonly dependsOn: string;
  readonly why: string;
}
