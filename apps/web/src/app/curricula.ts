import { lessonOrder, type Curriculum } from '@odyssey/contracts';
import type { AnyExercise } from '@odyssey/curriculum';
import { DSA_CURRICULUM } from '../content/dsa-curriculum.js';
import { ENG_CURRICULUM } from '../content/eng-curriculum.js';
import { LLD_CURRICULUM } from '../content/lld-curriculum.js';
import { PROG_CURRICULUM } from '../content/prog-curriculum.js';
import { SQL_CURRICULUM } from '../content/sql-curriculum.js';
import { SYS_CURRICULUM } from '../content/sysdesign-curriculum.js';

/**
 * Every curriculum, in one place, so the shell can report progress across studios without
 * importing six studio modules — which would pull six workspaces into the entry chunk and
 * undo the code splitting entirely.
 *
 * Curriculum modules carry no React, no engine and no workspace — but they are not free. All
 * six together are roughly **50 KiB gzip of lesson text**, so anything importing this module
 * must itself be lazily loaded. Measured on 2026-12-06: importing it from the eagerly-loaded
 * `Dashboard` took initial JS from 73.7 KiB to 125.8 KiB, which is every learner downloading
 * every lesson in order to see the front page. The dashboard is now code-split for that reason.
 */

export type AnyCurriculum = Curriculum<AnyExercise>;

export const CURRICULA: Readonly<Record<string, AnyCurriculum>> = {
  sql: SQL_CURRICULUM as AnyCurriculum,
  dsa: DSA_CURRICULUM as AnyCurriculum,
  programming: PROG_CURRICULUM as AnyCurriculum,
  engineering: ENG_CURRICULUM as AnyCurriculum,
  'system-design': SYS_CURRICULUM as AnyCurriculum,
  lld: LLD_CURRICULUM as AnyCurriculum,
};

export interface LessonRef {
  readonly id: string;
  readonly title: string;
  readonly exerciseIds: ReadonlyArray<string>;
}

/** The lessons of one studio, in order, with the exercise ids progress is measured against. */
export function lessonsOf(studioId: string): ReadonlyArray<LessonRef> {
  const curriculum = CURRICULA[studioId];
  if (curriculum === undefined) return [];
  return lessonOrder(curriculum).map(({ lesson }) => ({
    id: lesson.id,
    title: lesson.title,
    exerciseIds: lesson.exercises.map((e) => e.id),
  }));
}

/** Every lesson in the product, for the totals on the dashboard. */
export function allLessons(): ReadonlyArray<LessonRef & { studioId: string }> {
  return Object.keys(CURRICULA).flatMap((studioId) =>
    lessonsOf(studioId).map((l) => ({ ...l, studioId })),
  );
}
