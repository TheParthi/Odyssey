import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface WebhookInput {
  readonly start: number;
  readonly base: number;
  readonly cap: number;
  readonly maxAttempts: number;
  /** Outcome of each attempt the receiver would give, in order. */
  readonly outcomes: ReadonlyArray<boolean>;
  /** Jitter fraction in [0, 1] for each retry (given so runs are repeatable). */
  readonly jitter: ReadonlyArray<number>;
}

export interface WebhookOutput {
  readonly attempts: ReadonlyArray<{ readonly n: number; readonly at: number; readonly ok: boolean }>;
  readonly outcome: 'delivered' | 'dead-lettered';
}

export function solve(input: WebhookInput, rec: Recorder): WebhookOutput {
  if (!(input.base > 0) || !(input.cap >= input.base) || !Number.isInteger(input.maxAttempts) || input.maxAttempts < 1) throw new Error('Need base > 0, cap ≥ base and maxAttempts ≥ 1');
  const attempts: Array<{ n: number; at: number; ok: boolean }> = [];
  let at = input.start;
  for (let n = 1; n <= input.maxAttempts; n++) {
    const ok = input.outcomes[n - 1];
    if (ok === undefined) throw new Error(`No outcome given for attempt ${String(n)}`);
    attempts.push({ n, at, ok });
    rec.step(`attempt ${String(n)} at t=${String(at)}: ${ok ? 'delivered' : 'failed'}`, { n, at, ok });
    if (ok) return { attempts, outcome: 'delivered' };
    if (n === input.maxAttempts) break;
    const j = input.jitter[n - 1];
    if (j === undefined || !(j >= 0 && j <= 1)) throw new Error(`jitter for retry ${String(n)} must be in [0, 1]`);
    const d = Math.min(input.cap, input.base * 2 ** (n - 1));
    const delay = Math.floor(d / 2 + j * (d / 2));
    rec.step(`backoff min(cap, base·2^${String(n - 1)}) = ${String(d)}; equal jitter → wait ${String(delay)}`, { d, delay });
    at += delay;
  }
  rec.step('Out of attempts: event moved to the dead-letter queue for manual replay', {});
  return { attempts, outcome: 'dead-lettered' };
}

export const p043: BankProblem<WebhookInput, WebhookOutput> = {
  id: 'sd-043',
  source: { number: 43, title: 'Schedule Webhook Retries', section: 'Communication Patterns', topics: ['Webhooks', 'Exponential Backoff', 'Retry Policy'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(43, 'Schedule Webhook Retries', 'Communication Patterns'),
  statement:
    'Deliver a webhook with retries. After failed attempt n, wait d/2 + jitter·d/2 (rounded down), where d = min(cap, base·2^(n−1)) and jitter is the given fraction for that retry ("equal jitter"). Stop at the first success or after maxAttempts, then dead-letter. ' +
    'Return every attempt with its time and outcome, and the final outcome.',
  scenario: 'A payment provider notifies merchants by webhook. A merchant’s server is down for ten minutes; the provider must keep trying without hammering it and must not give up too soon.',
  requirements: ['Exponential growth with a cap.', 'Equal jitter from the given fractions.', 'Dead-letter after maxAttempts.'],
  constraints: ['Times are integers; the attempt itself takes no time.'],
  input: '{ start, base, cap, maxAttempts, outcomes[], jitter[] }',
  output: '{ attempts: [{ n, at, ok }], outcome }',
  concepts: ['exponential backoff', 'jitter against thundering herds', 'retry budgets', 'dead-letter queues'],
  prerequisites: ['Problem 35 (retry classification)'],
  intuition: 'Wait longer after each failure so a struggling receiver can recover, and add randomness so thousands of senders do not retry in lock-step.',
  algorithm: ['Attempt; on success stop.', 'Otherwise compute the capped exponential delay with jitter.', 'After maxAttempts, dead-letter.'],
  pseudocode: ['for n in 1..max: attempt at t; if ok: done', '  d = min(cap, base * 2^(n-1)); t += floor(d/2 + j*d/2)', 'dead-letter'],
  solve,
  code: [
    { src: "if (ok) return { attempts, outcome: 'delivered' };", what: 'Stops on success.', why: 'No more traffic once delivered.', how: 'Returns immediately.' },
    { src: 'const d = Math.min(input.cap, input.base * 2 ** (n - 1));', what: 'Capped exponential delay.', why: 'Doubling backs off fast; the cap keeps retries within a useful time.', how: 'base·2^(n−1), at most cap.' },
    { src: 'const delay = Math.floor(d / 2 + j * (d / 2));', what: 'Equal jitter.', why: 'Spreads retries from many senders while keeping a minimum wait.', how: 'Half fixed, half random.', alternative: 'Full jitter (random in [0, d]) spreads load more but can retry almost immediately.' },
    { src: "return { attempts, outcome: 'dead-lettered' };", what: 'Gives up safely.', why: 'Events are kept for manual replay rather than lost.', how: 'After the last allowed attempt.' },
  ],
  sample: { start: 0, base: 10, cap: 60, maxAttempts: 5, outcomes: [false, false, false, true], jitter: [0, 0.5, 1] },
  cases: [
    { name: 'delivered on the fourth try', kind: 'example', input: { start: 0, base: 10, cap: 60, maxAttempts: 5, outcomes: [false, false, false, true], jitter: [0, 0.5, 1] }, expected: { attempts: [{ n: 1, at: 0, ok: false }, { n: 2, at: 5, ok: false }, { n: 3, at: 20, ok: false }, { n: 4, at: 60, ok: true }], outcome: 'delivered' }, why: 'Waits 5, 15, 40.' },
    { name: 'the cap', kind: 'edge', input: { start: 0, base: 10, cap: 15, maxAttempts: 4, outcomes: [false, false, false, true], jitter: [1, 1, 1] }, expected: { attempts: [{ n: 1, at: 0, ok: false }, { n: 2, at: 10, ok: false }, { n: 3, at: 25, ok: false }, { n: 4, at: 40, ok: true }], outcome: 'delivered' }, why: 'Delays 10, 15, 15 — no longer doubling.' },
    { name: 'receiver never recovers', kind: 'failure', input: { start: 0, base: 10, cap: 60, maxAttempts: 3, outcomes: [false, false, false], jitter: [0, 0] }, expected: { attempts: [{ n: 1, at: 0, ok: false }, { n: 2, at: 5, ok: false }, { n: 3, at: 15, ok: false }], outcome: 'dead-lettered' }, why: 'Three attempts in 15 seconds is far too short for a ten-minute outage — size retries to real outages.' },
  ],
  invalid: [{ name: 'missing jitter', input: { start: 0, base: 1, cap: 4, maxAttempts: 3, outcomes: [false, false, true], jitter: [0] }, error: 'jitter for retry 2', why: 'Cannot schedule.' }],
  failureScenarios: ['A retry window shorter than typical outages dead-letters too much (the failure case).', 'No jitter makes all senders retry together after an outage.'],
  alternatives: [
    { name: 'Fixed-interval retries', tradeoff: 'Predictable; hammers a failing receiver.' },
    { name: 'Receiver pulls events', tradeoff: 'No retries needed; receivers must poll.' },
  ],
  complexity: { time: 'O(maxAttempts)', space: 'O(maxAttempts)', note: '' },
  mistakes: ['No cap.', 'No jitter.', 'Retrying forever without a dead-letter queue.'],
  hints: ['What is the un-jittered delay for this retry?', 'Where in [d/2, d] does the jitter put it?', 'Is the next attempt allowed?'],
  practice: ['Choose base, cap and maxAttempts to cover a 24-hour outage.', 'Switch to full jitter and compare.'],
  assessment: [
    { competency: 'predictive', prompt: 'base 2, cap 100, retry 4 (n = 4), jitter 0. Delay?', options: ['8', '16', '4'], answer: 0, why: 'd = 16; d/2 = 8.' },
    { competency: 'conceptual', prompt: 'What does jitter prevent?', answer: 'Many clients retrying at the same instants after a shared failure, which would overload the recovering receiver.', why: 'Thundering herd.' },
  ],
};
