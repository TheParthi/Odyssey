import type {
  Attempt,
  ExerciseProgress,
  LessonProgress,
  Progress,
  ProgressEvent,
} from './types.js';
import { PROGRESS_VERSION } from './types.js';

const emptyExercise = (exerciseId: string): ExerciseProgress => ({
  exerciseId,
  attempts: [],
  prediction: null,
  hintsRevealed: 0,
  settled: false,
});

function withLesson(
  progress: Progress,
  lessonId: string,
  at: string,
  change: (l: LessonProgress) => LessonProgress,
): Progress {
  const existing =
    progress.lessons[lessonId] ??
    ({
      lessonId,
      firstOpenedAt: at,
      lastOpenedAt: at,
      firstExecutedAt: null,
      exercises: {},
    } satisfies LessonProgress);
  return {
    version: PROGRESS_VERSION,
    lessons: { ...progress.lessons, [lessonId]: change(existing) },
  };
}

function withExercise(
  lesson: LessonProgress,
  exerciseId: string,
  change: (e: ExerciseProgress) => ExerciseProgress,
): LessonProgress {
  const existing = lesson.exercises[exerciseId] ?? emptyExercise(exerciseId);
  return { ...lesson, exercises: { ...lesson.exercises, [exerciseId]: change(existing) } };
}

/** Pure. Every change to a learner's history goes through here, so it is testable in isolation. */
export function reduce(progress: Progress, event: ProgressEvent): Progress {
  switch (event.type) {
    case 'lesson-opened':
      return withLesson(progress, event.lessonId, event.at, (l) => ({
        ...l,
        lastOpenedAt: event.at,
      }));

    case 'attempt':
      return withLesson(progress, event.lessonId, event.at, (l) =>
        withExercise(l, event.exerciseId, (e) => {
          const attempt: Attempt = { at: event.at, result: event.result };
          return {
            ...e,
            attempts: [...e.attempts, attempt],
            // An attempt settles an exercise only when Odyssey actually verified it.
            settled: e.settled || event.result === 'correct',
          };
        }),
      );

    case 'query-executed':
      return withLesson(progress, event.lessonId, event.at, (l) => ({
        ...l,
        // FIRST, not latest: what a prediction has to be earlier than.
        firstExecutedAt: l.firstExecutedAt ?? event.at,
      }));

    case 'prediction-locked':
      return withLesson(progress, event.lessonId, event.at, (l) =>
        withExercise(l, event.exerciseId, (e) =>
          // IRREVERSIBLE. A second lock is not an error and not an update: it is ignored, so
          // no code path anywhere can change a prediction after the fact.
          e.prediction !== null
            ? e
            : {
                ...e,
                prediction: {
                  value: event.value,
                  at: event.at,
                  afterExecution: event.afterExecution,
                },
              },
        ),
      );

    case 'hint-revealed':
      return withLesson(progress, event.lessonId, event.at, (l) =>
        withExercise(l, event.exerciseId, (e) => ({ ...e, hintsRevealed: e.hintsRevealed + 1 })),
      );

    case 'self-marked':
      return withLesson(progress, event.lessonId, event.at, (l) =>
        withExercise(l, event.exerciseId, (e) => ({
          ...e,
          attempts: [...e.attempts, { at: event.at, result: 'self-marked' }],
          settled: true,
        })),
      );
  }
}

export type LessonStatus = 'not-started' | 'in-progress' | 'complete';

export interface Completion {
  readonly settled: number;
  readonly total: number;
  /** Settled because Odyssey verified it, as opposed to because the learner said so. */
  readonly verified: number;
}

export function lessonCompletion(
  progress: Progress,
  lessonId: string,
  exerciseIds: ReadonlyArray<string>,
): Completion {
  const lesson = progress.lessons[lessonId];
  if (lesson === undefined) return { settled: 0, total: exerciseIds.length, verified: 0 };
  let settled = 0;
  let verified = 0;
  for (const id of exerciseIds) {
    const e = lesson.exercises[id];
    if (e === undefined || !e.settled) continue;
    settled++;
    if (e.attempts.some((a) => a.result === 'correct')) verified++;
  }
  return { settled, total: exerciseIds.length, verified };
}

export function lessonStatus(
  progress: Progress,
  lessonId: string,
  exerciseIds: ReadonlyArray<string>,
): LessonStatus {
  const lesson = progress.lessons[lessonId];
  if (lesson === undefined) return 'not-started';
  const c = lessonCompletion(progress, lessonId, exerciseIds);
  if (c.total > 0 && c.settled === c.total) return 'complete';
  return 'in-progress';
}

export function studioCompletion(
  progress: Progress,
  lessons: ReadonlyArray<{ id: string; exerciseIds: ReadonlyArray<string> }>,
): Completion {
  return lessons.reduce<Completion>(
    (acc, l) => {
      const c = lessonCompletion(progress, l.id, l.exerciseIds);
      return {
        settled: acc.settled + c.settled,
        total: acc.total + c.total,
        verified: acc.verified + c.verified,
      };
    },
    { settled: 0, total: 0, verified: 0 },
  );
}

export interface HistoryEntry {
  readonly at: string;
  readonly lessonId: string;
  readonly exerciseId: string;
  readonly result: Attempt['result'];
}

/** The learner's own record, newest first. Every attempt, including the wrong ones. */
export function history(progress: Progress): ReadonlyArray<HistoryEntry> {
  const out: HistoryEntry[] = [];
  for (const lesson of Object.values(progress.lessons)) {
    for (const ex of Object.values(lesson.exercises)) {
      for (const a of ex.attempts) {
        out.push({
          at: a.at,
          lessonId: lesson.lessonId,
          exerciseId: ex.exerciseId,
          result: a.result,
        });
      }
    }
  }
  return out.sort((a, b) => b.at.localeCompare(a.at));
}
