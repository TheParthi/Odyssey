import { Button, Icon, StateMessage } from '@odyssey/ui';
import { useId } from 'react';
import type { AttemptRecord, Studio } from './model/attempts.js';
import { agoPhrase } from './relative.js';
import './practice.css';

/**
 * "Continue where you left off" plus the next recommended problem (UI standard §13: a studio
 * home starts here, not with every feature at once).
 *
 * Every fact comes from the caller: `last` from `lastAttempted()`, `next` from
 * `nextRecommended()` over the studio's own catalogue order. The card never invents a pick.
 */

const VERDICT_TEXT = { passed: 'passed', failed: 'did not pass', 'not-judged': 'not judged' } as const;

export interface ContinueCardProps {
  readonly studio: Studio;
  readonly last: { readonly attempt: AttemptRecord; readonly title: string } | null;
  readonly next: { readonly id: string; readonly title: string } | null;
  /** Passed / catalogue size for this studio, if known. */
  readonly progress?: { readonly passed: number; readonly total: number };
  /** Consecutive days with an attempt; shown as a plain fact, or not at all when 0. */
  readonly streak?: number;
  readonly onContinue: (problemId: string) => void;
  readonly onOpenNext: (problemId: string) => void;
  readonly now?: Date;
  readonly state?: { readonly kind: 'ready' } | { readonly kind: 'unreadable'; readonly detail: string };
}

export function ContinueCard({
  studio,
  last,
  next,
  progress,
  streak = 0,
  onContinue,
  onOpenNext,
  now = new Date(),
  state = { kind: 'ready' },
}: ContinueCardProps) {
  const id = useId();

  if (state.kind === 'unreadable') {
    return (
      <section className="cc cc--fault" data-studio={studio} aria-labelledby={id}>
        <h3 id={id} className="u-visually-hidden">
          Where you left off
        </h3>
        <StateMessage
          kind="fault"
          heading="Your attempt history could not be read"
          next="Open any problem from the list below; it has been left as it was, and nothing new is saved over it."
        >
          {state.detail}
        </StateMessage>
      </section>
    );
  }

  const allDone = next === null && progress !== undefined && progress.total > 0 && progress.passed >= progress.total;
  const sameProblem = last !== null && next !== null && last.attempt.problemId === next.id;

  return (
    <section className="cc" data-studio={studio} aria-labelledby={id}>
      {last !== null ? (
        <div className="cc-block cc-block--primary">
          <h3 id={id} className="cc-heading">
            Continue where you left off
          </h3>
          <div className="cc-row">
            <div className="cc-row__text">
              <p className="cc-title">{last.title}</p>
              <p className="cc-meta">
                Last attempt {agoPhrase(last.attempt.at, now)}, {VERDICT_TEXT[last.attempt.verdict]}
                {last.attempt.mode === 'timed' ? ', timed' : ''}
              </p>
            </div>
            <Button variant="primary" onClick={() => onContinue(last.attempt.problemId)}>
              Continue
              <span className="u-visually-hidden"> {last.title}</span>
            </Button>
          </div>
        </div>
      ) : (
        <h3 id={id} className="cc-heading">
          {next === null ? 'Where you left off' : 'Start here'}
        </h3>
      )}

      {next !== null && !sameProblem && (
        <div className={last === null ? 'cc-block cc-block--primary' : 'cc-block'}>
          {last !== null && <h4 className="cc-sub">Next in this list</h4>}
          <div className="cc-row">
            <div className="cc-row__text">
              <p className="cc-title">{next.title}</p>
              <p className="cc-meta">
                {last === null
                  ? 'The first problem in this list. Nothing has been attempted yet.'
                  : 'The first problem in this list without a passing attempt.'}
              </p>
            </div>
            <Button variant={last === null ? 'primary' : 'secondary'} onClick={() => onOpenNext(next.id)}>
              {last === null ? 'Start' : 'Open'}
              <span className="u-visually-hidden"> {next.title}</span>
            </Button>
          </div>
        </div>
      )}

      {allDone && (
        <p className="cc-meta cc-done">
          <Icon name="check" size={16} />
          Every problem in this list has a passing attempt.
        </p>
      )}
      {next === null && last === null && !allDone && (
        <p className="cc-meta">This list has no problems to recommend yet.</p>
      )}

      {(progress !== undefined || streak > 0) && (
        <p className="cc-foot">
          {progress !== undefined && (
            <span>
              <span className="u-mono">{progress.passed}</span> of <span className="u-mono">{progress.total}</span> passed
            </span>
          )}
          {streak > 0 && (
            <span>
              Solved a problem <span className="u-mono">{streak}</span> {streak === 1 ? 'day' : 'days'} in a row
            </span>
          )}
        </p>
      )}
    </section>
  );
}
