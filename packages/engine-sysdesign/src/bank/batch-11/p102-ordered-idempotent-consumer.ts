import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface ConsumerInput { readonly deliveries: ReadonlyArray<{ readonly agg: string; readonly seq: number }> }

export interface ConsumerOutput {
  readonly log: ReadonlyArray<string>;
  readonly last: Readonly<Record<string, number>>;
  readonly waiting: ReadonlyArray<string>;
}

export function solve(input: ConsumerInput, rec: Recorder): ConsumerOutput {
  const last = new Map<string, number>();
  const buffered = new Map<string, Set<number>>();
  const log = input.deliveries.map(({ agg, seq }) => {
    if (!Number.isInteger(seq) || seq < 1) throw new Error('Sequence numbers start at 1');
    const done = last.get(agg) ?? 0;
    const buf = buffered.get(agg) ?? new Set<number>();
    buffered.set(agg, buf);
    let out: string;
    if (seq <= done || buf.has(seq)) out = `duplicate ${agg}#${String(seq)}`;
    else if (seq > done + 1) { buf.add(seq); out = `buffer ${agg}#${String(seq)}`; }
    else {
      const applied = [seq];
      let next = seq + 1;
      while (buf.delete(next)) { applied.push(next); next++; }
      last.set(agg, next - 1);
      out = `apply ${applied.map((n) => `${agg}#${String(n)}`).join(',')}`;
    }
    rec.step(out, { agg, last: last.get(agg) ?? 0 });
    return out;
  });
  const waiting = [...buffered].flatMap(([a, s]) => [...s].sort((x, y) => x - y).map((n) => `${a}#${String(n)}`)).sort();
  return { log, last: Object.fromEntries(last), waiting };
}

const d = (agg: string, seq: number) => ({ agg, seq });

export const p102: BankProblem<ConsumerInput, ConsumerOutput> = {
  id: 'sd-102',
  source: { number: 102, title: 'Consume Outbox Events Idempotently and in Order', section: 'Distributed Transactions', topics: ['Transactional Outbox', 'Idempotency', 'Event Ordering', 'State Machine'], difficulty: 'Hard', access: 'premium' },
  credit: premiumCredit(102, 'Consume Outbox Events Idempotently and in Order', 'Distributed Transactions'),
  statement:
    'Events from an outbox carry an aggregate id and a per-aggregate sequence number starting at 1. Delivery is at-least-once and may reorder. For each delivery: if it was already applied or is already buffered, log "duplicate a#n"; if it is ahead of the next expected number, buffer it ("buffer a#n"); if it is the next one, apply it and then every buffered successor in order ("apply a#n,a#n+1,…"). ' +
    'Return the log, the last applied number per aggregate, and the still-buffered events sorted.',
  scenario: 'An order service emits created → paid → shipped. A warehouse consumer must never ship before payment, and a redelivered “paid” must not trigger a second packing slip.',
  requirements: ['Per-aggregate order.', 'Exactly-once effect.', 'Gaps wait instead of skipping.'],
  constraints: ['Aggregates are independent.'],
  input: '{ deliveries: [{ agg, seq }] }',
  output: '{ log, last, waiting }',
  concepts: ['idempotent consumers', 'per-key ordering', 'reorder buffers', 'at-least-once delivery'],
  prerequisites: ['Problem 94 (outbox relay)', 'Problem 99'],
  intuition: 'Keep a bookmark per order: “I have handled up to n.” Old numbers are repeats; the next number is handled at once (with any early arrivals it unlocks); later numbers wait their turn.',
  algorithm: ['seq ≤ last or buffered → duplicate.', 'seq > last + 1 → buffer.', 'seq = last + 1 → apply and drain the buffer.'],
  pseudocode: ['if seq <= last[a] or seq in buf[a]: duplicate', 'elif seq > last[a] + 1: buf[a].add(seq)', 'else: apply; while last+1 in buf: apply'],
  solve,
  code: [
    { src: 'if (seq <= done || buf.has(seq)) out = `duplicate ${agg}#${String(seq)}`;', what: 'Idempotency.', why: 'Redeliveries must have no second effect.', how: 'Already applied or already waiting.' },
    { src: 'else if (seq > done + 1) { buf.add(seq); out = `buffer ${agg}#${String(seq)}`; }', what: 'Reorder buffer.', why: 'Applying out of order could ship before payment.', how: 'Hold until the gap fills.' },
    { src: 'while (buf.delete(next)) { applied.push(next); next++; }', what: 'Drains successors.', why: 'Filling a gap may unlock several waiting events.', how: 'Consecutive numbers.' },
    { src: 'last.set(agg, next - 1);', what: 'Advances the bookmark.', why: 'It must be stored atomically with the effects in a real system.', how: 'Highest applied number.', alternative: 'Partitioning by aggregate in the broker (Kafka keys) preserves order so only dedup is needed.' },
  ],
  sample: { deliveries: [d('o1', 1), d('o1', 3), d('o2', 1), d('o1', 1), d('o1', 2), d('o2', 3), d('o1', 4)] },
  cases: [
    { name: 'reordered and duplicated', kind: 'example', input: { deliveries: [d('o1', 1), d('o1', 3), d('o2', 1), d('o1', 1), d('o1', 2), d('o2', 3), d('o1', 4)] }, expected: { log: ['apply o1#1', 'buffer o1#3', 'apply o2#1', 'duplicate o1#1', 'apply o1#2,o1#3', 'buffer o2#3', 'apply o1#4'], last: { o1: 4, o2: 1 }, waiting: ['o2#3'] }, why: 'o2#2 never arrived.' },
    { name: 'nothing delivered', kind: 'edge', input: { deliveries: [] }, expected: { log: [], last: {}, waiting: [] }, why: 'Empty.' },
    { name: 'a lost event stalls the aggregate', kind: 'failure', input: { deliveries: [d('o9', 2), d('o9', 3), d('o9', 3)] }, expected: { log: ['buffer o9#2', 'buffer o9#3', 'duplicate o9#3'], last: {}, waiting: ['o9#2', 'o9#3'] }, why: 'Event 1 is missing, so nothing for o9 can proceed: alert and replay it from the outbox.' },
  ],
  invalid: [{ name: 'sequence zero', input: { deliveries: [d('a', 0)] }, error: 'start at 1', why: 'Numbering starts at 1.' }],
  failureScenarios: ['A permanently missing event blocks its aggregate (the failure case).', 'Saving the bookmark separately from the effect breaks exactly-once.'],
  alternatives: [
    { name: 'Dedup only, ignore order', tradeoff: 'Simpler; wrong for state machines.' },
    { name: 'Single partition per aggregate', tradeoff: 'Order from the broker; hot aggregates limit throughput.' },
  ],
  complexity: { time: 'O(deliveries)', space: 'O(aggregates + buffered)', note: 'Amortised: each event is buffered and drained once.' },
  mistakes: ['Applying early events immediately.', 'Treating a buffered duplicate as new.', 'One global sequence for all aggregates.'],
  hints: ['What is the next expected number?', 'Is this one older, next, or ahead?', 'What does filling a gap unlock?'],
  practice: ['Add a timeout after which a gap is reported.', 'Persist last + effects in one transaction (pseudo-code).'],
  assessment: [
    { competency: 'predictive', prompt: 'last a = 2, buffer {4, 5}. Deliver a#3. Log?', options: ['apply a#3,a#4,a#5', 'apply a#3', 'buffer a#3'], answer: 0, why: 'Drains 4 and 5.' },
    { competency: 'conceptual', prompt: 'Why is sequence-number dedup per aggregate enough for idempotency?', answer: 'Each aggregate’s events are numbered consecutively, so any number at or below the bookmark has already been applied.', why: 'Monotonic bookmark.' },
  ],
};
