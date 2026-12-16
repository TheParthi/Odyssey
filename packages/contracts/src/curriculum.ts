import type { Tagged } from './provenance.js';

/* -------------------------------------------------------------------------
 * Curriculum vocabulary.
 *
 * A studio owns its pedagogy, but the SHAPE of a curriculum is platform-level, so progress,
 * navigation and assessment work the same way everywhere (ADR-0006).
 *
 * The honesty rule applies here too: an exercise whose answer can only be known by running a
 * real engine must say so, and must not be graded by a lookup table pretending to be a result.
 * ---------------------------------------------------------------------- */

export interface ChoiceOption {
  readonly id: string;
  readonly label: string;
}

interface ExerciseBase {
  readonly id: string;
  readonly prompt: string;
  /** Revealed one at a time, in order. A hint narrows; it never gives the answer away. */
  readonly hints: ReadonlyArray<string>;
  /** Shown after the learner answers, right or wrong. This is the teaching, not the score. */
  readonly explanation: string;
}

/** One right option, and a specific reason each wrong option is wrong. */
export interface ChoiceExercise extends ExerciseBase {
  readonly kind: 'choice';
  readonly options: ReadonlyArray<ChoiceOption>;
  readonly correctId: string;
  readonly wrongFeedback: Readonly<Record<string, string>>;
}

/** Commit to a number before seeing the evidence. The expected value carries its provenance. */
export interface PredictExercise extends ExerciseBase {
  readonly kind: 'predict';
  readonly unit: string;
  readonly expected: Tagged<number>;
  /** Absolute tolerance. 0 means exact. */
  readonly tolerance: number;
}

/**
 * Write SQL that meets a goal.
 *
 * **Checking this needs a real engine**, and since ADR-0007 it has one. The check is not a
 * text comparison: `referenceSql` and the learner's query are BOTH executed against the same
 * real PostgreSQL over the same deterministic dataset, and their result sets are compared. A
 * learner who reaches the right rows by a different route passes, and should.
 *
 * `referenceSql` is required, not optional. An exercise that cannot be verified by execution
 * has no business claiming a learner got it right, so the type makes authoring one impossible.
 */
export interface WriteQueryExercise extends ExerciseBase {
  readonly kind: 'write-query';
  readonly goal: string;
  readonly starter?: string;
  readonly expectedColumns: ReadonlyArray<string>;
  readonly expectedRowCount: Tagged<number>;
  /** The query whose real result set defines "right". Executed, never trusted blind. */
  readonly referenceSql: string;
  /** True when the exercise is about ORDER BY and row order is part of the answer. */
  readonly ordered?: boolean;
  /**
   * Present only on an exercise that CHANGES data: the query that reads the state the change
   * should leave behind. The exercise is then marked on that state — reference statement and
   * learner statement each run from the same reset workspace, and the probe's two readings
   * are compared — rather than on what either statement returned. `expectedColumns` and
   * `expectedRowCount` then describe the probe's result.
   */
  readonly probeSql?: string;
}

/**
 * Explain something in your own words. Odyssey does not grade free text and does not pretend
 * to: it shows a model answer and the points that matter, and the learner marks their own.
 */
export interface ExplainExercise extends ExerciseBase {
  readonly kind: 'explain';
  readonly modelAnswer: string;
  readonly keyPoints: ReadonlyArray<string>;
}

export type Exercise =
  | ChoiceExercise
  | PredictExercise
  | WriteQueryExercise
  | ExplainExercise;

export type ExerciseKind = Exercise['kind'];

export interface LessonBlock {
  readonly kind: 'prose' | 'example' | 'caution';
  readonly body: string;
}

/**
 * Write a sequence of operations that reaches a goal state.
 *
 * The data-structure sibling of `WriteQueryExercise`, and deliberately **not** a member of the
 * `Exercise` union (ADR-0015 decision 5): adding it there would force every exhaustive `switch`
 * in SQL Studio to carry a branch it can never reach, which `Q-G10` forbids. A studio that needs
 * this kind declares its own union and parameterises `Lesson`.
 *
 * Marked the same way `WriteQueryExercise` is, for the same reason: `referenceOps` and the
 * learner's own operations are **both executed** against the same engine from the same starting
 * state, and the resulting structures are compared. A learner who arrives at the right structure
 * by a different route passes.
 */
export interface WriteOperationsExercise extends ExerciseBase {
  readonly kind: 'write-operations';
  readonly goal: string;
  /** Which structure the operations run against, e.g. `bst`. */
  readonly structure: string;
  /** The state the learner starts from, as an operation sequence. */
  readonly setup: ReadonlyArray<string>;
  readonly starter?: string;
  /** The operations whose real resulting structure defines "right". Executed, never trusted. */
  readonly referenceOps: ReadonlyArray<string>;
  /** A measured counter the answer must also match, when the exercise is about cost. */
  readonly expectedCounter?: { readonly name: string; readonly value: Tagged<number> };
}

/**
 * Write a program that passes a set of cases.
 *
 * A sibling of `WriteQueryExercise` and `WriteOperationsExercise`, and not a member of the
 * shared `Exercise` union for the same reason (ADR-0015 decision 5).
 *
 * `cases` is why this works at all. There are unboundedly many correct programs for any task,
 * so `AC-MVP-06`'s rule — mark by executing, never by matching text — is not a nicety here but
 * the only method available. More than one case is required by convention rather than by the
 * type, because a single case is a target to hard-code against rather than a problem to solve.
 */
export interface WriteProgramExercise extends ExerciseBase {
  readonly kind: 'write-program';
  readonly goal: string;
  readonly starter?: string;
  /** Opaque to the platform: the studio's engine defines a case's shape and runs it. */
  readonly cases: ReadonlyArray<unknown>;
  /** Shown when the learner asks, after at least one real attempt. */
  readonly referenceSolution?: string;
}

/**
 * A lesson, generic in the exercise shapes its studio uses.
 *
 * The default is the shared `Exercise` union, so every existing call site is unchanged. A studio
 * with a domain-specific exercise kind writes `Lesson<Exercise | MyKind>` (ADR-0015 decision 5).
 */
export interface Lesson<E = Exercise> {
  readonly id: string;
  readonly title: string;
  /** One sentence: what the learner will be able to do afterwards. */
  readonly objective: string;
  readonly blocks: ReadonlyArray<LessonBlock>;
  readonly exercises: ReadonlyArray<E>;
  /** The program the lesson starts the learner with, if any. */
  readonly starter?: string;
  readonly provenance: Extract<Tagged<unknown>, { provenance: 'curated' }>;
}

export interface Unit<E = Exercise> {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly lessons: ReadonlyArray<Lesson<E>>;
}

export interface Curriculum<E = Exercise> {
  readonly studioId: string;
  readonly title: string;
  readonly units: ReadonlyArray<Unit<E>>;
}

/** Flat, ordered walk of a curriculum — what "next lesson" means. */
export function lessonOrder<E>(
  c: Curriculum<E>,
): ReadonlyArray<{ unit: Unit<E>; lesson: Lesson<E> }> {
  return c.units.flatMap((unit) => unit.lessons.map((lesson) => ({ unit, lesson })));
}
