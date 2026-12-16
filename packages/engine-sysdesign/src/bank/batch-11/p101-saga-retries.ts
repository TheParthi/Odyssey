import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface RetryStep { readonly name: string; readonly maxAttempts: number; readonly results: ReadonlyArray<'ok' | 'fail'> }

export interface SagaRetryInput { readonly steps: ReadonlyArray<RetryStep> }

export interface SagaRetryOutput { readonly log: ReadonlyArray<string>; readonly outcome: 'committed' | 'compensated' }

export function solve(input: SagaRetryInput, rec: Recorder): SagaRetryOutput {
  const log: string[] = [];
  const done: string[] = [];
  for (const s of input.steps) {
    if (!Number.isInteger(s.maxAttempts) || s.maxAttempts < 1) throw new Error(`${s.name}: maxAttempts must be a positive integer`);
    let ok = false;
    for (let a = 1; a <= s.maxAttempts && !ok; a++) {
      ok = (s.results[a - 1] ?? 'ok') === 'ok';
      log.push(`${s.name}#${String(a)} ${ok ? 'ok' : 'fail'}`);
    }
    rec.step(`${s.name}: ${ok ? 'succeeded' : 'out of attempts'}`, { log: [...log] });
    if (!ok) {
      for (const d of [...done].reverse()) log.push(`undo ${d}`);
      rec.step('Compensating completed steps in reverse', { log: [...log] });
      return { log, outcome: 'compensated' };
    }
    done.push(s.name);
  }
  return { log, outcome: 'committed' };
}

export const p101: BankProblem<SagaRetryInput, SagaRetryOutput> = {
  id: 'sd-101',
  source: { number: 101, title: 'Plan Saga Retries and Compensation', section: 'Distributed Transactions', topics: ['Saga Pattern', 'Distributed Transactions', 'Retries', 'Simulation'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(101, 'Plan Saga Retries and Compensation', 'Distributed Transactions'),
  statement:
    'Run a saga’s steps in order. Each step may be tried up to maxAttempts times; its results list gives the outcome of each attempt (missing entries succeed). Log every attempt as "name#k ok|fail". If a step runs out of attempts, log "undo name" for every completed step in reverse order and stop with outcome "compensated"; otherwise "committed".',
  scenario: 'A payment provider times out now and then. Retrying the charge twice avoids cancelling a whole order over a blip, while a real decline still rolls back the stock reservation.',
  requirements: ['Retry within budget.', 'Compensate only completed steps, newest first.', 'Bad budgets refused.'],
  constraints: ['Compensations always succeed here.'],
  input: '{ steps: [{ name, maxAttempts, results }] }',
  output: '{ log, outcome }',
  concepts: ['retry budgets', 'transient vs permanent failure', 'compensation', 'saga orchestration'],
  prerequisites: ['Problem 100'],
  intuition: 'Retries handle hiccups; compensation handles real failure. The budget decides which one a failure is treated as.',
  algorithm: ['For each step try up to maxAttempts.', 'On exhaustion, undo completed steps in reverse.'],
  pseudocode: ['for s in steps: try s up to max', '  if still failing: undo done reversed; return compensated', 'return committed'],
  solve,
  code: [
    { src: 'for (let a = 1; a <= s.maxAttempts && !ok; a++) {', what: 'Retry loop.', why: 'Transient errors deserve another try.', how: 'Stops on success or when out of budget.' },
    { src: "ok = (s.results[a - 1] ?? 'ok') === 'ok';", what: 'One attempt.', why: 'Each try may fail independently.', how: 'Missing results succeed.' },
    { src: 'for (const d of [...done].reverse()) log.push(`undo ${d}`);', what: 'Compensation.', why: 'Leave no half-finished business transaction.', how: 'Completed steps, newest first.', alternative: 'After a pivot step, sagas retry forever instead of compensating.' },
    { src: 'done.push(s.name);', what: 'Records completion.', why: 'Only completed steps need undoing.', how: 'Append after success.' },
  ],
  sample: { steps: [{ name: 'reserve', maxAttempts: 3, results: ['ok'] }, { name: 'pay', maxAttempts: 3, results: ['fail', 'ok'] }, { name: 'ship', maxAttempts: 2, results: ['fail', 'fail'] }] },
  cases: [
    { name: 'retry then compensate', kind: 'example', input: { steps: [{ name: 'reserve', maxAttempts: 3, results: ['ok'] }, { name: 'pay', maxAttempts: 3, results: ['fail', 'ok'] }, { name: 'ship', maxAttempts: 2, results: ['fail', 'fail'] }] }, expected: { log: ['reserve#1 ok', 'pay#1 fail', 'pay#2 ok', 'ship#1 fail', 'ship#2 fail', 'undo pay', 'undo reserve'], outcome: 'compensated' }, why: 'pay recovered on retry; ship did not.' },
    { name: 'no steps', kind: 'edge', input: { steps: [] }, expected: { log: [], outcome: 'committed' }, why: 'Trivially committed.' },
    { name: 'no retry budget', kind: 'failure', input: { steps: [{ name: 'a', maxAttempts: 1, results: ['ok'] }, { name: 'b', maxAttempts: 1, results: ['fail', 'ok'] }] }, expected: { log: ['a#1 ok', 'b#1 fail', 'undo a'], outcome: 'compensated' }, why: 'A single blip rolls back the whole saga; one retry would have committed it.' },
  ],
  invalid: [{ name: 'zero attempts', input: { steps: [{ name: 'x', maxAttempts: 0, results: [] }] }, error: 'positive integer', why: 'A step must be tried.' }],
  failureScenarios: ['No retries turns transient errors into rollbacks (the failure case).', 'Retrying non-idempotent steps can double-charge.'],
  alternatives: [
    { name: 'Retry at the transport layer only', tradeoff: 'Invisible to the saga; can hide permanent errors.' },
    { name: 'Manual intervention queue', tradeoff: 'Safe for money; slow.' },
  ],
  complexity: { time: 'O(total attempts + steps)', space: 'O(log)', note: '' },
  mistakes: ['Compensating the step that failed.', 'Retrying forever.', 'Retrying non-idempotent calls without a key.'],
  hints: ['How many tries does each step get?', 'Which steps completed?', 'In which order are they undone?'],
  practice: ['Add backoff times to the log.', 'Make compensations retryable too.'],
  assessment: [
    { competency: 'predictive', prompt: 'Step max 2, results [fail, fail, ok]. Succeeds?', options: ['no', 'yes'], answer: 0, why: 'Only two attempts allowed.' },
    { competency: 'conceptual', prompt: 'Why must retried saga steps be idempotent?', answer: 'A timed-out attempt may have actually succeeded, so retrying must not apply the effect twice.', why: 'Unknown outcomes.' },
  ],
};
