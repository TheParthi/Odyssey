import { curated } from '@odyssey/provenance';
import { ExecutionSpine } from '../studios/sql/ExecutionSpine.js';
import { STUDIOS } from '../studios/registry.js';
import { StudioIcon } from './StudioIcon.js';
import './StudioIndex.css';

/**
 * The hero is the product's one real claim, shown rather than described: a spine with a stage
 * missing from it. The example is hand-written and says so — an illustration on the front page
 * that pretended to be a live run would break the thesis it is there to explain.
 */
const EXAMPLE = [
  { kind: 'shown' as const, label: 'FROM', rows: curated(22685, 'hand-written example') },
  {
    kind: 'refused' as const,
    label: 'WHERE',
    reason:
      'No plan node produced 22,685 rows, so this stage never existed as a separate step. PostgreSQL applied the condition while reading the table.',
  },
  { kind: 'shown' as const, label: 'result', rows: curated(2143, 'hand-written example') },
];

export function StudioIndex({ onOpen }: { onOpen: (id: string) => void }) {
  return (
    <div className="index">
      <div className="index__inner">
        <section className="index__hero">
          <h1 className="index__claim">
            Most tools draw the query you imagined.
            <br />
            This one draws the query the engine ran.
          </h1>
          <p className="index__sub u-measure">
            Odyssey shows each stage of execution with the evidence for it attached. Where the
            engine took a different route, it marks the gap instead of filling it in.
          </p>
          <div className="index__demo">
            <ExecutionSpine
              stages={EXAMPLE}
              caption="An illustration, written by hand — not a live run. Open the SQL studio to produce your own."
            />
          </div>
        </section>

        <section className="index__studios" aria-labelledby="studios-h">
          <h2 className="index__studios-h" id="studios-h">
            Studios
          </h2>
          <ul className="index__list">
            {STUDIOS.map((s) => (
              <li className="index__item" key={s.id} data-studio={s.accent} data-status={s.status}>
                <span className="index__item-icon" aria-hidden="true">
                  <StudioIcon studio={s.accent} size={20} />
                </span>
                <div className="index__item-text">
                  <h3 className="index__item-title">{s.title}</h3>
                  <p className="index__item-sum u-measure">{s.summary}</p>
                </div>
                {s.status === 'available' ? (
                  <button className="index__open" type="button" onClick={() => onOpen(s.id)}>
                    Open the {s.title} studio
                  </button>
                ) : (
                  <span className="index__planned">Not built yet</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
