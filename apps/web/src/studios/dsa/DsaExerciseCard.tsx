import type { OpsVerdict, StructureId } from '@odyssey/engine-dsa';
import { answerIsEmpty, check, type Answer, type CheckOutcome } from '@odyssey/curriculum';
import type { ExerciseProgress } from '@odyssey/progress';
import { Button, StateMessage, TaggedValue } from '@odyssey/ui';
import { useId, useState } from 'react';
import { useSavedText } from '../../app/useSavedDraft.js';
import { InlineText } from '../../practice/InlineText.js';
import type { DsaExercise } from '../../content/dsa-curriculum.js';
import './DsaExerciseCard.css';

const emptyAnswer = (e: DsaExercise): Answer => {
  switch (e.kind) {
    case 'choice':
      return { kind: 'choice', optionId: '' };
    case 'predict':
      return { kind: 'predict', value: null };
    case 'write-query':
      return { kind: 'write-query', sql: e.starter ?? '' };
    case 'write-operations':
      return { kind: 'write-operations', source: e.starter ?? '' };
    case 'explain':
      return { kind: 'explain', text: '' };
  }
};

/**
 * One exercise.
 *
 * The rules it obeys are the platform's, not this studio's, and they are enforced in one place:
 * `@odyssey/curriculum`'s `check` decides every outcome, including that a `write-operations`
 * answer is `needs-engine` and must be run rather than text-matched (`AC-MVP-06`). A conformance
 * test asserts both studios route through it, so the two cannot drift on the rule that matters
 * most.
 *
 * Prediction locking (`Q-G3`) is likewise not re-implemented here: the component asks the
 * reducer to lock a value and then renders whatever the reducer says, so a locked prediction
 * cannot be edited by any path through this file.
 */
export function DsaExerciseCard({
  exercise,
  index,
  structure,
  progress,
  onAttempt,
  onHint,
  onSelfMark,
  onLockPrediction,
  engineHasRun,
  onVerify,
  verdict,
  editorText = null,
  onOpenInEditor,
}: {
  /** The editor's text while it holds this exercise's answer; null when it holds something else. */
  editorText?: string | null;
  /** Put this operations exercise's answer in the page's one editor. */
  onOpenInEditor?: () => void;
  exercise: DsaExercise;
  index: number;
  /** Which structure a `write-operations` answer runs against. */
  structure: StructureId;
  progress: ExerciseProgress | undefined;
  onAttempt: (result: 'correct' | 'incorrect' | 'needs-engine') => void;
  onHint: () => void;
  onSelfMark: () => void;
  /** Lock a prediction. Irreversible by the reducer, not by this component. */
  onLockPrediction: (value: number) => void;
  /** Has the engine already produced a result in this lesson? A prediction after that is not one. */
  engineHasRun: boolean;
  onVerify: (exercise: DsaExercise, source: string) => void;
  verdict: OpsVerdict | undefined;
}) {
  const promptId = useId();
  // A prose answer is kept between visits. Operations are kept by the editor that holds them.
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

  function submit() {
    // An operations exercise is not marked here. It is marked by running it, which is the only
    // honest way to know, so this hands off to the engine instead of comparing text.
    if (exercise.kind === 'write-operations') {
      if (editorText === null) {
        onOpenInEditor?.();
        return;
      }
      const written: Answer = { kind: 'write-operations', source: editorText };
      if (answerIsEmpty(written)) {
        setOutcome({ status: 'empty', message: 'Write some operations first.' });
        return;
      }
      setOutcome(check(exercise, written));
      onVerify(exercise, editorText);
      onAttempt('needs-engine');
      return;
    }

    const result = check(exercise, answer);
    setOutcome(result);
    if (result.status === 'correct') onAttempt('correct');
    else if (result.status === 'incorrect') onAttempt('incorrect');
    else if (result.status === 'needs-engine') onAttempt('needs-engine');
  }

  return (
    <li className="dex" data-kind={exercise.kind}>
      <div className="dex__head">
        <span className="dex__n u-mono">{index + 1}</span>
        <p className="dex__prompt u-measure" id={promptId}>
          <InlineText text={exercise.prompt} />
        </p>
      </div>

      {exercise.kind === 'choice' && (
        <fieldset className="dex__field">
          <legend className="u-visually-hidden">Choose one</legend>
          {exercise.options.map((o) => (
            <label className="dex__option" key={o.id}>
              <input
                type="radio"
                name={promptId}
                value={o.id}
                checked={answer.kind === 'choice' && answer.optionId === o.id}
                onChange={() => setAnswer({ kind: 'choice', optionId: o.id })}
              />
              <span><InlineText text={o.label} /></span>
            </label>
          ))}
        </fieldset>
      )}

      {exercise.kind === 'predict' && (
        <div className="dex__field">
          {locked !== null ? (
            <p className="dex__locked">
              You committed to <strong className="u-mono">{locked.toLocaleString()}</strong>{' '}
              {exercise.unit}. A prediction cannot be changed once the evidence is in view.
            </p>
          ) : engineHasRun ? (
            <p className="dex__locked">
              The engine has already run in this lesson, so a prediction now would not be one.
              Reload the lesson to predict first.
            </p>
          ) : (
            <>
              <label className="dex__label" htmlFor={`${promptId}-n`}>
                Your prediction, in {exercise.unit}
              </label>
              <input
                className="dex__number u-mono"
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

      {/* No box of its own: operations are written in the page's editor, one place per exercise. */}
      {exercise.kind === 'write-operations' && (
        <div className="dex__field">
          <p className="dex__goal">{exercise.goal}</p>
          <p className="dex__goal">
            {editorText === null ? `Write the operations on the ${structure} in the editor, then run them here.` : 'The editor holds your answer to this exercise.'}
          </p>
        </div>
      )}

      {exercise.kind === 'explain' && (
        <div className="dex__field">
          <label className="dex__label" htmlFor={`${promptId}-t`}>
            Your answer
          </label>
          <textarea
            className="dex__text"
            id={`${promptId}-t`}
            rows={4}
            value={answer.kind === 'explain' ? answer.text : ''}
            onChange={(e) => setAnswer({ kind: 'explain', text: e.target.value })}
          />
        </div>
      )}

      <div className="dex__actions">
        <Button variant="primary" onClick={submit}>
          {exercise.kind === 'write-operations'
            ? editorText === null
              ? 'Write it in the editor'
              : 'Run and compare'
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
        <ol className="dex__hints">
          {exercise.hints.slice(0, hintsShown).map((h, i) => (
            <li key={i}>{h}</li>
          ))}
        </ol>
      )}

      {outcome !== null && <Outcome outcome={outcome} onSelfMark={onSelfMark} settled={settled} />}

      {verdict !== undefined && <Verdict verdict={verdict} explanation={exercise.explanation} />}

      {exercise.kind === 'predict' && outcome?.status === 'correct' && (
        <p className="dex__expected">
          <TaggedValue tagged={exercise.expected} format={(v) => v.toLocaleString()} />
        </p>
      )}
    </li>
  );
}

function Outcome({
  outcome,
  onSelfMark,
  settled,
}: {
  outcome: CheckOutcome;
  onSelfMark: () => void;
  settled: boolean;
}) {
  switch (outcome.status) {
    case 'empty':
      return (
        <StateMessage
          kind="empty"
          heading={outcome.message}
          next="Fill the answer in, then check it."
        />
      );

    case 'correct':
      return (
        <div className="dex__outcome" data-status="correct">
          <p className="dex__verdict">{outcome.message}</p>
          <p className="dex__why u-measure"><InlineText text={outcome.explanation} /></p>
        </div>
      );

    case 'incorrect':
      return (
        <div className="dex__outcome" data-status="incorrect">
          <p className="dex__verdict">{outcome.message}</p>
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
        <div className="dex__outcome" data-status="self-check">
          <p className="dex__verdict">{outcome.message}</p>
          <p className="dex__model u-measure">{outcome.modelAnswer}</p>
          <ul className="dex__points">
            {outcome.keyPoints.map((pt) => (
              <li key={pt}>{pt}</li>
            ))}
          </ul>
          {!settled && <Button onClick={onSelfMark}>I covered these points</Button>}
        </div>
      );
  }
}

/**
 * The result of executing the learner's operations against the reference.
 *
 * A refusal is rendered as a refusal and never as a failure: the engine declining to binary
 * search unsorted data is it behaving correctly, and dressing that as a wrong answer would
 * teach the opposite of the lesson.
 */
function Verdict({ verdict, explanation }: { verdict: OpsVerdict; explanation: string }) {
  switch (verdict.kind) {
    case 'pass':
      return (
        <div className="dex__outcome" data-status="correct">
          <p className="dex__verdict">{verdict.message}</p>
          <p className="dex__why u-measure">{explanation}</p>
        </div>
      );

    case 'fail':
      return (
        <div className="dex__outcome" data-status="incorrect">
          <p className="dex__verdict">{verdict.message}</p>
          <dl className="dex__diff">
            <div>
              <dt>Yours</dt>
              <dd className="u-mono">{verdict.yours}</dd>
            </div>
            <div>
              <dt>Wanted</dt>
              <dd className="u-mono">{verdict.wanted}</dd>
            </div>
          </dl>
        </div>
      );

    case 'refused':
      return (
        <StateMessage kind="refusal" heading={verdict.message}>
          <p>{verdict.reason}</p>
        </StateMessage>
      );

    case 'fault':
      return (
        <StateMessage
          kind="fault"
          heading={verdict.message}
          next={verdict.remedy ?? 'Fix the operations and run them again.'}
        />
      );
  }
}
