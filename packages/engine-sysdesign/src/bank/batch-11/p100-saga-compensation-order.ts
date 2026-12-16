import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface SagaStep { readonly name: string; readonly compensate: string | null; readonly status: 'done' | 'failed' | 'not-run' }

export interface SagaInput { readonly steps: ReadonlyArray<SagaStep> }

export interface SagaOutput { readonly outcome: 'committed' | 'compensated'; readonly plan: ReadonlyArray<string> }

export function solve(input: SagaInput, rec: Recorder): SagaOutput {
  const rank = { done: 0, failed: 1, 'not-run': 2 } as const;
  input.steps.forEach((s, i) => {
    const prev = input.steps[i - 1];
    if (prev !== undefined && (rank[s.status] < rank[prev.status] || (s.status === 'failed' && prev.status === 'failed'))) throw new Error(`Step ${s.name} cannot be ${s.status} after a ${prev.status} step`);
  });
  const failedAt = input.steps.findIndex((s) => s.status === 'failed');
  if (failedAt < 0) { rec.step('Every step succeeded: nothing to compensate', {}); return { outcome: 'committed', plan: [] }; }
  const plan: string[] = [];
  for (let i = failedAt - 1; i >= 0; i--) {
    const s = input.steps[i];
    if (s === undefined) continue;
    if (s.compensate !== null) plan.push(s.compensate);
    rec.step(`${s.name}: ${s.compensate ?? 'no compensation (cannot be undone)'}`, { plan: [...plan] });
  }
  return { outcome: 'compensated', plan };
}

const st = (name: string, compensate: string | null, status: SagaStep['status']): SagaStep => ({ name, compensate, status });

export const p100: BankProblem<SagaInput, SagaOutput> = {
  id: 'sd-100',
  source: { number: 100, title: 'Build a Saga Compensation Order', section: 'Distributed Transactions', topics: ['Saga Pattern', 'Distributed Transactions', 'Simulation', 'Reverse Traversal'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(100, 'Build a Saga Compensation Order', 'Distributed Transactions'),
  statement:
    'A saga runs local steps in order; each may name a compensating action (or null if it cannot be undone). Step statuses must read: some "done", then at most one "failed", then only "not-run". If nothing failed the saga is committed. Otherwise compensate every done step before the failure in reverse order, skipping steps without a compensation. ' +
    'Return the outcome and the compensation plan.',
  scenario: 'Booking a trip reserves a hotel, charges a card, then books a flight. The flight is full, so the card is refunded and the hotel released — newest first, like unwinding a stack.',
  requirements: ['Reverse order.', 'The failed step itself is not compensated.', 'Malformed status sequences refused.'],
  constraints: ['Compensations are assumed to succeed (see problem 101 for retries).'],
  input: '{ steps: [{ name, compensate | null, status }] }',
  output: '{ outcome, plan }',
  concepts: ['sagas', 'compensating transactions', 'reverse traversal', 'irreversible steps'],
  prerequisites: ['Problem 93 (two-phase commit)'],
  intuition: 'Undo in the opposite order you did things, like taking off socks after shoes — later steps may depend on earlier ones still being in place.',
  algorithm: ['Validate statuses.', 'Find the failed step.', 'Walk backwards collecting compensations.'],
  pseudocode: ['f = index of failed', 'for i = f−1 down to 0: if comp[i]: plan += comp[i]'],
  solve,
  code: [
    { src: 'if (prev !== undefined && (rank[s.status] < rank[prev.status] || (s.status === \'failed\' && prev.status === \'failed\'))) throw new Error', what: 'Status sanity check.', why: 'A saga stops at its first failure, so a later done step is impossible.', how: 'Statuses never go back in rank.' },
    { src: "if (failedAt < 0) { rec.step('Every step succeeded: nothing to compensate', {}); return { outcome: 'committed', plan: [] }; }", what: 'Happy path.', why: 'Nothing to undo.', how: 'No failed step.' },
    { src: 'for (let i = failedAt - 1; i >= 0; i--) {', what: 'Reverse traversal.', why: 'Later steps may depend on earlier ones.', how: 'From just before the failure back to the start.' },
    { src: 'if (s.compensate !== null) plan.push(s.compensate);', what: 'Skips irreversible steps.', why: 'Some effects (an email) cannot be taken back.', how: 'Null means nothing to run.', alternative: 'Put irreversible steps after the pivot step so they only run once the saga can no longer fail.' },
  ],
  sample: { steps: [st('reserve-stock', 'release-stock', 'done'), st('charge-card', 'refund-card', 'done'), st('send-receipt', null, 'done'), st('book-courier', 'cancel-courier', 'failed'), st('notify', null, 'not-run')] },
  cases: [
    { name: 'courier fails', kind: 'example', input: { steps: [st('reserve-stock', 'release-stock', 'done'), st('charge-card', 'refund-card', 'done'), st('send-receipt', null, 'done'), st('book-courier', 'cancel-courier', 'failed'), st('notify', null, 'not-run')] }, expected: { outcome: 'compensated', plan: ['refund-card', 'release-stock'] }, why: 'The receipt cannot be unsent.' },
    { name: 'all done', kind: 'edge', input: { steps: [st('a', 'undo-a', 'done'), st('b', 'undo-b', 'done')] }, expected: { outcome: 'committed', plan: [] }, why: 'Nothing failed.' },
    { name: 'irreversible step ran too early', kind: 'failure', input: { steps: [st('send-confirmation-sms', null, 'done'), st('charge-card', 'refund-card', 'failed')] }, expected: { outcome: 'compensated', plan: [] }, why: 'The customer already got “order confirmed” and nothing can retract it — irreversible steps belong at the end.' },
  ],
  invalid: [{ name: 'done after failed', input: { steps: [st('a', null, 'failed'), st('b', null, 'done')] }, error: 'cannot be done after', why: 'The saga stops at the failure.' }],
  failureScenarios: ['Irreversible steps before the risky ones cannot be compensated (the failure case).', 'Compensations themselves can fail and need retries.'],
  alternatives: [
    { name: 'Two-phase commit', tradeoff: 'Atomic; blocks and couples services.' },
    { name: 'Orchestrator vs choreography', tradeoff: 'Central visibility vs looser coupling.' },
  ],
  complexity: { time: 'O(steps)', space: 'O(steps)', note: '' },
  mistakes: ['Compensating in forward order.', 'Compensating the failed step.', 'Forgetting irreversible steps.'],
  hints: ['Which step failed?', 'Which steps finished before it?', 'In which order do you undo them?'],
  practice: ['Reorder the sample so the receipt is sent last.', 'Add a pivot step after which failures are retried, not compensated.'],
  assessment: [
    { competency: 'predictive', prompt: 'A(done, undoA), B(done, undoB), C(failed). Plan?', options: ['undoB, undoA', 'undoA, undoB', 'undoC, undoB, undoA'], answer: 0, why: 'Reverse, excluding C.' },
    { competency: 'conceptual', prompt: 'Why compensate in reverse order?', answer: 'Later steps may rely on earlier ones, so they must be undone while their prerequisites still exist.', why: 'Dependencies.' },
  ],
};
