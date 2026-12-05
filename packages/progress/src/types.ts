/** Why an attempt ended the way it did. Mirrors the curriculum's honest outcomes. */
export type AttemptResult = 'correct' | 'incorrect' | 'needs-engine' | 'self-marked';

export interface Attempt {
  readonly at: string;
  readonly result: AttemptResult;
}

/**
 * A LOCKED PREDICTION — `Q-G3`, and `docs/phase0.5/08-ux-and-interaction.md` §8, which calls
 * this interaction load-bearing: without it, L2 predictive competency is unmeasurable, because
 * a learner can always run the query first and then "predict" the answer they just saw.
 *
 * `afterExecution` is the honest half. Odyssey cannot stop someone running a query in the
 * editor before locking, so instead it RECORDS that they did, and a prediction locked after
 * execution is never counted as predictive evidence. The alternative — pretending — is the one
 * thing this product may not do.
 */
export interface Prediction {
  readonly value: number;
  readonly at: string;
  readonly afterExecution: boolean;
}

export interface ExerciseProgress {
  readonly exerciseId: string;
  readonly attempts: ReadonlyArray<Attempt>;
  /**
   * The learner's locked prediction, or `null` while it is still changeable. Once this is set
   * the reducer never replaces it: that is what "locked" means, and it is enforced here rather
   * than in a disabled input, so it holds without the UI.
   */
  readonly prediction: Prediction | null;
  /** Hints revealed, so a learner who came back does not lose them. */
  readonly hintsRevealed: number;
  /**
   * `settled` means the learner is done with this exercise. For an auto-checkable exercise
   * that means a correct attempt. For one Odyssey cannot mark, it means the learner said so.
   * The distinction survives in `attempts`, so a self-marked exercise is never reported as if
   * Odyssey had verified it.
   */
  readonly settled: boolean;
}

export interface LessonProgress {
  readonly lessonId: string;
  readonly firstOpenedAt: string;
  readonly lastOpenedAt: string;
  /**
   * When the engine first produced a result in this lesson, or `null` if it never has.
   *
   * Recorded because `Q-G3` needs it to survive a reload: a learner who runs the query, reloads
   * and then locks a "prediction" would otherwise be credited with one.
   */
  readonly firstExecutedAt: string | null;
  readonly exercises: Readonly<Record<string, ExerciseProgress>>;
}

export interface Progress {
  readonly version: number;
  readonly lessons: Readonly<Record<string, LessonProgress>>;
}

export const PROGRESS_VERSION = 1;

export const EMPTY_PROGRESS: Progress = { version: PROGRESS_VERSION, lessons: {} };

export type ProgressEvent =
  | { readonly type: 'lesson-opened'; readonly lessonId: string; readonly at: string }
  | {
      readonly type: 'attempt';
      readonly lessonId: string;
      readonly exerciseId: string;
      readonly result: AttemptResult;
      readonly at: string;
    }
  | {
      readonly type: 'hint-revealed';
      readonly lessonId: string;
      readonly exerciseId: string;
      readonly at: string;
    }
  | {
      readonly type: 'query-executed';
      readonly lessonId: string;
      readonly at: string;
    }
  | {
      readonly type: 'prediction-locked';
      readonly lessonId: string;
      readonly exerciseId: string;
      readonly value: number;
      /** Had the engine already produced a result in this lesson when the lock happened? */
      readonly afterExecution: boolean;
      readonly at: string;
    }
  | {
      readonly type: 'self-marked';
      readonly lessonId: string;
      readonly exerciseId: string;
      readonly at: string;
    };
