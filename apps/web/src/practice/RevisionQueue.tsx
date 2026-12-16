import { Button, Icon, StateMessage } from '@odyssey/ui';
import { useId } from 'react';
import { localDate } from '../studios/dsa/bank/bankStore.js';
import type { Studio } from './model/attempts.js';
import { SCHEDULE_RULES, splitByDue, type Outcome, type RevisionItem } from './model/schedule.js';
import { dayPhrase } from './relative.js';
import './practice.css';

/**
 * The revision queue (D-7). Items come from `revisionSchedule(attempts)`; this view only
 * splits them into "due now" and "coming up" and states the rule they were scheduled by.
 */

const OUTCOME_TEXT: Record<Outcome, string> = {
  failed: 'Failed',
  'passed-with-hints': 'Passed with hints',
  clean: 'Passed without hints',
};

export interface RevisionQueueProps {
  readonly studio: Studio;
  readonly items: ReadonlyArray<RevisionItem>;
  /** YYYY-MM-DD in the learner's calendar (`localDate()`). */
  readonly today: string;
  readonly titleFor: (item: RevisionItem) => string;
  readonly onReview: (item: RevisionItem) => void;
  /** How many upcoming items to list. Default 5; the rest are counted. */
  readonly upcomingLimit?: number;
  /** `unreadable`: the attempt history could not be read; nothing is shown as due. */
  readonly state?: { readonly kind: 'ready' } | { readonly kind: 'unreadable'; readonly detail: string };
  /** Heading text; the Revision page passes the studio name. */
  readonly title?: string;
  /** Leave out the schedule rule when the page states it once above several queues. */
  readonly hideRule?: boolean;
  /** The first due review is the page's one action in the signal colour. */
  readonly primaryFirst?: boolean;
  /** Offered only in the unreadable state; wire to `useAttempts().startOver`. */
  readonly onStartOver?: () => void;
}

export function RevisionQueue({ studio, items, today, titleFor, onReview, upcomingLimit = 5, state = { kind: 'ready' }, onStartOver, title = 'Revision', hideRule = false, primaryFirst = false }: RevisionQueueProps) {
  const id = useId();
  const { due, upcoming } = splitByDue(items, today);
  const shown = upcoming.slice(0, upcomingLimit);
  const hidden = upcoming.length - shown.length;

  return (
    <section className="rq" data-studio={studio} aria-labelledby={id}>
      <header className="rq-head">
        <h2 id={id} className="rq-title">
          {title}
        </h2>
        {state.kind === 'ready' && (
          <p className="rq-count" data-due={due.length > 0}>{due.length === 0 ? 'Nothing due' : `${String(due.length)} due now`}</p>
        )}
      </header>

      {!hideRule && <ScheduleRule />}

      {state.kind === 'unreadable' ? (
        <StateMessage
          kind="fault"
          heading="Your attempt history could not be read"
          next="Nothing is shown as due while it cannot be read. The stored history has been left exactly as it was."
          action={onStartOver === undefined ? undefined : <Button onClick={onStartOver}>Discard it and start a new history</Button>}
        >
          {state.detail}
        </StateMessage>
      ) : items.length === 0 ? (
        <p className="rq-empty">
          Nothing to revise yet. Each problem you submit to the judge is scheduled here by the rule above.
        </p>
      ) : (
        <>
          <h3 className="rq-group">Due now</h3>
          {due.length === 0 ? (
            <p className="rq-empty rq-empty--inline">
              Nothing is due today. The next review is {dayPhrase(upcoming[0]?.due ?? today, today)}.
            </p>
          ) : (
            <ul className="rq-list">
              {due.map((it, i) => (
                <li key={`${it.studio}/${it.problemId}`} className="rq-row">
                  <span className="rq-row__title">{titleFor(it)}</span>
                  <span className="rq-row__why">
                    {OUTCOME_TEXT[it.outcome]} {dayPhrase(localDate(new Date(it.from.at)), today)}
                  </span>
                  <span className="rq-row__when" data-late={it.due < today ? 'true' : undefined}>
                    {it.due === today ? 'Due today' : `Due ${dayPhrase(it.due, today)}`}
                  </span>
                  <span className="rq-row__act">
                    <Button variant={primaryFirst && i === 0 ? 'primary' : 'secondary'} onClick={() => onReview(it)} aria-label={`Review ${titleFor(it)} now`}>
                      <Icon name="reset" size={16} />
                      Review now
                    </Button>
                  </span>
                </li>
              ))}
            </ul>
          )}

          {upcoming.length > 0 && (
            <>
              <h3 className="rq-group">Coming up</h3>
              <ul className="rq-list">
                {shown.map((it) => (
                  <li key={`${it.studio}/${it.problemId}`} className="rq-row rq-row--later">
                    <span className="rq-row__title">{titleFor(it)}</span>
                    <span className="rq-row__why">{OUTCOME_TEXT[it.outcome]}</span>
                    <span className="rq-row__when">Due {dayPhrase(it.due, today)}</span>
                  </li>
                ))}
              </ul>
              {hidden > 0 && <p className="rq-more">and {hidden} more scheduled later</p>}
            </>
          )}
        </>
      )}
    </section>
  );
}

/** The stated schedule. Exported so a page with several queues states it once. */
export function ScheduleRule() {
  return (
    <div className="rq-rule">
      <p className="rq-rule__lede">A plain schedule from your last judged attempt, not a memory model:</p>
      <dl className="rq-rule__list">
        {SCHEDULE_RULES.map((r) => (
          <div key={r.outcome} className="rq-rule__row">
            <dt>{r.label}</dt>
            <dd>{r.days}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
