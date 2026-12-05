import type { Curriculum } from '@odyssey/contracts';
import { requiredExerciseIds } from '@odyssey/curriculum';
import { lessonCompletion, lessonStatus, type Progress } from '@odyssey/progress';
import { Dialog } from '@odyssey/ui';
import './CurriculumOutline.css';

/** The learning path, with the learner's real position in it. */
export function CurriculumOutline({
  open,
  curriculum,
  progress,
  currentLessonId,
  onPick,
  onClose,
}: {
  open: boolean;
  curriculum: Curriculum;
  progress: Progress;
  currentLessonId: string;
  onPick: (lessonId: string) => void;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} title={`${curriculum.title} curriculum`} onClose={onClose}>
      {curriculum.units.map((unit) => (
        <section className="outline__unit" key={unit.id}>
          <h3 className="outline__unit-title">{unit.title}</h3>
          <p className="outline__unit-sum u-measure">{unit.summary}</p>
          <ul className="outline__list">
            {unit.lessons.map((lesson) => {
              const ids = requiredExerciseIds(lesson);
              const status = lessonStatus(progress, lesson.id, ids);
              const c = lessonCompletion(progress, lesson.id, ids);
              return (
                <li key={lesson.id}>
                  <button
                    className="outline__item"
                    type="button"
                    data-status={status}
                    aria-current={lesson.id === currentLessonId ? 'true' : undefined}
                    onClick={() => {
                      onPick(lesson.id);
                      onClose();
                    }}
                  >
                    <span className="outline__dot" aria-hidden="true" />
                    <span className="outline__name">{lesson.title}</span>
                    <span className="outline__count u-mono">
                      {c.settled}/{c.total}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <p className="outline__note u-measure">
        A lesson counts as done when every exercise is settled. Exercises Odyssey verified are
        counted separately from ones you marked yourself — it does not claim to have checked
        what it could not check.
      </p>
    </Dialog>
  );
}
