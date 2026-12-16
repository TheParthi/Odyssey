import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface OutboxEvent { readonly id: string; readonly at: number; readonly results: ReadonlyArray<'ok' | 'fail'> }

export interface RetryInput {
  readonly maxAttempts: number;
  readonly base: number;
  readonly maxDelay: number;
  readonly events: ReadonlyArray<OutboxEvent>;
}

export function solve(input: RetryInput, rec: Recorder): ReadonlyArray<string> {
  if (!Number.isInteger(input.maxAttempts) || input.maxAttempts < 1) throw new Error('maxAttempts must be a positive integer');
  if (!(input.base > 0) || input.maxDelay < input.base) throw new Error('Need 0 < base ≤ maxDelay');
  return input.events.map((e) => {
    let t = e.at;
    for (let attempt = 1; ; attempt++) {
      const ok = (e.results[attempt - 1] ?? 'ok') === 'ok';
      rec.step(`${e.id} attempt ${String(attempt)} at ${String(t)}: ${ok ? 'published' : 'failed'}`, { id: e.id, attempt, t });
      if (ok) return `published@${String(t)} after ${String(attempt)}`;
      if (attempt === input.maxAttempts) return `dead-letter@${String(t)} after ${String(attempt)}`;
      const delay = Math.min(input.maxDelay, input.base * 2 ** (attempt - 1));
      t += delay;
    }
  });
}

const events: OutboxEvent[] = [
  { id: 'E1', at: 0, results: ['ok'] },
  { id: 'E2', at: 0, results: ['fail', 'fail', 'ok'] },
  { id: 'E3', at: 2, results: ['fail', 'fail', 'fail', 'fail'] },
  { id: 'E4', at: 5, results: ['fail', 'fail', 'fail', 'ok'] },
];

export const p099: BankProblem<RetryInput, ReadonlyArray<string>> = {
  id: 'sd-099',
  source: { number: 99, title: 'Retry and Dead-Letter Outbox Events', section: 'Distributed Transactions', topics: ['Transactional Outbox', 'Retry Policy', 'Dead Letter Queue', 'Exponential Backoff'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(99, 'Retry and Dead-Letter Outbox Events', 'Distributed Transactions'),
  statement:
    'An outbox relay publishes each event starting at its creation time. Each attempt either succeeds or fails (results list; missing entries succeed). After failure k the next attempt waits min(maxDelay, base × 2^(k−1)). After maxAttempts failures the event goes to the dead-letter queue. ' +
    'Return per event "published@T after k" or "dead-letter@T after k", where T is the time of the last attempt.',
  scenario: 'The message broker is down for a minute. Orders keep being written with their outbox rows; the relay must keep trying without hammering the broker, and park truly broken events for a human.',
  requirements: ['Exponential backoff with a cap.', 'Bounded attempts.', 'Events handled independently.'],
  constraints: ['Integer times; no jitter.'],
  input: '{ maxAttempts, base, maxDelay, events }',
  output: 'string[]',
  concepts: ['transactional outbox', 'exponential backoff', 'retry caps', 'dead-letter queues'],
  prerequisites: ['Problem 94 (outbox relay)', 'Problem 98 (outbox checkpoint)'],
  intuition: 'Wait a little, then longer, then longer still — but never forever. If it still fails, set it aside so it does not block everything behind it.',
  algorithm: ['For each event, attempt at t.', 'On failure: dead-letter if out of attempts, else t += capped backoff.'],
  pseudocode: ['for k = 1..: if ok: published', '  if k == max: dead-letter', '  t += min(maxDelay, base·2^(k−1))'],
  solve,
  code: [
    { src: "const ok = (e.results[attempt - 1] ?? 'ok') === 'ok';", what: 'Outcome of this attempt.', why: 'Models a broker that eventually recovers.', how: 'Missing results succeed.' },
    { src: 'if (attempt === input.maxAttempts) return `dead-letter@${String(t)} after ${String(attempt)}`;', what: 'Gives up on the event.', why: 'A poison event must not be retried forever.', how: 'After the last allowed failure.' },
    { src: 'const delay = Math.min(input.maxDelay, input.base * 2 ** (attempt - 1));', what: 'Capped exponential backoff.', why: 'Backs off a struggling broker without waiting hours.', how: 'Doubles, then caps.', alternative: 'Adding random jitter spreads retries from many relays apart.' },
    { src: 't += delay;', what: 'Schedules the next attempt.', why: 'Time moves on between attempts.', how: 'Add the delay.' },
  ],
  sample: { maxAttempts: 4, base: 1, maxDelay: 3, events },
  cases: [
    { name: 'four events', kind: 'example', input: { maxAttempts: 4, base: 1, maxDelay: 3, events }, expected: ['published@0 after 1', 'published@3 after 3', 'dead-letter@8 after 4', 'published@11 after 4'], why: 'Delays 1, 2, then 3 (capped from 4).' },
    { name: 'no events', kind: 'edge', input: { maxAttempts: 3, base: 1, maxDelay: 8, events: [] }, expected: [], why: 'Nothing to send.' },
    { name: 'retry limit too low for a short outage', kind: 'failure', input: { maxAttempts: 2, base: 1, maxDelay: 8, events: [{ id: 'E', at: 0, results: ['fail', 'fail', 'ok'] }] }, expected: ['dead-letter@1 after 2'], why: 'It would have succeeded on the third try; the DLQ now needs a redrive.' },
  ],
  invalid: [{ name: 'zero attempts', input: { maxAttempts: 0, base: 1, maxDelay: 1, events: [] }, error: 'positive integer', why: 'At least one try.' }],
  failureScenarios: ['Too few attempts dead-letter transient failures (the failure case).', 'Retrying without backoff overloads the recovering broker.'],
  alternatives: [
    { name: 'Fixed-interval retries', tradeoff: 'Predictable; hammers a struggling dependency.' },
    { name: 'Infinite retries', tradeoff: 'Never loses events; a poison event blocks ordered streams.' },
  ],
  complexity: { time: 'O(events × maxAttempts)', space: 'O(1) per event', note: '' },
  mistakes: ['Doubling from attempt 0 (first delay 2× base).', 'Forgetting the cap.', 'Counting the dead-letter step as an extra attempt.'],
  hints: ['How long after the first failure?', 'When does the cap kick in?', 'When do you give up?'],
  practice: ['Add full jitter and compute the expected delay.', 'Preserve per-aggregate order: block later events behind a retrying one.'],
  assessment: [
    { competency: 'predictive', prompt: 'base 2, maxDelay 100. Delay after the 3rd failure?', options: ['8', '6', '16'], answer: 0, why: '2 × 2².' },
    { competency: 'conceptual', prompt: 'Why have a dead-letter queue at all?', answer: 'So a permanently failing event is set aside for inspection instead of retrying forever and wasting capacity.', why: 'Poison messages.' },
  ],
};
