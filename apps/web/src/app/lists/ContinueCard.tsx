import { Button, Icon } from '@odyssey/ui';
import { useMemo } from 'react';
import { problemRoute, type PracticeStudio } from '../../practice/catalogues.js';
import { lastAttempted, nextRecommended, startingOrder, type AttemptRecord } from '../../practice/model/attempts.js';
import { agoPhrase } from '../../practice/relative.js';
import { useAttempts } from '../../practice/useAttempts.js';
import { readPlace } from '../studioEntry.js';
import type { ListItem } from './types.js';

/** Where a learner stands on one bank: the problem they were on, and the one to do next. */
export interface Continuation {
  /** The problem to go back to — the remembered place, else the last attempt. Null on a first visit. */
  readonly current: ListItem | null;
  /** The first problem with a workspace and no passing attempt. Null when every one has passed. */
  readonly next: ListItem | null;
  /** The attempt behind `current`, when the learner has one. */
  readonly lastAttempt: AttemptRecord | null;
  /** True when the stored attempt history could not be read: the card says so rather than imply zero. */
  readonly unreadable: boolean;
  /**
   * The problem id timed practice should run: the recommended one, else the one they were on.
   * The *id*, not the row, because the timed route is keyed by problem id and a row can carry
   * several mark ids — taking the row's first would sometimes start a different problem.
   */
  readonly timedId: string | null;
}

const EMPTY: Continuation = { current: null, next: null, lastAttempt: null, unreadable: false, timedId: null };

/**
 * Resolve the bank's Continue card and the topic the accordion should open, from the learner's
 * own record only: the place `studioEntry` remembered when they opened a problem, and the attempt
 * log. Nothing is invented; a studio with neither gets `current: null`, which reads as
 * "Start learning".
 *
 * `nextRecommended` walks this bank's own rows in the bank's own order, so the recommendation is
 * always a row the learner can see — and only rows with a workspace, so it always opens something
 * they can solve.
 */
export function useContinue(studio: PracticeStudio | undefined, items: ReadonlyArray<ListItem>): Continuation {
  const { load, attempts } = useAttempts();
  const unreadable = load.kind === 'unreadable';
  return useMemo(() => {
    if (studio === undefined) return EMPTY;
    const byMark = new Map<string, ListItem>();
    for (const i of items) for (const id of i.markIds) if (!byMark.has(id)) byMark.set(id, i);
    const place = readPlace(studio);
    // The place is a lesson route (`problem-<id>`); the attempt log holds bare problem ids. A
    // row's `open.route` is a bare id in most banks but a whole lesson route in System Design,
    // so both spellings are tried rather than assuming one.
    const placed =
      place === null
        ? null
        : (items.find((i) => i.open.kind === 'odyssey' && (i.open.route === place || problemRoute(studio, i.open.route) === place)) ?? null);
    const last = unreadable ? null : lastAttempted(attempts, studio);
    const lastItem = last === null ? null : (byMark.get(last.problemId) ?? null);
    const current = placed ?? lastItem;
    const buildable = startingOrder(
      unreadable ? [] : attempts,
      studio,
      items.filter((i) => i.workspace === 'built' && i.kindLabel === undefined),
      (i) => i.difficulty.tier === 1,
    );
    const nextId = unreadable ? (buildable[0]?.markIds[0] ?? null) : nextRecommended(attempts, studio, buildable.flatMap((i) => i.markIds));
    return {
      current,
      next: nextId === null ? null : (byMark.get(nextId) ?? null),
      lastAttempt: current !== null && lastItem === current ? last : null,
      unreadable,
      timedId: nextId ?? last?.problemId ?? null,
    };
  }, [studio, items, attempts, unreadable]);
}

const VERDICT: Readonly<Record<AttemptRecord['verdict'], string>> = {
  passed: 'passed',
  failed: 'did not pass',
  'not-judged': 'not judged',
};

/**
 * The one card above the bank (mandate §14): where the learner left off and what to do next, or
 * Start learning on a first visit. The bank's only progress-and-resume surface — the studio bar
 * above it says the same thing nowhere twice.
 */
export function ContinueCard({
  state,
  noun,
  stepOf,
  onOpen,
}: {
  state: Continuation;
  /** What a row is called, for the first-visit line ("problems"). */
  noun: string;
  /** The row's place in the list, as the list prints it ("Step 3: Binary Search · Medium"). */
  stepOf: (item: ListItem) => string;
  onOpen: (item: ListItem) => void;
}) {
  const { current, next, lastAttempt } = state;
  const target = current ?? next;
  if (target === null) {
    if (!state.unreadable) return null;
    return (
      <section className="lcont lcont--quiet" aria-label="Continue learning">
        <p className="lcont__note u-measure">Your attempt history could not be read, so this card cannot say where you were. It has been left exactly as it was; pick any row below to carry on.</p>
      </section>
    );
  }
  const returning = current !== null;
  const secondary = returning && next !== null && next !== current ? next : null;
  return (
    <section className="lcont" aria-label="Continue learning">
      <div className="lcont__main">
        <p className="lcont__kicker">
          {returning ? 'Continue learning' : 'Start learning'}
        </p>
        <h3 className="lcont__title">{target.title}</h3>
        <p className="lcont__step">
          <span className="lcont__where">{stepOf(target)}</span>
          {lastAttempt !== null ? (
            <span className="lcont__meta">
              last attempt {agoPhrase(lastAttempt.at, new Date())}, {VERDICT[lastAttempt.verdict]}
            </span>
          ) : returning ? (
            <span className="lcont__meta">opened, not yet attempted</span>
          ) : (
            <span className="lcont__meta lcont__meta--first">
              the first {target.difficulty.tier === 1 ? 'Easy one ' : ''}of this bank&apos;s {noun} with a workspace
            </span>
          )}
        </p>
        {state.unreadable && <p className="lcont__note u-measure">Your attempt history could not be read, so this is the first row with a workspace rather than your own place.</p>}
      </div>
      <div className="lcont__go">
        <Button variant="primary" onClick={() => onOpen(target)}>
          <Icon name="play" size={16} />
          {returning ? 'Continue' : (
              <span>
                Start{' '}
                <span className="lcont__long">learning</span>
              </span>
            )}
        </Button>
        {secondary !== null && (
          <button type="button" className="lcont__next" onClick={() => onOpen(secondary)}>
            <span className="lcont__next-k">Next recommended</span>
            <span className="lcont__next-t">{secondary.title}</span>
          </button>
        )}
      </div>
    </section>
  );
}
