import { Button, ProvenanceMark, StateMessage } from '@odyssey/ui';
import { useId, useMemo, useState } from 'react';
import type { QuizSpec } from './types.js';

export const normalise = (s: string) => s.trim().replace(/\s+/g, ' ');

type Computed = { ok: true; value: string } | { ok: false; message: string };

/**
 * "Now your turn": predict what the code returns for an input the page has not shown.
 * The correct answer is COMPUTED by the supplied function, in the page, when the learner checks;
 * it is never typed into the content.
 */
export function PredictQuiz({ spec }: { spec: QuizSpec }) {
  const ids = useId();
  const [i, setI] = useState(0);
  const [guess, setGuess] = useState('');
  const [checked, setChecked] = useState(false);
  const raw = spec.inputs[i % Math.max(1, spec.inputs.length)];

  const computed = useMemo<Computed | null>(() => {
    if (raw === undefined) return null;
    try {
      return { ok: true, value: spec.answer(raw) };
    } catch (e) {
      return { ok: false, message: e instanceof Error ? e.message : String(e) };
    }
  }, [raw, spec]);

  if (raw === undefined || computed === null) return null;
  if (!computed.ok) {
    return (
      <StateMessage kind="fault" heading="The quiz is unavailable for this problem" next="Carry on with the examples above; the rest of the page is unaffected.">
        <p>Running the reference answer failed: {computed.message}</p>
      </StateMessage>
    );
  }

  const right = normalise(guess) === normalise(computed.value);
  return (
    <section className="pquiz" aria-labelledby={`${ids}-h`}>
      <h3 id={`${ids}-h`} className="pquiz__h">
        Now your turn
      </h3>
      <p className="pquiz__q">{spec.question ?? 'What does it return for this input?'}</p>
      <div className="pquiz__input">{spec.show(raw)}</div>
      <form
        className="pquiz__form"
        onSubmit={(e) => {
          e.preventDefault();
          if (guess.trim() !== '') setChecked(true);
        }}
      >
        <label htmlFor={`${ids}-a`} className="pquiz__label">
          Your answer
        </label>
        <div className="pquiz__row">
          <input
            id={`${ids}-a`}
            className="pfield__input u-mono"
            value={guess}
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => {
              setGuess(e.target.value);
              setChecked(false);
            }}
          />
          <Button type="submit" disabled={guess.trim() === ''}>
            Check
          </Button>
        </div>
      </form>
      <div aria-live="polite">
        {checked && (
          <div className="pquiz__result" data-right={right}>
            <p className="pquiz__verdict">{right ? 'Correct.' : 'Not quite.'}</p>
            {!right && (
              <p>
                The answer is <code className="pquiz__answer">{computed.value}</code>
              </p>
            )}
            <p className="pquiz__source">
              <ProvenanceMark provenance="real" size={12} /> {spec.computedBy ?? 'Computed by running the brute-force answer in your browser.'}
            </p>
            {spec.inputs.length > 1 && (
              <Button
                variant="quiet"
                onClick={() => {
                  setI((n) => n + 1);
                  setGuess('');
                  setChecked(false);
                }}
              >
                Try another
              </Button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
