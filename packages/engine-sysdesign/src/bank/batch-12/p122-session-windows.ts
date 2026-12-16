import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface SessionInput { readonly gap: number; readonly events: ReadonlyArray<{ readonly user: string; readonly t: number }> }

export function solve(input: SessionInput, rec: Recorder): ReadonlyArray<string> {
  if (!(input.gap > 0)) throw new Error('gap must be positive');
  const byUser = new Map<string, number[]>();
  for (const e of input.events) byUser.set(e.user, [...(byUser.get(e.user) ?? []), e.t]);
  const out: string[] = [];
  for (const user of [...byUser.keys()].sort()) {
    const ts = (byUser.get(user) ?? []).sort((a, b) => a - b);
    let start = ts[0] ?? 0;
    let prev = start;
    let n = 0;
    for (const t of ts) {
      if (n > 0 && t - prev > input.gap) {
        out.push(`${user}: ${String(start)}-${String(prev)} (${String(n)})`);
        rec.step(`${user}: gap ${String(t - prev)} > ${String(input.gap)} closes ${String(start)}-${String(prev)}`, { user });
        start = t;
        n = 0;
      }
      prev = t;
      n++;
    }
    out.push(`${user}: ${String(start)}-${String(prev)} (${String(n)})`);
  }
  return out;
}

const e = (user: string, t: number) => ({ user, t });

export const p122: BankProblem<SessionInput, ReadonlyArray<string>> = {
  id: 'sd-122',
  source: { number: 122, title: 'Assign Events to Session Windows', section: 'Big Data Processing', topics: ['Stream Processing', 'Session Windows', 'Hash Map'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(122, 'Assign Events to Session Windows', 'Big Data Processing'),
  statement:
    'Group click events into per-user session windows: sort each user’s events by time; a gap greater than `gap` between consecutive events starts a new session (a gap exactly equal does not). Return "user: start-end (count)" for each session, users in sorted order, sessions in time order. Events may arrive in any order.',
  scenario: 'An analytics pipeline measures how long people browse. Sessions have no fixed length — they end when the user goes quiet for 30 minutes.',
  requirements: ['Per-user grouping.', 'Inclusive gap rule.', 'Arrival order irrelevant.'],
  constraints: ['Batch computation over all events (no watermarks).'],
  input: '{ gap, events: [{ user, t }] }',
  output: 'string[]',
  concepts: ['session windows', 'inactivity gaps', 'keyed state', 'late events merging sessions'],
  prerequisites: ['Problem 125'],
  intuition: 'Line up a user’s clicks on a timeline. Wherever two neighbouring clicks are further apart than the gap, cut.',
  algorithm: ['Group by user.', 'Sort times.', 'Cut where the difference exceeds the gap.'],
  pseudocode: ['for user: ts = sorted(times)', '  for t: if t − prev > gap: emit session; start = t'],
  solve,
  code: [
    { src: 'for (const e of input.events) byUser.set(e.user, [...(byUser.get(e.user) ?? []), e.t]);', what: 'Groups by user.', why: 'Sessions are per key.', how: 'Hash map of lists.' },
    { src: 'const ts = (byUser.get(user) ?? []).sort((a, b) => a - b);', what: 'Sorts by event time.', why: 'Arrival order is not event order.', how: 'Numeric sort.' },
    { src: 'if (n > 0 && t - prev > input.gap) {', what: 'Session boundary.', why: 'Quiet for longer than the gap means the user left.', how: 'Strictly greater.' },
    { src: 'out.push(`${user}: ${String(start)}-${String(prev)} (${String(n)})`);', what: 'Closes a session.', why: 'Each session is reported once complete.', how: 'Start, last event and count.', alternative: 'Streaming engines keep sessions open and merge them as late events arrive.' },
  ],
  sample: { gap: 5, events: [e('u1', 1), e('u2', 8), e('u1', 3), e('u1', 9), e('u2', 4), e('u1', 10), e('u1', 20)] },
  cases: [
    { name: 'two users', kind: 'example', input: { gap: 5, events: [e('u1', 1), e('u2', 8), e('u1', 3), e('u1', 9), e('u2', 4), e('u1', 10), e('u1', 20)] }, expected: ['u1: 1-3 (2)', 'u1: 9-10 (2)', 'u1: 20-20 (1)', 'u2: 4-8 (2)'], why: 'Gaps of 6 and 10 split u1.' },
    { name: 'no events', kind: 'edge', input: { gap: 5, events: [] }, expected: [], why: 'Nothing to group.' },
    { name: 'a late event bridges two sessions', kind: 'failure', input: { gap: 5, events: [e('u', 1), e('u', 11), e('u', 6)] }, expected: ['u: 1-11 (3)'], why: 'A streaming job that already emitted 1-1 and 11-11 must retract them and emit one merged session.' },
  ],
  invalid: [{ name: 'zero gap', input: { gap: 0, events: [] }, error: 'positive', why: 'Every event would be alone.' }],
  failureScenarios: ['Late events merge already-emitted sessions (the failure case).', 'Bots that never go quiet create endless sessions.'],
  alternatives: [
    { name: 'Fixed (tumbling) windows', tradeoff: 'Simple; cut sessions at arbitrary boundaries.' },
    { name: 'Max session length cap', tradeoff: 'Bounds state; splits real long sessions.' },
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', note: '' },
  mistakes: ['Not sorting by time.', 'Using ≥ gap.', 'Mixing users.'],
  hints: ['Whose events are these?', 'In what time order?', 'Where are the long silences?'],
  practice: ['Add a maximum session length.', 'Emit session durations.'],
  assessment: [
    { competency: 'predictive', prompt: 'gap 10; times 0, 10, 21. Sessions?', options: ['2', '1', '3'], answer: 0, why: '0–10, then 21.' },
    { competency: 'conceptual', prompt: 'Why can session windows not be assigned from one event alone?', answer: 'A session’s boundaries depend on neighbouring events, so windows grow and merge as events arrive.', why: 'Data-driven windows.' },
  ],
};
