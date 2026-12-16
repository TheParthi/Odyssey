import type { TestOutcome } from '@odyssey/engine-prog';
import { InlineText } from '../../practice/InlineText.js';
import { answerIsEmpty, check, type Answer, type CheckOutcome } from '@odyssey/curriculum';
import type { ExerciseProgress } from '@odyssey/progress';
import { Button, StateMessage, TaggedValue } from '@odyssey/ui';
import { useId, useState } from 'react';
import type { ProgExercise } from '../../content/prog-curriculum.js';
import './ProgExerciseCard.css';

const emptyAnswer = (e: ProgExercise): Answer => {
  switch (e.kind) {
    case 'choice':
      return { kind: 'choice', optionId: '' };
    case 'predict':
      return { kind: 'predict', value: null };
    case 'write-query':
      return { kind: 'write-query', sql: e.starter ?? '' };
    case 'write-program':
      return { kind: 'write-program', source: e.starter ?? '' };
    case 'explain':
      return { kind: 'explain', text: '' };
  }
};

/**
 * One programming exercise.
 *
 * Every outcome comes from the shared checker in `@odyssey/curriculum`, including the decision
 * that a `write-program` answer is `needs-engine` and must be executed. The conformance suite
 * asserts all three studios route through it, which is what stops `AC-MVP-06` meaning three
 * different things in three places.
 */
export function ProgExerciseCard({
  exercise,
  index,
  progress,
  engineHasRun,
  outcome,
  onAttempt,
  onHint,
  onSelfMark,
  onLockPrediction,
  onTest,
  editorText,
  onOpenInEditor,
}: {
  /** The editor's text while it holds this exercise's program; null when it holds something else. */
  editorText: string | null;
  /** Put this program exercise in the page's one editor. */
  onOpenInEditor: () => void;
  exercise: ProgExercise;
  index: number;
  progress: ExerciseProgress | undefined;
  engineHasRun: boolean;
  outcome: TestOutcome | undefined;
  onAttempt: (result: 'correct' | 'incorrect' | 'needs-engine') => void;
  onHint: () => void;
  onSelfMark: () => void;
  onLockPrediction: (value: number) => void;
  onTest: (source: string) => void;
}) {
  const promptId = useId();
  // A program answer is written, and kept, by the page's editor: one place per exercise.
  const [answer, setAnswer] = useState<Answer>(() => emptyAnswer(exercise));
  const [verdict, setVerdict] = useState<CheckOutcome | null>(null);

  const locked = progress?.prediction ?? null;
  const hintsShown = progress?.hintsRevealed ?? 0;
  const settled = progress?.settled ?? false;

  function submit() {
    if (exercise.kind === 'write-program') {
      if (editorText === null) {
        onOpenInEditor();
        return;
      }
      const written: Answer = { kind: 'write-program', source: editorText };
      if (answerIsEmpty(written)) {
        setVerdict({ status: 'empty', message: 'Write a program first.' });
        return;
      }
      setVerdict(check(exercise, written));
      onTest(editorText);
      onAttempt('needs-engine');
      return;
    }
    const result = check(exercise, answer);
    setVerdict(result);
    if (result.status === 'correct') onAttempt('correct');
    else if (result.status === 'incorrect') onAttempt('incorrect');
  }

  return (
    <li className="pex" data-kind={exercise.kind}>
      <div className="pex__head">
        <span className="pex__n u-mono">{index + 1}</span>
        <p className="pex__prompt u-measure" id={promptId}>
          <InlineText text={exercise.prompt} />
        </p>
      </div>

      {exercise.kind === 'choice' && (
        <fieldset className="pex__field">
          <legend className="u-visually-hidden">Choose one</legend>
          {exercise.options.map((o) => (
            <label className="pex__option" key={o.id}>
              <input
                type="radio"
                name={promptId}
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

      {exercise.kind === 'predict' && (
        <div className="pex__field">
          {locked !== null ? (
            <p className="pex__locked">
              You committed to <strong className="u-mono">{locked.toLocaleString()}</strong>{' '}
              {exercise.unit}. A prediction cannot be changed once the evidence is in view.
            </p>
          ) : engineHasRun ? (
            <p className="pex__locked">
              A program has already run in this lesson, so a prediction now would not be one.
              Reload the lesson to predict first.
            </p>
          ) : (
            <>
              <label className="pex__label" htmlFor={`${promptId}-n`}>
                Your prediction, in {exercise.unit}
              </label>
              <input
                className="pex__number u-mono"
                id={`${promptId}-n`}
                type="number"
                inputMode="numeric"
                value={answer.kind === 'predict' && answer.value !== null ? answer.value : ''}
                onChange={(e) =>
                  setAnswer({
                    kind: 'predict',
                    value: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
              />
            </>
          )}
        </div>
      )}

      {exercise.kind === 'write-program' && (
        <div className="pex__field">
          <p className="pex__goal">{exercise.goal}</p>
          <p className="pex__cases">
            {`Checked against ${String(exercise.cases.length)} case(s), by running it.`}{' '}
            {editorText === null ? 'Write the program in the editor, then check it here.' : 'The editor holds your program for this exercise.'}
          </p>
        </div>
      )}

      {exercise.kind === 'explain' && (
        <div className="pex__field">
          <label className="pex__label" htmlFor={`${promptId}-t`}>
            Your answer
          </label>
          <textarea
            className="pex__text"
            id={`${promptId}-t`}
            rows={4}
            value={answer.kind === 'explain' ? answer.text : ''}
            onChange={(e) => setAnswer({ kind: 'explain', text: e.target.value })}
          />
        </div>
      )}

      <div className="pex__actions">
        <Button variant="primary" onClick={submit}>
          {exercise.kind === 'write-program'
            ? editorText === null
              ? 'Write it in the editor'
              : 'Run and check'
            : exercise.kind === 'explain'
              ? 'Show the model answer'
              : 'Check'}
        </Button>
        {exercise.kind === 'predict' && locked === null && !engineHasRun && (
          <Button
            onClick={() => {
              if (answer.kind === 'predict' && answer.value !== null) onLockPrediction(answer.value);
            }}
          >
            Commit this prediction
          </Button>
        )}
        {hintsShown < exercise.hints.length && <Button variant="quiet" onClick={onHint}>Hint</Button>}
      </div>

      {hintsShown > 0 && (
        <ol className="pex__hints">
          {exercise.hints.slice(0, hintsShown).map((h, i) => (
            <li key={i}>{h}</li>
          ))}
        </ol>
      )}

      {verdict !== null && <Verdict outcome={verdict} settled={settled} onSelfMark={onSelfMark} />}

      {outcome !== undefined && (
        <div className="pex__outcome" data-status={outcome.allPassed ? 'correct' : 'incorrect'}>
          <p className="pex__verdict">
            {outcome.allPassed
              ? `All ${String(outcome.total)} cases pass.`
              : `${String(outcome.passed)} of ${String(outcome.total)} cases pass. The Tests pane says which, and why.`}
          </p>
          {outcome.allPassed && <p className="pex__why u-measure">{exercise.explanation}</p>}
        </div>
      )}

      {exercise.kind === 'predict' && verdict?.status === 'correct' && (
        <p className="pex__expected">
          <TaggedValue tagged={exercise.expected} format={(v) => v.toLocaleString()} />
        </p>
      )}
    </li>
  );
}

function Verdict({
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
      return (
        <StateMessage kind="empty" heading={outcome.message} next="Fill the answer in, then check it." />
      );
    case 'correct':
      return (
        <div className="pex__outcome" data-status="correct">
          <p className="pex__verdict">{outcome.message}</p>
          <p className="pex__why u-measure">{outcome.explanation}</p>
        </div>
      );
    case 'incorrect':
      return (
        <div className="pex__outcome" data-status="incorrect">
          <p className="pex__verdict">{outcome.message}</p>
        </div>
      );
    case 'needs-engine':
      return (
        <StateMessage kind="refusal" heading="This one is marked by running it.">
          <p>{outcome.message}</p>
        </StateMessage>
      );
    case 'self-check':
      return (
        <div className="pex__outcome" data-status="self-check">
          <p className="pex__verdict">{outcome.message}</p>
          <p className="pex__model u-measure">{outcome.modelAnswer}</p>
          <ul className="pex__points">
            {outcome.keyPoints.map((pt) => (
              <li key={pt}>{pt}</li>
            ))}
          </ul>
          {!settled && <Button onClick={onSelfMark}>I covered these points</Button>}
        </div>
      );
  }
}
