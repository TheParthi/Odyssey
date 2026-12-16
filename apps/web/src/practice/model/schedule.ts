import { addDays, localDate } from '../../studios/dsa/bank/bankStore.js';
import type { AttemptRecord, Studio } from './attempts.js';

/**
 * The revision schedule (STUDIO-DEPTH-PLAN D-7). A plain, stated rule — not a memory model:
 *
 *   failed                         → again in 1 day
 *   passed, but hints were used    → again in 3 days
 *   passed without hints           → again in 7 days, then 21 if the attempt before was also clean
 *
 * Derived entirely from the attempt history, so it needs no stored state of its own and can
 * never disagree with it. Attempts with verdict `not-judged` do not move the schedule: nothing
 * checked them, so there is no result to schedule from.
 */

export type Outcome = 'failed' | 'passed-with-hints' | 'clean';

export const SCHEDULE_RULES: ReadonlyArray<{ readonly outcome: Outcome; readonly label: string; readonly days: string }> = [
  { outcome: 'failed', label: 'Failed', days: 'again in 1 day' },
  { outcome: 'passed-with-hints', label: 'Passed with hints', days: 'again in 3 days' },
  { outcome: 'clean', label: 'Passed without hints', days: 'again in 7 days, then 21' },
];

export function outcomeOf(a: AttemptRecord): Outcome | null {
  if (a.verdict === 'not-judged') return null;
  if (a.verdict === 'failed') return 'failed';
  return a.hintsUsed > 0 ? 'passed-with-hints' : 'clean';
}

/** Days until the next review, given this outcome and the one before it (null if none). */
export function intervalDays(outcome: Outcome, previous: Outcome | null): number {
  switch (outcome) {
    case 'failed':
      return 1;
    case 'passed-with-hints':
      return 3;
    case 'clean':
      return previous === 'clean' ? 21 : 7;
  }
}

export interface RevisionItem {
  readonly studio: Studio;
  readonly problemId: string;
  /** YYYY-MM-DD, the learner's own calendar. */
  readonly due: string;
  readonly outcome: Outcome;
  readonly intervalDays: number;
  /** The judged attempt this item was scheduled from. */
  readonly from: AttemptRecord;
}

/** One item per problem, from its latest judged attempt. Sorted by due date, then catalogue-agnostic id. */
export function revisionSchedule(attempts: ReadonlyArray<AttemptRecord>, studio?: Studio): RevisionItem[] {
  const byProblem = new Map<string, AttemptRecord[]>();
  for (const a of attempts) {
    if (studio !== undefined && a.studio !== studio) continue;
    if (outcomeOf(a) === null) continue;
    const k = `${a.studio}\u0000${a.problemId}`;
    const list = byProblem.get(k);
    if (list === undefined) byProblem.set(k, [a]);
    else list.push(a);
  }
  const items: RevisionItem[] = [];
  for (const list of byProblem.values()) {
    const sorted = [...list].sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : 0));
    const last = sorted[sorted.length - 1];
    if (last === undefined) continue;
    const before = sorted[sorted.length - 2];
    const outcome = outcomeOf(last) as Outcome;
    const days = intervalDays(outcome, before === undefined ? null : outcomeOf(before));
    items.push({
      studio: last.studio,
      problemId: last.problemId,
      due: addDays(localDate(new Date(last.at)), days),
      outcome,
      intervalDays: days,
      from: last,
    });
  }
  return items.sort((x, y) => (x.due < y.due ? -1 : x.due > y.due ? 1 : x.problemId.localeCompare(y.problemId)));
}

export function splitByDue(items: ReadonlyArray<RevisionItem>, today: string): { due: RevisionItem[]; upcoming: RevisionItem[] } {
  return { due: items.filter((i) => i.due <= today), upcoming: items.filter((i) => i.due > today) };
}
