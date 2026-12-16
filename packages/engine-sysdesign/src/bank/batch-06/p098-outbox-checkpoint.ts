import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface CheckpointInput {
  /** Every outbox event up to and including this sequence number is known published. */
  readonly checkpoint: number;
  /** Sequence numbers acknowledged by the broker, in arrival order (may be out of order). */
  readonly acks: ReadonlyArray<number>;
}

export interface CheckpointOutput {
  readonly afterEach: ReadonlyArray<number>;
  readonly final: number;
  /** Acked numbers above the final checkpoint: would be re-published after a restart. */
  readonly pending: ReadonlyArray<number>;
}

export function solve(input: CheckpointInput, rec: Recorder): CheckpointOutput {
  if (!Number.isInteger(input.checkpoint) || input.checkpoint < 0) throw new Error('checkpoint must be a whole number ≥ 0');
  let cp = input.checkpoint;
  const above = new Set<number>();
  const afterEach = input.acks.map((a) => {
    if (!Number.isInteger(a) || a < 1) throw new Error('Sequence numbers start at 1');
    if (a <= cp) {
      rec.step(`ack ${String(a)} ≤ checkpoint ${String(cp)}: duplicate, ignored`, { cp });
      return cp;
    }
    above.add(a);
    while (above.has(cp + 1)) {
      above.delete(cp + 1);
      cp++;
    }
    rec.step(`ack ${String(a)} → checkpoint ${String(cp)}; waiting on gap, held [${[...above].sort((x, y) => x - y).join(', ')}]`, { cp, held: [...above] });
    return cp;
  });
  return { afterEach, final: cp, pending: [...above].sort((x, y) => x - y) };
}

export const p098: BankProblem<CheckpointInput, CheckpointOutput> = {
  id: 'sd-098',
  source: { number: 98, title: 'Advance a Safe Outbox Checkpoint', section: 'Distributed Transactions', topics: ['Transactional Outbox', 'Checkpoints', 'Set', 'Stream Processing'], difficulty: 'Medium', access: 'free' },
  credit: credit(98, 'Advance a Safe Outbox Checkpoint', 'Distributed Transactions'),
  statement:
    'A relay publishes outbox events numbered 1, 2, 3 … in parallel, so the broker’s acknowledgements arrive out of order. The relay saves a checkpoint: the highest n such that every event ≤ n is acknowledged. Starting from a saved checkpoint, process the acks and return the checkpoint after each ack, the final checkpoint and the acked numbers still above it.',
  scenario: 'After a crash the relay restarts from its checkpoint. If the checkpoint ever jumped past an unacknowledged event, that event would never be published.',
  requirements: ['Never skip a gap.', 'Acks at or below the checkpoint are duplicates.', 'Report held acks above the gap.'],
  constraints: ['Sequence numbers start at 1 and have no holes in the outbox itself.'],
  input: '{ checkpoint, acks[] }',
  output: '{ afterEach[], final, pending[] }',
  concepts: ['low-water mark', 'out-of-order acknowledgement', 'at-least-once replay', 'contiguous prefix'],
  prerequisites: ['Problem 94', 'Sets'],
  intuition: 'The checkpoint is the end of the unbroken run of acks. An ack beyond a gap is remembered but cannot move the checkpoint until the gap fills.',
  algorithm: ['For each ack: ignore if ≤ checkpoint.', 'Add to the held set.', 'While checkpoint + 1 is held, advance.'],
  pseudocode: ['for a in acks:', '  if a <= cp: continue', '  held.add(a)', '  while cp + 1 in held: held.remove(cp + 1); cp += 1'],
  solve,
  code: [
    { src: 'if (a <= cp) {', what: 'Duplicate acks.', why: 'Brokers and retries can acknowledge twice.', how: 'Nothing changes.' },
    { src: 'above.add(a);', what: 'Remembers an ack beyond the checkpoint.', why: 'It may become contiguous later.', how: 'A set of held numbers.' },
    { src: 'while (above.has(cp + 1)) {', what: 'Advances over the unbroken run.', why: 'The checkpoint must never pass an unacknowledged event.', how: 'One step at a time while the next is held.', alternative: 'A bitmap window or a min-heap of held numbers does the same with bounded memory.' },
    { src: 'return { afterEach, final: cp, pending: [...above].sort((x, y) => x - y) };', what: 'Reports the outcome.', why: 'Pending events will be published again after a restart (duplicates, not losses).', how: 'Sorted held numbers.' },
  ],
  sample: { checkpoint: 0, acks: [2, 1, 3, 5] },
  cases: [
    { name: 'out-of-order acks', kind: 'example', input: { checkpoint: 0, acks: [2, 1, 3, 5] }, expected: { afterEach: [0, 2, 3, 3], final: 3, pending: [5] }, why: '1 fills the gap; 4 is still missing.' },
    { name: 'duplicate ack', kind: 'edge', input: { checkpoint: 4, acks: [3, 5] }, expected: { afterEach: [4, 5], final: 5, pending: [] }, why: '3 is already covered.' },
    { name: 'one ack never arrives', kind: 'failure', input: { checkpoint: 0, acks: [2, 3, 4] }, expected: { afterEach: [0, 0, 0], final: 0, pending: [2, 3, 4] }, why: 'Event 1 blocks the checkpoint; a restart re-publishes 1–4 (consumers must be idempotent).' },
  ],
  invalid: [{ name: 'zero sequence number', input: { checkpoint: 0, acks: [0] }, error: 'start at 1', why: 'Not an event.' }],
  failureScenarios: ['A permanently failing event pins the checkpoint and the held set grows without bound — move it to a dead-letter store.', 'Saving max(ack) instead of the contiguous prefix loses events on restart.'],
  alternatives: [
    { name: 'Per-row published flag (problem 94)', tradeoff: 'No checkpoint arithmetic; more writes.' },
    { name: 'Publish strictly in order', tradeoff: 'No gaps; much lower throughput.' },
  ],
  complexity: { time: 'O(acks + advance)', space: 'O(held)', note: 'Amortised O(1) per ack.' },
  mistakes: ['Checkpointing the maximum ack.', 'Forgetting held acks when the gap fills.', 'Treating duplicate acks as new.'],
  hints: ['What does the checkpoint promise?', 'What do you do with an ack past a gap?', 'When can you advance?'],
  practice: ['Process acks [3, 1, 2] from checkpoint 0 by hand.', 'Bound memory with a window of 1,000 numbers.'],
  assessment: [
    { competency: 'predictive', prompt: 'Checkpoint 10, acks 12, 11. Final?', options: ['12', '11', '10'], answer: 0, why: '11 fills the gap and 12 follows.' },
    { competency: 'conceptual', prompt: 'Why is a checkpoint that lags behind safe but one that runs ahead is not?', answer: 'Lagging only causes duplicate publishing after restart; running ahead skips events forever.', why: 'At-least-once.' },
  ],
};
