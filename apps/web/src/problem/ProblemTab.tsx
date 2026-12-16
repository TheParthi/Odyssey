import { Button } from '@odyssey/ui';
import { PredictQuiz } from './PredictQuiz.js';
import { useTimedLock } from '../practice/timedLock.js';
import type { ProblemTabSpec } from './types.js';

/**
 * The Problem tab, in the order a learner needs it: statement, examples, constraints, hints,
 * then the predict quiz. Headings mark where each part starts; no card wraps every paragraph.
 * An example is its name, its real input and output in one block with a shared label column,
 * and its explanation as the caption under the block.
 */
export function ProblemTab({ spec, hintsShown, onRevealHint }: { spec: ProblemTabSpec; hintsShown: number; onRevealHint: () => void }) {
  const shown = Math.min(hintsShown, spec.hints.length);
  const { locked } = useTimedLock();
  return (
    <article className="pprob">
      <div className="pprob__lead">
        <div className="pprob__statement u-measure">{spec.statement}</div>
        {spec.meta !== undefined && <p className="pprob__note">{spec.meta}</p>}
      </div>

      {spec.examples.length > 0 && (
        <section className="pprob__section">
          <h3 className="pprob__h">Examples</h3>
          <ol className="pprob__examples">
            {spec.examples.map((ex, i) => (
              <li key={i} className="pex">
                <p className="pex__name">{ex.name ?? `Example ${String(i + 1)}`}</p>
                <dl className="pex__io">
                  <div className="pex__row">
                    <dt>Input</dt>
                    <dd className="pex__fields u-mono">
                      {ex.input.map(([k, v]) => (
                        <span key={k} className="pex__field">
                          <span className="pex__key">{k}</span>
                          {' = '}
                          <span className="pex__val">{v}</span>
                        </span>
                      ))}
                    </dd>
                  </div>
                  <div className="pex__row" data-out>
                    <dt>Output</dt>
                    <dd className="u-mono">{ex.output}</dd>
                  </div>
                </dl>
                {ex.explanation !== undefined && (
                  <p className="pex__why">
                    <span className="u-visually-hidden">Explanation: </span>
                    {ex.explanation}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}

      {spec.constraints.length > 0 && (
        <section className="pprob__section">
          <h3 className="pprob__h">Constraints</h3>
          <ul className="pprob__list">
            {spec.constraints.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </section>
      )}

      {spec.hints.length > 0 && !locked && (
        <section className="pprob__section">
          <h3 className="pprob__h">Hints</h3>
          {shown > 0 && (
            <ol className="pprob__hints">
              {spec.hints.slice(0, shown).map((h, i) => (
                <li key={i} className="u-measure">
                  {h}
                </li>
              ))}
            </ol>
          )}
          {shown < spec.hints.length ? (
            <Button variant="secondary" onClick={onRevealHint}>
              Show hint {shown + 1} of {spec.hints.length}
            </Button>
          ) : (
            <p className="pprob__note">All {spec.hints.length} hints are shown.</p>
          )}
        </section>
      )}

      {spec.quiz !== null && spec.quiz.inputs.length > 0 && (
        <div className="pprob__section">
          <PredictQuiz spec={spec.quiz} />
        </div>
      )}
    </article>
  );
}
