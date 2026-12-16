import { useId, useState } from 'react';
import { useSavedText } from '../../app/useSavedDraft.js';
import { InlineText } from '../../practice/InlineText.js';
import type { Exercise, WriteQueryExercise } from '@odyssey/contracts';
import { check, type Answer, type CheckOutcome } from '@odyssey/curriculum';
import type { WriteQueryVerdict } from '@odyssey/engine-sql';
import { Button, StateMessage } from '@odyssey/ui';
import type { ExerciseProgress } from '@odyssey/progress';
import './ExerciseCard.css';

const emptyAnswer = (e: Exercise): Answer => {
  switch (e.kind) {
    case 'choice':
      return { kind: 'choice', optionId: '' };
    case 'predict':
      return { kind: 'predict', value: null };
    case 'write-query':
      return { kind: 'write-query', sql: e.starter ?? '' };
    case 'explain':
      return { kind: 'explain', text: '' };
  }
};

/**
 * One exercise, with everything the learner needs to get it wrong usefully: hints they ask
 * for one at a time, feedback that says why THIS answer is wrong, and the explanation
 * afterwards whether they got it right or not.
 */
export function ExerciseCard({
  exercise,
  index,
  progress,
  onAttempt,
  onHint,
  onSelfMark,
  onLockPrediction,
  engineHasRun,
  onVerify,
  verdict,
  hintsLocked = false,
  editorText = null,
  onOpenInEditor,
}: {
  /** The editor's text while it holds this exercise's answer; null when it holds something else. */
  editorText?: string | null;
  /** Put this query exercise's answer in the page's one editor. */
  onOpenInEditor: (exercise: WriteQueryExercise) => void;
  /** A timed session hides hints until it ends (practice/timedLock). */
  hintsLocked?: boolean;
  exercise: Exercise;
  index: number;
  progress: ExerciseProgress | undefined;
  onAttempt: (result: 'correct' | 'incorrect' | 'needs-engine') => void;
  onHint: () => void;
  onSelfMark: () => void;
  /** Lock a prediction. Irreversible by the reducer, not by this component. */
  onLockPrediction: (value: number) => void;
  /** Has the engine already produced a result in this lesson? A prediction after that is not one. */
  engineHasRun: boolean;
  /** Runs the learner's SQL and the reference query against the real engine. */
  onVerify: (exercise: WriteQueryExercise, sql: string) => void;
  /** The verdict from the last such run, if there has been one. */
  verdict: WriteQueryVerdict | undefined;
}) {
  const promptId = useId();
  // A prose answer is kept between visits. A query answer is kept by the editor that holds it.
  const [draft, setDraft] = useSavedText(exercise.kind === 'explain' ? `exercise:${exercise.id}` : `exercise-card:${exercise.id}`, '');
  const [answer, setAnswerState] = useState<Answer>(() => {
    const start = emptyAnswer(exercise);
    return start.kind === 'explain' ? { kind: 'explain', text: draft } : start;
  });
  const setAnswer = (next: Answer) => {
    setAnswerState(next);
    if (next.kind === 'explain') setDraft(next.text);
  };
  const [outcome, setOutcome] = useState<CheckOutcome | null>(null);

  const locked = progress?.prediction ?? null;
  const hintsShown = progress?.hintsRevealed ?? 0;
  const settled = progress?.settled ?? false;
  const attempts = progress?.attempts.length ?? 0;

  function submit() {
    // A query-writing exercise is not marked here. It is marked by running it, which is the
    // only way to know, so this hands off to the engine instead of comparing text.
    if (exercise.kind === 'write-query') {
      if (editorText === null) {
        onOpenInEditor(exercise);
        return;
      }
      if (editorText.trim().length === 0) {
        setOutcome({ status: 'empty', message: 'Write a query first.' });
        return;
      }
      setOutcome(null);
      onVerify(exercise, editorText);
      return;
    }
    // Q-G3: a prediction is checked against a LOCKED value, never against whatever is in the
    // input at the moment the learner presses the button.
    if (exercise.kind === 'predict') {
      if (locked === null) {
        setOutcome({ status: 'empty', message: 'Lock your prediction first. That is the point of the exercise.' });
        return;
      }
      const result = check(exercise, { kind: 'predict', value: locked.value });
      setOutcome(result);
      if (result.status === 'correct') onAttempt('correct');
      else if (result.status === 'incorrect') onAttempt('incorrect');
      return;
    }
    const result = check(exercise, answer);
    setOutcome(result);
    if (result.status === 'correct') onAttempt('correct');
    else if (result.status === 'incorrect') onAttempt('incorrect');
    else if (result.status === 'needs-engine') onAttempt('needs-engine');
  }

  return (
    <section className="ex" data-settled={settled ? 'true' : undefined} aria-label={`Exercise ${String(index + 1)}`}>
      <header className="ex__head">
        <span className="ex__n">Exercise {index + 1}</span>
        {settled && <span className="ex__done">Done</span>}
        {attempts > 0 && !settled && (
          <span className="ex__tries">
            {attempts} {attempts === 1 ? 'attempt' : 'attempts'}
          </span>
        )}
      </header>

      <p className="ex__prompt u-measure" id={promptId}>
        <InlineText text={exercise.prompt} />
      </p>

      {/* The visible prompt names the radio group, so a screen reader does not hear it twice. */}
      {exercise.kind === 'choice' && (
        <fieldset className="ex__choices" aria-labelledby={promptId}>
          {exercise.options.map((o) => (
            <label className="ex__choice" key={o.id}>
              <input
                type="radio"
                name={exercise.id}
                value={o.id}
                checked={answer.kind === 'choice' && answer.optionId === o.id}
                onChange={() => setAnswer({ kind: 'choice', optionId: o.id })}
              />
              <span>
                <InlineText text={o.label} />
              </span>
            </label>
          ))}
        </fieldset>
      )}

      {exercise.kind === 'predict' && locked === null && (
        <div className="ex__predict">
          <label className="ex__field">
            <span className="ex__field-label">Your estimate, in {exercise.unit}</span>
            <input
              className="ex__input u-mono"
              type="number"
              inputMode="numeric"
              value={answer.kind === 'predict' && answer.value !== null ? answer.value : ''}
              onChange={(e) =>
                setAnswer({ kind: 'predict', value: e.target.value === '' ? null : Number(e.target.value) })
              }
            />
          </label>
          <p className="ex__predict-note u-measure">
            Locking is permanent. You cannot change this number afterwards, and that is
            deliberate: a prediction you can edit once you have seen the answer measures
            nothing.
          </p>
          <Button
            variant="secondary"
            onClick={() => {
              if (answer.kind !== 'predict' || answer.value === null) {
                setOutcome({ status: 'empty', message: 'Put a number in first.' });
                return;
              }
              setOutcome(null);
              onLockPrediction(answer.value);
            }}
          >
            Lock my prediction
          </Button>
        </div>
      )}

      {exercise.kind === 'predict' && locked !== null && (
        <div className="ex__locked" data-after-execution={locked.afterExecution ? 'true' : undefined}>
          <p className="ex__locked-value">
            <span className="ex__field-label">Locked prediction</span>
            <span className="u-mono">
              {locked.value.toLocaleString()} {exercise.unit}
            </span>
          </p>
          {locked.afterExecution ? (
            <StateMessage
              kind="blocked"
              heading="This is not being counted as a prediction."
              next="Check it anyway — then lock your next prediction before you run anything."
            >
              <p>
                The engine had already produced a result in this lesson when you locked this
                number, so Odyssey cannot tell a prediction from a reading. You can still check
                it and still learn from it; it simply is not evidence that you predicted.
              </p>
            </StateMessage>
          ) : (
            <p className="ex__predict-note">
              Locked before anything ran, so this one counts.
            </p>
          )}
        </div>
      )}

      {/* No box of its own: the query is written in the page's editor, one place per exercise. */}
      {exercise.kind === 'write-query' && (
        <div className="ex__field">
          <span className="ex__field-label">Your query: {exercise.goal}</span>
          <p className="ex__predict-note u-measure">
            {editorText === null ? 'Write it in the query editor, then check it here.' : 'The query editor holds your answer to this exercise.'}
          </p>
        </div>
      )}

      {exercise.kind === 'explain' && (
        <label className="ex__field">
          <span className="ex__field-label">Your answer, in your own words</span>
          <textarea
            className="ex__area"
            rows={4}
            value={answer.kind === 'explain' ? answer.text : ''}
            onChange={(e) => setAnswer({ kind: 'explain', text: e.target.value })}
          />
        </label>
      )}

      <div className="ex__actions">
        {/* A predict exercise has nothing to check until its prediction is locked. */}
        <Button variant="primary" onClick={submit} disabled={exercise.kind === 'predict' && locked === null}>
          {exercise.kind === 'explain'
            ? 'Compare with the model answer'
            : exercise.kind === 'write-query'
              ? editorText === null
                ? 'Write it in the editor'
                : 'Run it and check'
              : 'Check my answer'}
        </Button>
        {!hintsLocked && hintsShown < exercise.hints.length && (
          <Button variant="quiet" onClick={onHint}>
            {hintsShown === 0 ? 'Give me a hint' : 'Another hint'}
          </Button>
        )}
      </div>

      {hintsLocked && exercise.hints.length > 0 && <p className="ex__locked">Hints are hidden while a timed session runs.</p>}
      {!hintsLocked && hintsShown > 0 && (
        <ul className="ex__hints">
          {exercise.hints.slice(0, hintsShown).map((h, i) => (
            <li className="ex__hint" key={i}>
              {h}
            </li>
          ))}
        </ul>
      )}

      {exercise.kind === 'write-query' && verdict !== undefined && (
        <Verdict verdict={verdict} explanation={exercise.explanation} />
      )}
      {outcome !== null && <Outcome outcome={outcome} settled={settled} onSelfMark={onSelfMark} />}
    </section>
  );
}

function Outcome({
  outcome,
  settled,
  onSelfMark,
}: {
  outcome: CheckOutcome;
  settled: boolean;
  onSelfMark: () => void;
}) {
  switch (outcome.status) {
    case 'empty':
      return <StateMessage kind="empty" heading={outcome.message} next="Fill the answer in, then check it." />;

    case 'correct':
      return (
        <div className="ex__outcome" data-status="correct">
          <p className="ex__verdict">{outcome.message}</p>
          <p className="ex__explain u-measure">{outcome.explanation}</p>
        </div>
      );

    case 'incorrect':
      return (
        <div className="ex__outcome" data-status="incorrect">
          <p className="ex__verdict">Not quite.</p>
          <p className="ex__explain u-measure">{outcome.message}</p>
          <p className="ex__again">Change your answer and check it again.</p>
        </div>
      );

    case 'needs-engine':
      return (
        <StateMessage
          kind="blocked"
          heading="Odyssey will not mark this one yet."
          next="Start the engine and run your query, and this exercise can be marked for real."
        >
          <p>{outcome.message}</p>
        </StateMessage>
      );

    case 'self-check':
      return (
        <div className="ex__outcome" data-status="self">
          <p className="ex__verdict">{outcome.message}</p>
          <p className="ex__model u-measure">{outcome.modelAnswer}</p>
          <p className="ex__points-h">What a good answer covers</p>
          <ul className="ex__points">
            {outcome.keyPoints.map((k) => (
              <li key={k}>{k}</li>
            ))}
          </ul>
          {!settled && (
            <Button onClick={onSelfMark}>I covered these — mark it done</Button>
          )}
        </div>
      );
  }
}

/**
 * The result of an EXECUTED check.
 *
 * `pass` here means verified: a real database ran both queries and the rows matched. That is
 * a stronger claim than `settled`, and the wording keeps them apart.
 */
function Verdict({
  verdict,
  explanation,
}: {
  verdict: WriteQueryVerdict;
  explanation: string;
}) {
  if (verdict.status === 'pass') {
    return (
      <div className="ex__outcome" data-status="correct">
        <p className="ex__verdict">
          Verified. {verdict.rowCount.toLocaleString()}{' '}
          {verdict.rowCount === 1 ? 'row' : 'rows'} came back, and they are the right ones.
        </p>
        <p className="ex__explain u-measure">{explanation}</p>
        {verdict.countDisagreement !== null && (
          <p className="ex__disagree u-measure">{verdict.countDisagreement}</p>
        )}
      </div>
    );
  }
  if (verdict.status === 'fail') {
    return (
      <div className="ex__outcome" data-status="incorrect">
        <p className="ex__verdict">Not quite.</p>
        <p className="ex__explain u-measure">{verdict.reason}</p>
        {verdict.detail !== null && <p className="ex__again u-measure">{verdict.detail}</p>}
      </div>
    );
  }
  return (
    <StateMessage
      kind="fault"
      heading="That query did not run."
      next="Fix what the message below points at, then run it again."
    >
      <p className="u-mono">{verdict.message}</p>
      {verdict.remedy !== null && <p>{verdict.remedy}</p>}
    </StateMessage>
  );
}
