import type { ReactNode } from 'react';
import './StateMessage.css';

/**
 * The nine states of ADR-0013 §5 that are messages rather than control states. `refusal` is
 * the ninth and is specific to this product: it is not an error and must never look like one,
 * because nothing went wrong — the engine simply did not take the step.
 */
export type StateKind = 'empty' | 'loading' | 'fault' | 'refusal' | 'blocked' | 'lost';

const ROLE: Record<StateKind, 'status' | 'alert' | 'note'> = {
  empty: 'note',
  loading: 'status',
  fault: 'alert',
  refusal: 'note',
  blocked: 'note',
  lost: 'alert',
};

/**
 * `Q-G2` — EVERY error, empty and failure state NAMES A NEXT ACTION, verified by enumeration.
 *
 * The enumeration is this type. `next` is required for the four kinds that leave a learner
 * stuck — `empty`, `fault`, `blocked`, `lost` — and optional for the two that do not: a
 * `loading` state's next action is to wait, and a `refusal` is not a failure. The compiler
 * therefore refuses a dead end anywhere in the product, which is a stronger guarantee than a
 * test that enumerates today's states and misses tomorrow's.
 *
 * `next` is prose, and `action` is a control. Prose is mandatory because not every next action
 * is a button — "fix the query and run it again" is a real instruction with no control to
 * press.
 */
type NeedsNext = Extract<StateKind, 'empty' | 'fault' | 'blocked' | 'lost'>;

type StateMessageProps =
  | {
      kind: NeedsNext;
      heading: string;
      /** What the learner should do now. Required: this kind of state is a dead end without it. */
      next: string;
      children?: ReactNode;
      action?: ReactNode;
    }
  | {
      kind: Exclude<StateKind, NeedsNext>;
      heading: string;
      next?: string;
      children?: ReactNode;
      action?: ReactNode;
    };

export function StateMessage({ kind, heading, next, children, action }: StateMessageProps) {
  const role = ROLE[kind];
  return (
    <div
      className="smsg"
      data-kind={kind}
      role={role === 'note' ? undefined : role}
      aria-live={role === 'status' ? 'polite' : undefined}
    >
      <p className="smsg__heading">{heading}</p>
      {children !== undefined && <div className="smsg__body u-measure">{children}</div>}
      {next !== undefined && <p className="smsg__next u-measure">{next}</p>}
      {action !== undefined && <div className="smsg__action">{action}</div>}
    </div>
  );
}
