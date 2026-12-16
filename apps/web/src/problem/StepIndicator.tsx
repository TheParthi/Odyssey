import { Icon } from '@odyssey/ui';

/**
 * The guided workflow (UI standard §13): the learner always sees which step they are on, what is
 * done, and what comes next. It is a real sequence, so the steps are numbered.
 *
 * Each step is a button that takes the learner to where that step happens (a tab, the editor,
 * the test panel). The studio decides where; this component only shows and announces.
 */
export interface StepDef {
  readonly id: string;
  readonly label: string;
}

export const STEP_PRESETS = {
  dsa: [
    { id: 'understand', label: 'Understand' },
    { id: 'plan', label: 'Plan' },
    { id: 'code', label: 'Code' },
    { id: 'run', label: 'Run or simulate' },
    { id: 'submit', label: 'Submit' },
    { id: 'review', label: 'Review' },
  ],
  sql: [
    { id: 'understand', label: 'Understand' },
    { id: 'plan', label: 'Plan' },
    { id: 'code', label: 'Write the query' },
    { id: 'run', label: 'Run or simulate' },
    { id: 'submit', label: 'Submit' },
    { id: 'review', label: 'Review' },
  ],
  lld: [
    { id: 'requirements', label: 'Requirements' },
    { id: 'model', label: 'Model classes' },
    { id: 'code', label: 'Code' },
    { id: 'run', label: 'Run scenarios' },
    { id: 'review', label: 'Review design' },
    { id: 'change', label: 'Change request' },
  ],
  sd: [
    { id: 'requirements', label: 'Requirements' },
    { id: 'estimate', label: 'Estimate' },
    { id: 'design', label: 'Design' },
    { id: 'check', label: 'Check targets' },
    { id: 'break', label: 'Break it' },
    { id: 'review', label: 'Rubric review' },
  ],
} as const satisfies Record<string, ReadonlyArray<StepDef>>;

/** What the learner has done on this problem; the studio fills it from real events. */
export interface StepProgress {
  readonly read: boolean;
  readonly planned: boolean;
  readonly edited: boolean;
  readonly ran: boolean;
  readonly submitted: boolean;
  readonly accepted: boolean;
}

/** The DSA/SQL sequence: how many steps are complete, given what happened. Steps complete in order. */
export function completedCount(p: StepProgress): number {
  const flags = [p.read, p.planned, p.edited, p.ran, p.submitted, p.accepted];
  const n = flags.findIndex((f) => !f);
  return n === -1 ? flags.length : n;
}

export function StepIndicator({
  steps,
  current,
  completed,
  onSelect,
}: {
  steps: ReadonlyArray<StepDef>;
  /** Id of the step the learner is on. */
  current: string;
  /** Ids of finished steps. */
  completed: ReadonlySet<string>;
  onSelect: (id: string) => void;
}) {
  return (
    <nav className="psteps" aria-label="Steps for this problem">
      <ol className="psteps__list">
        {steps.map((s, i) => {
          const done = completed.has(s.id);
          const state = s.id === current ? 'current' : done ? 'done' : 'todo';
          return (
            <li key={s.id} className="psteps__item" data-state={state}>
              <button type="button" className="psteps__btn" aria-current={state === 'current' ? 'step' : undefined} onClick={() => onSelect(s.id)}>
                {/* The accessible name is built from the content ("Step 1: Understand, done"), so it always contains the visible words. */}
                <span className="u-visually-hidden">Step</span>{' '}
                <span className="psteps__mark">
                  {done && state !== 'current' ? (
                    <>
                      <Icon name="check" size={14} />
                      <span className="u-visually-hidden">{i + 1}</span>
                    </>
                  ) : (
                    i + 1
                  )}
                </span>
                <span className="u-visually-hidden">:</span>{' '}
                <span className="psteps__label">{s.label}</span>
                {done && <span className="u-visually-hidden">, done</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Shown when the practice record refused a judged Submit (its stored log could not be read). */
export function AttemptNotSaved({ show }: { show: boolean }) {
  return (
    <p className="pnotsaved" role="status">
      {show ? 'Not saved: this attempt was not added to your practice record, because the stored record could not be read. Your submission is still listed under Submissions.' : ''}
    </p>
  );
}

/** Shown when a submission's code is longer than the bank keeps: it is refused, never cut short. */
export function SubmissionTooLong({ show }: { show: boolean }) {
  return (
    <p className="pnotsaved" role="status">
      {show ? 'This submission was not saved: its code is longer than 20,000 characters, and a shortened copy could not be loaded back. The result above is still correct; copy your code to keep it.' : ''}
    </p>
  );
}

/** Under the steps after a failed Run or Submit: where the learner is, and what to do. */
export function FixAndRunAgain({ show, onRun }: { show: boolean; onRun?: (() => void) | undefined }) {
  if (!show) return null;
  return (
    <p className="pfix" role="status">
      <strong>Some tests failed.</strong> Fix your code and run it again.
      {onRun !== undefined && (
        <button type="button" className="pfix__go" onClick={onRun}>
          Show the failing test
        </button>
      )}
    </p>
  );
}
