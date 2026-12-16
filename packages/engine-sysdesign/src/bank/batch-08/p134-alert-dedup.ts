import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface AlertDedupInput {
  /** Minimum time between repeat notifications for an alert that is still firing. */
  readonly repeatInterval: number;
  readonly events: ReadonlyArray<{ readonly t: number; readonly key: string; readonly state: 'firing' | 'resolved' }>;
}

export interface AlertDedupOutput {
  readonly notifications: ReadonlyArray<{ readonly t: number; readonly key: string; readonly kind: 'firing' | 'repeat' | 'resolved' }>;
  readonly suppressed: number;
}

export function solve(input: AlertDedupInput, rec: Recorder): AlertDedupOutput {
  if (!(input.repeatInterval > 0)) throw new Error('repeatInterval must be positive');
  const state = new Map<string, { firing: boolean; last: number }>();
  const notifications: Array<{ t: number; key: string; kind: 'firing' | 'repeat' | 'resolved' }> = [];
  let suppressed = 0;
  let lastT = -Infinity;
  for (const e of input.events) {
    if (e.t < lastT) throw new Error('Events must be in time order');
    lastT = e.t;
    const s = state.get(e.key) ?? { firing: false, last: -Infinity };
    let kind: 'firing' | 'repeat' | 'resolved' | null = null;
    if (e.state === 'firing') {
      if (!s.firing) kind = 'firing';
      else if (e.t - s.last >= input.repeatInterval) kind = 'repeat';
      if (kind !== null) { s.firing = true; s.last = e.t; }
    } else if (s.firing) {
      kind = 'resolved';
      s.firing = false;
    }
    state.set(e.key, s);
    if (kind === null) suppressed++;
    else notifications.push({ t: e.t, key: e.key, kind });
    rec.step(`t=${String(e.t)} ${e.key} ${e.state} → ${kind ?? 'suppressed'}`, { key: e.key, kind, suppressed });
  }
  return { notifications, suppressed };
}

const ev = (t: number, key: string, state: 'firing' | 'resolved') => ({ t, key, state });

export const p134: BankProblem<AlertDedupInput, AlertDedupOutput> = {
  id: 'sd-134',
  source: { number: 134, title: 'Deduplicate Alert Notifications', section: 'Observability', topics: ['Alerting', 'Deduplication', 'State Machine', 'Hash Map'], difficulty: 'Medium', access: 'free' },
  credit: credit(134, 'Deduplicate Alert Notifications', 'Observability'),
  statement:
    'Alert evaluations arrive repeatedly for each alert key. Notify the on-call engineer when an alert starts firing; while it keeps firing, suppress repeats until `repeatInterval` has passed since the last notification, then send a "repeat"; when it resolves after being notified, send "resolved". ' +
    'Everything else is suppressed. Return notifications and the suppressed count.',
  scenario: 'Every 10 seconds the rule engine reports "disk 95% on db-1". The on-call engineer should get one page, a reminder each hour, and a resolution notice — not 360 pages an hour.',
  requirements: ['State per alert key.', 'Repeat at exactly repeatInterval is sent.', 'Resolved only after a notified firing.'],
  constraints: ['Events must be in time order.'],
  input: '{ repeatInterval, events: [{ t, key, state }] }',
  output: '{ notifications: [{ t, key, kind }], suppressed }',
  concepts: ['alert fatigue', 'deduplication state machines', 'repeat intervals', 'flapping'],
  prerequisites: ['Hash maps', 'Problem 114 (state machines)'],
  intuition: 'People need to know when something changes, plus an occasional reminder — not every evaluation.',
  algorithm: ['Per key track firing and last notification time.', 'firing: new → notify; old and interval passed → repeat; else suppress.', 'resolved: notify if firing, else suppress.'],
  pseudocode: ['if e.firing: kind = firing if not s.firing else repeat if t - s.last >= R else none', 'else: kind = resolved if s.firing else none'],
  solve,
  code: [
    { src: "if (!s.firing) kind = 'firing';", what: 'A new problem.', why: 'The first notification is the important one.', how: 'Key was not firing.' },
    { src: "else if (e.t - s.last >= input.repeatInterval) kind = 'repeat';", what: 'A periodic reminder.', why: 'An unacknowledged problem should not be forgotten.', how: 'At most once per interval.' },
    { src: "kind = 'resolved';", what: 'Recovery notice.', why: 'Lets the engineer stop investigating.', how: 'Only if a firing was notified.' },
    { src: 'if (kind === null) suppressed++;', what: 'Counts noise removed.', why: 'Shows how much paging was avoided.', how: 'Everything not notified.', alternative: 'Grouping related alerts (same service, same cause) into one notification cuts noise further.' },
  ],
  sample: { repeatInterval: 60, events: [ev(0, 'cpu', 'firing'), ev(10, 'cpu', 'firing'), ev(30, 'disk', 'firing'), ev(65, 'cpu', 'firing'), ev(70, 'cpu', 'resolved'), ev(80, 'cpu', 'resolved')] },
  cases: [
    { name: 'two alerts', kind: 'example', input: { repeatInterval: 60, events: [ev(0, 'cpu', 'firing'), ev(10, 'cpu', 'firing'), ev(30, 'disk', 'firing'), ev(65, 'cpu', 'firing'), ev(70, 'cpu', 'resolved'), ev(80, 'cpu', 'resolved')] }, expected: { notifications: [{ t: 0, key: 'cpu', kind: 'firing' }, { t: 30, key: 'disk', kind: 'firing' }, { t: 65, key: 'cpu', kind: 'repeat' }, { t: 70, key: 'cpu', kind: 'resolved' }], suppressed: 2 }, why: 'One repeat after 65 s; the second resolve is a duplicate.' },
    { name: 'repeat exactly on the interval', kind: 'edge', input: { repeatInterval: 60, events: [ev(0, 'a', 'firing'), ev(60, 'a', 'firing')] }, expected: { notifications: [{ t: 0, key: 'a', kind: 'firing' }, { t: 60, key: 'a', kind: 'repeat' }], suppressed: 0 }, why: '≥, not >.' },
    { name: 'flapping alert', kind: 'failure', input: { repeatInterval: 60, events: [ev(0, 'a', 'firing'), ev(5, 'a', 'resolved'), ev(6, 'a', 'firing'), ev(9, 'a', 'resolved')] }, expected: { notifications: [{ t: 0, key: 'a', kind: 'firing' }, { t: 5, key: 'a', kind: 'resolved' }, { t: 6, key: 'a', kind: 'firing' }, { t: 9, key: 'a', kind: 'resolved' }], suppressed: 0 }, why: 'Every flip pages someone — deduplication alone cannot stop flapping; a "for" duration (problem 135) can.' },
  ],
  invalid: [{ name: 'events out of order', input: { repeatInterval: 60, events: [ev(5, 'a', 'firing'), ev(1, 'a', 'firing')] }, error: 'time order', why: 'State would be wrong.' }],
  failureScenarios: ['Flapping alerts page on every flip (the failure case).', 'Losing dedup state on restart re-pages for every active alert.'],
  alternatives: [
    { name: 'Group and inhibit (Alertmanager style)', tradeoff: 'Fewer pages per incident; more configuration.' },
    { name: 'No repeats at all', tradeoff: 'Quieter; forgotten alerts stay forgotten.' },
  ],
  complexity: { time: 'O(events)', space: 'O(keys)', note: '' },
  mistakes: ['Notifying every evaluation.', 'Sending resolved for alerts never notified.', 'Sharing state across different keys.'],
  hints: ['Is this alert already known to be firing?', 'When was the last page?', 'Was anyone told it was firing?'],
  practice: ['Add severity: critical repeats every 15 min, warning every 4 h.', 'Persist state and replay after a restart.'],
  assessment: [
    { competency: 'predictive', prompt: 'Interval 30. Firing at 0, 20, 45. Notifications?', options: ['firing at 0, repeat at 45', 'three', 'one'], answer: 0, why: '20 is too soon; 45 ≥ 30.' },
    { competency: 'conceptual', prompt: 'Why is alert fatigue dangerous?', answer: 'Engineers start ignoring pages, so real incidents get missed or answered late.', why: 'Human factor.' },
  ],
};
