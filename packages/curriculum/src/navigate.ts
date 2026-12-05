import type { Curriculum, Exercise, Lesson, Unit } from '@odyssey/contracts';
import { lessonOrder } from '@odyssey/contracts';
import { isAutoCheckable } from './check.js';

export function lessonAt(c: Curriculum, lessonId: string): { unit: Unit; lesson: Lesson } | null {
  return lessonOrder(c).find((x) => x.lesson.id === lessonId) ?? null;
}

export function nextLesson(c: Curriculum, lessonId: string): Lesson | null {
  const order = lessonOrder(c);
  const i = order.findIndex((x) => x.lesson.id === lessonId);
  return i >= 0 ? (order[i + 1]?.lesson ?? null) : null;
}

export function previousLesson(c: Curriculum, lessonId: string): Lesson | null {
  const order = lessonOrder(c);
  const i = order.findIndex((x) => x.lesson.id === lessonId);
  return i > 0 ? (order[i - 1]?.lesson ?? null) : null;
}

/**
 * The exercises a lesson needs settled before it counts as done.
 *
 * An exercise Odyssey cannot mark by itself still counts — once the learner has engaged with
 * it. What is NOT allowed is quietly treating an unmarkable exercise as passed.
 */
export function requiredExerciseIds(lesson: Lesson): ReadonlyArray<string> {
  return lesson.exercises.map((e: Exercise) => e.id);
}

export { isAutoCheckable };
