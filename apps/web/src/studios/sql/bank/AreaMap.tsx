import { SQL_PROBLEMS } from '@odyssey/engine-sql';
import { SQL_AREAS } from '../../../content/sql-areas.js';
import { SQL_CURRICULUM } from '../../../content/sql-curriculum.js';
import { routeIdOf } from './status.js';

const LESSON_TITLE = new Map(SQL_CURRICULUM.units.flatMap((u) => u.lessons.map((l) => [l.id, l.title] as const)));

/**
 * The fourteen curriculum areas of the brief, each with the lessons that teach it, the problems
 * filed under it and — where something is missing — the gap, stated plainly.
 */
export function AreaMap({ onOpen, onLesson }: { onOpen: (catalogueId: string) => void; onLesson: (lessonId: string) => void }) {
  return (
    <details className="sbank-map">
      <summary className="sbank-map__summary">
        <span>
          Curriculum map<span className="sbank-map__what">: the 14 first-release areas, their lessons and problems</span>
        </span>
      </summary>
      <ol className="sbank-map__list">
        {SQL_AREAS.map((a) => {
          const problems = SQL_PROBLEMS.filter((p) => p.area === a.n);
          return (
            <li key={a.n} className="sbank-map__area" data-gap={a.gap === null ? undefined : ''}>
              <h3 className="sbank-h4">
                {a.n}. {a.title}
              </h3>
              <ul className="sbank-list">
                {a.objectives.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
              <p className="sbank-note">
                <strong>Shows competency when:</strong> {a.competency}
              </p>
              <p className="sbank-note">
                <strong>Watch for:</strong> {a.mistakes.join(' ')}
              </p>
              {a.prerequisites.length > 0 && <p className="sbank-note">Builds on area{a.prerequisites.length === 1 ? '' : 's'} {a.prerequisites.join(', ')}.</p>}
              <div className="sbank-map__links">
                {a.lessons.map((id) => (
                  <button key={id} type="button" className="bprob__link" onClick={() => onLesson(id)}>
                    Lesson: {LESSON_TITLE.get(id) ?? id}
                  </button>
                ))}
                {problems.map((p) => (
                  <button key={p.id} type="button" className="bprob__link" onClick={() => onOpen(routeIdOf(p))}>
                    Problem: {p.title}
                  </button>
                ))}
              </div>
              {a.gap !== null && <p className="sbank-note sbank-map__gap">Not yet built: {a.gap}</p>}
            </li>
          );
        })}
      </ol>
    </details>
  );
}
