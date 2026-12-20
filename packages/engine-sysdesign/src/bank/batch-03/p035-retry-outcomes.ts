import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

/** What each delivery attempt of a message would produce, in order. */
export type AttemptResult = 'ok' | 'retryable' | 'fatal';

export interface RetryInput {
  readonly maxAttempts: number;
  readonly messages: ReadonlyArray<{ readonly id: string; readonly attempts: ReadonlyArray<AttemptResult> }>;
}

export type Outcome = 'succeeded' | 'succeeded-after-retry' | 'dead-lettered-exhausted' | 'dead-lettered-fatal';

export type RetryOutput = ReadonlyArray<{ readonly id: string; readonly outcome: Outcome; readonly attemptsUsed: number }>;

export function solve(input: RetryInput, rec: Recorder): RetryOutput {
  if (!Number.isInteger(input.maxAttempts) || input.maxAttempts < 1) throw new Error('maxAttempts must be a whole number ≥ 1');
  return input.messages.map(({ id, attempts }) => {
    for (let i = 0; i < input.maxAttempts; i++) {
      const r = attempts[i];
      if (r === undefined) throw new Error(`${id}: the scenario gives no result for attempt ${String(i + 1)}`);
      if (r === 'ok') {
        const outcome: Outcome = i === 0 ? 'succeeded' : 'succeeded-after-retry';
        rec.step(`${id}: attempt ${String(i + 1)} ok → ${outcome}`, { id, outcome, attemptsUsed: i + 1 });
        return { id, outcome, attemptsUsed: i + 1 };
      }
      if (r === 'fatal') {
        rec.step(`${id}: attempt ${String(i + 1)} fatal → dead-letter now (retrying cannot help)`, { id, attemptsUsed: i + 1 });
        return { id, outcome: 'dead-lettered-fatal' as const, attemptsUsed: i + 1 };
      }
      rec.step(`${id}: attempt ${String(i + 1)} failed (retryable)`, { id, attempt: i + 1 });
    }
    rec.step(`${id}: ${String(input.maxAttempts)} attempts used → dead-letter`, { id });
    return { id, outcome: 'dead-lettered-exhausted' as const, attemptsUsed: input.maxAttempts };
  });
}

export const p035: BankProblem<RetryInput, RetryOutput> = {
  id: 'sd-035',
  source: { number: 35, title: 'Classify Retry Outcomes', section: 'Communication Patterns', topics: ['Dead Letter Queue', 'Messaging', 'Simulation'], difficulty: 'Easy', access: 'free' },
  credit: credit(35, 'Classify Retry Outcomes', 'Communication Patterns'),
  statement:
    'A consumer tries each message up to maxAttempts times. Each message comes with the result each attempt would have: ok, retryable failure, or fatal failure. Stop at the first ok; send to the dead-letter queue (DLQ) immediately on a fatal failure, ' +
    'or after maxAttempts retryable failures. Classify each message and report the attempts used.',
  scenario: 'An order-processing queue keeps retrying a message with malformed JSON five times, blocking the partition each time. Separating fatal from retryable errors sends it to the DLQ on the first try.',
  requirements: ['Results beyond the attempts used are ignored.', 'A missing result for a needed attempt is an input error.', 'Fatal never retries.'],
  constraints: ['No backoff timing in this exercise (see problem 43).'],
  input: '{ maxAttempts, messages: [{ id, attempts: (ok | retryable | fatal)[] }] }',
  output: '[{ id, outcome, attemptsUsed }]',
  concepts: ['retryable vs non-retryable errors', 'dead-letter queues', 'poison messages', 'bounded retries'],
  prerequisites: ['Queues'],
  intuition: 'Retrying helps only when the failure might go away (a timeout, a busy database). A message that is wrong will be wrong every time.',
  algorithm: ['For attempt 1..max: ok → done; fatal → DLQ; retryable → continue.', 'If all attempts were retryable failures → DLQ.'],
  pseudocode: ['for i in 1..max:', '  r = attempts[i]', '  if ok: return i == 1 ? succeeded : succeeded-after-retry', '  if fatal: return dead-lettered-fatal', 'return dead-lettered-exhausted'],
  solve,
  code: [
    { src: "if (r === undefined) throw new Error(`${id}: the scenario gives no result for attempt ${String(i + 1)}`);", what: 'Insists the scenario covers each attempt used.', why: 'Guessing an outcome would make the answer an invention.', how: 'Only attempts actually reached need a result.' },
    { src: "const outcome: Outcome = i === 0 ? 'succeeded' : 'succeeded-after-retry';", what: 'Separates first-try success from success after retry.', why: 'A rising retry-success rate is an early warning of a struggling dependency.', how: 'i is the zero-based attempt index.' },
    { src: "if (r === 'fatal') {", what: 'Dead-letters non-retryable failures at once.', why: 'Retrying a poison message wastes capacity and can block a partition.', how: 'No further attempts are read.', alternative: 'Treat everything as retryable (simplest) — poison messages then cost maxAttempts each.' },
    { src: "return { id, outcome: 'dead-lettered-exhausted' as const, attemptsUsed: input.maxAttempts };", what: 'Gives up after the budget.', why: 'Unbounded retries turn one bad dependency into an infinite loop.', how: 'Reached only if every attempt was a retryable failure.' },
  ],
  sample: { maxAttempts: 3, messages: [{ id: 'm1', attempts: ['ok'] }, { id: 'm2', attempts: ['retryable', 'ok'] }, { id: 'm3', attempts: ['fatal'] }, { id: 'm4', attempts: ['retryable', 'retryable', 'retryable'] }] },
  cases: [
    { name: 'all four outcomes', kind: 'example', input: { maxAttempts: 3, messages: [{ id: 'm1', attempts: ['ok'] }, { id: 'm2', attempts: ['retryable', 'ok'] }, { id: 'm3', attempts: ['retryable', 'fatal'] }, { id: 'm4', attempts: ['retryable', 'retryable', 'retryable', 'ok'] }] }, expected: [{ id: 'm1', outcome: 'succeeded', attemptsUsed: 1 }, { id: 'm2', outcome: 'succeeded-after-retry', attemptsUsed: 2 }, { id: 'm3', outcome: 'dead-lettered-fatal', attemptsUsed: 2 }, { id: 'm4', outcome: 'dead-lettered-exhausted', attemptsUsed: 3 }], why: 'm4 would have succeeded on a 4th try the budget does not allow.' },
    { name: 'one attempt allowed', kind: 'edge', input: { maxAttempts: 1, messages: [{ id: 'x', attempts: ['retryable'] }] }, expected: [{ id: 'x', outcome: 'dead-lettered-exhausted', attemptsUsed: 1 }], why: 'No retries at all.' },
    { name: 'poison message', kind: 'failure', input: { maxAttempts: 5, messages: [{ id: 'bad-json', attempts: ['fatal'] }] }, expected: [{ id: 'bad-json', outcome: 'dead-lettered-fatal', attemptsUsed: 1 }], why: 'One attempt instead of five.' },
  ],
  invalid: [{ name: 'scenario too short', input: { maxAttempts: 3, messages: [{ id: 'x', attempts: ['retryable'] }] }, error: 'no result for attempt 2', why: 'Cannot invent attempt 2.' }],
  failureScenarios: ['Misclassifying a transient error as fatal sends recoverable work to the DLQ.', 'A DLQ nobody watches is silent data loss.'],
  alternatives: [
    { name: 'Retry with backoff (problem 43)', tradeoff: 'Gives the dependency time to recover; delays delivery.' },
    { name: 'Parking queue with manual replay', tradeoff: 'Humans decide; slow, but safe for money-moving messages.' },
  ],
  complexity: { time: 'O(messages × maxAttempts)', space: 'O(messages)', note: '' },
  mistakes: ['Retrying fatal errors.', 'Unbounded retries.', 'Counting attempts from 0 in reports.'],
  hints: ['What kinds of failure can retrying fix?', 'When should the loop stop early?', 'What happens when the budget runs out?'],
  practice: ['List three real errors that are retryable and three that are fatal for an HTTP-calling consumer.', 'Add a per-message "already retried N times by another consumer" header.'],
  assessment: [
    { competency: 'diagnostic', prompt: 'Consumer lag grows; logs show the same message failing with a JSON parse error over and over. Fix?', answer: 'Classify parse errors as fatal and dead-letter the message immediately; alert on the DLQ.', why: 'Poison message.' },
    { competency: 'predictive', prompt: 'maxAttempts 2, attempts [retryable, retryable, ok]. Outcome?', options: ['succeeded-after-retry', 'dead-lettered-exhausted', 'dead-lettered-fatal'], answer: 1, why: 'The ok would be attempt 3.' },
  ],
};
