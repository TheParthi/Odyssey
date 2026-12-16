import type { Lesson, WriteQueryExercise } from '@odyssey/contracts';
import type { WriteQueryVerdict } from '@odyssey/engine-sql';
import type { Progress } from '@odyssey/progress';
import { Button } from '@odyssey/ui';
import { ReviewNote } from '../../learning/ReviewNote.js';
import { RichText } from '../../learning/RichText.js';
import { ExerciseCard } from './ExerciseCard.js';
import './LessonPanel.css';
import '../../learning/reading.css';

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
  part = 'all',
  hintsLocked = false,
  onShowTable,
  tables = [],
  editing = null,
  onOpenInEditor,
}: {
  /** The query exercise the page's editor currently holds, with its text. */
  editing?: { id: string; sql: string } | null;
  onOpenInEditor: (exercise: WriteQueryExercise) => void;
  /**
   * Which half to draw. The studio's left tabs split the lesson: "task" is what to do now (the
   * objective, the tables, the exercises); "lesson" is the reading. "all" is both, in order.
   */
  part?: 'task' | 'lesson' | 'all';
  /** A timed session hides hints until it ends. */
  hintsLocked?: boolean;
  /** "Tables used" chips open the schema drawer at that table. */
  onShowTable?: (table: string) => void;
  tables?: ReadonlyArray<string>;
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
  const lessonProgress = progress.lessons[lesson.id];

  const task = (
    <>
      <section className="lesson__task" aria-labelledby={`task-${lesson.id}`}>
        <h2 className="lesson__task-h" id={`task-${lesson.id}`}>
          Your task
        </h2>
        <p className="lesson__task-goal u-measure">{lesson.objective}</p>
        {tables.length > 0 && (
          <div className="lesson__tables">
            <span className="lesson__tables-label">Tables</span>
            <ul className="lesson__chips">
              {tables.map((t) => (
                <li key={t}>
                  <button type="button" className="lesson__chip u-mono" onClick={() => onShowTable?.(t)} aria-label={`Show the ${t} table`}>
                    {t}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="lesson__exercises" aria-label="Exercises">
        <h2 className="lesson__ex-h">Practice</h2>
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
            hintsLocked={hintsLocked}
            editorText={editing?.id === e.id ? editing.sql : null}
            onOpenInEditor={onOpenInEditor}
          />
        ))}
      </section>

      {/* G-E: an unreviewed lesson admits it on the page the learner is on, so the authorship
          line is on the Task tab as well as under the reading. */}
      {part === 'task' && <ReviewNote of={lesson.provenance} className="lesson__prov" />}
      {nextTitle !== null && (
        <div className="lesson__next">
          <Button variant="primary" onClick={onNext}>
            Next: {nextTitle}
          </Button>
        </div>
      )}
    </>
  );

  const reading = (
    <>
      {lesson.blocks.map((b, i) => (
        <p className="lesson__block u-measure" data-kind={b.kind} key={i}>
          <RichText>{b.body}</RichText>
        </p>
      ))}
      <ReviewNote of={lesson.provenance} className="lesson__prov" />
    </>
  );

  return (
    <article className="lesson" data-part={part}>
      <p className="lesson__unit">{unitTitle}</p>
      {part !== 'task' && <h2 className="lesson__title">{lesson.title}</h2>}
      {part === 'all' && <p className="lesson__objective u-measure">{lesson.objective}</p>}
      {part === 'all' ? (
        <>
          {reading}
          {task}
        </>
      ) : part === 'task' ? (
        task
      ) : (
        reading
      )}
    </article>
  );
}
