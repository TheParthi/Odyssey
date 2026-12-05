import type { Lesson, WriteQueryExercise } from '@odyssey/contracts';
import { label } from '@odyssey/provenance';
import type { WriteQueryVerdict } from '@odyssey/engine-sql';
import type { Progress } from '@odyssey/progress';
import { Button } from '@odyssey/ui';
import { ExerciseCard } from './ExerciseCard.js';
import './LessonPanel.css';

/**
 * Learning content presentation. Measure is capped by the token, and the authorship line is
 * part of the content, not a footnote: gate G-E makes human review mandatory before a lesson may
 * be called reviewed, so an unreviewed lesson admits it on the page. The D-3 decision of
 * 2026-12-05 kept that requirement and deferred only the study of whether review WORKS.
 */
export function LessonPanel({
  lesson,
  unitTitle,
  progress,
  onAttempt,
  onHint,
  onSelfMark,
  onLockPrediction,
  engineHasRun,
  onNext,
  nextTitle,
  onVerify,
  verdicts,
}: {
  lesson: Lesson;
  unitTitle: string;
  progress: Progress;
  onAttempt: (exerciseId: string, result: 'correct' | 'incorrect' | 'needs-engine') => void;
  onHint: (exerciseId: string) => void;
  onSelfMark: (exerciseId: string) => void;
  onLockPrediction: (exerciseId: string, value: number) => void;
  /** True once the engine has produced a result in THIS lesson. See Q-G3. */
  engineHasRun: boolean;
  onNext: () => void;
  nextTitle: string | null;
  onVerify: (exercise: WriteQueryExercise, sql: string) => void;
  verdicts: Readonly<Record<string, WriteQueryVerdict>>;
}) {
  const prov = label(lesson.provenance);
  const lessonProgress = progress.lessons[lesson.id];

  return (
    <article className="lesson">
      <p className="lesson__unit">{unitTitle}</p>
      <h2 className="lesson__title">{lesson.title}</h2>
      <p className="lesson__objective u-measure">{lesson.objective}</p>

      {lesson.blocks.map((b, i) => (
        <p className="lesson__block u-measure" data-kind={b.kind} key={i}>
          {b.body}
        </p>
      ))}

      <section className="lesson__exercises" aria-label="Exercises">
        <h3 className="lesson__ex-h">Practice</h3>
        {lesson.exercises.map((e, i) => (
          <ExerciseCard
            key={e.id}
            exercise={e}
            index={i}
            progress={lessonProgress?.exercises[e.id]}
            onAttempt={(result) => onAttempt(e.id, result)}
            onHint={() => onHint(e.id)}
            onSelfMark={() => onSelfMark(e.id)}
            onLockPrediction={(value) => onLockPrediction(e.id, value)}
            engineHasRun={engineHasRun}
            onVerify={onVerify}
            verdict={verdicts[e.id]}
          />
        ))}
      </section>

      {nextTitle !== null && (
        <div className="lesson__next">
          <Button variant="primary" onClick={onNext}>
            Next: {nextTitle}
          </Button>
        </div>
      )}

      <p className="lesson__prov">{prov.attribution}</p>
    </article>
  );
}
