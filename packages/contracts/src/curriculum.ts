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

export interface Lesson {
  readonly id: string;
  readonly title: string;
  /** One sentence: what the learner will be able to do afterwards. */
  readonly objective: string;
  readonly blocks: ReadonlyArray<LessonBlock>;
  readonly exercises: ReadonlyArray<Exercise>;
  /** The query the lesson starts the learner with, if any. */
  readonly starter?: string;
  readonly provenance: Extract<Tagged<unknown>, { provenance: 'curated' }>;
}

export interface Unit {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly lessons: ReadonlyArray<Lesson>;
}

export interface Curriculum {
  readonly studioId: string;
  readonly title: string;
  readonly units: ReadonlyArray<Unit>;
}

/** Flat, ordered walk of a curriculum — what "next lesson" means. */
export function lessonOrder(c: Curriculum): ReadonlyArray<{ unit: Unit; lesson: Lesson }> {
  return c.units.flatMap((unit) => unit.lessons.map((lesson) => ({ unit, lesson })));
}
