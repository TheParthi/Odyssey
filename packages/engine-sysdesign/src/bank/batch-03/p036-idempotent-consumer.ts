import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface ConsumerInput {
  /** Deliveries in arrival order; at-least-once delivery means some repeat. */
  readonly deliveries: ReadonlyArray<{ readonly messageId: string; readonly account: string; readonly amount: number }>;
}

export interface ConsumerOutput {
  readonly balances: Readonly<Record<string, number>>;
  readonly applied: number;
  readonly duplicates: ReadonlyArray<string>;
}

export function solve(input: ConsumerInput, rec: Recorder): ConsumerOutput {
  const processed = new Set<string>();
  const balances: Record<string, number> = {};
  const duplicates: string[] = [];
  for (const d of input.deliveries) {
    if (!Number.isInteger(d.amount)) throw new Error(`${d.messageId}: amounts are whole cents`);
    if (processed.has(d.messageId)) {
      duplicates.push(d.messageId);
      rec.step(`${d.messageId} again → skip (already applied)`, { balances: { ...balances } });
      continue;
    }
    balances[d.account] = (balances[d.account] ?? 0) + d.amount;
    processed.add(d.messageId);
    rec.step(`${d.messageId}: ${d.account} ${d.amount >= 0 ? '+' : ''}${String(d.amount)} → ${String(balances[d.account])}`, { balances: { ...balances } });
  }
  return { balances, applied: processed.size, duplicates };
}

const d = (messageId: string, account: string, amount: number) => ({ messageId, account, amount });

export const p036: BankProblem<ConsumerInput, ConsumerOutput> = {
  id: 'sd-036',
  source: { number: 36, title: 'Build an Idempotent Consumer', section: 'Communication Patterns', topics: ['Delivery Semantics', 'Idempotency', 'Hash Set'], difficulty: 'Easy', access: 'free' },
  credit: credit(36, 'Build an Idempotent Consumer', 'Communication Patterns'),
  statement:
    'A broker delivers account-credit messages at least once, so some arrive more than once. Apply each message id exactly once: keep the set of processed ids and skip repeats. Return final balances (in cents), how many messages were applied, and the ids skipped as duplicates, in order.',
  scenario: 'A consumer crashed after crediting an account but before acknowledging the message; the broker redelivered it and the customer was paid twice.',
  requirements: ['Deduplicate by message id, not by content (two genuine credits can be equal).', 'Record the id together with the effect.', 'Whole cents only.'],
  constraints: ['One consumer; the processed set is never trimmed in this exercise.'],
  input: '{ deliveries: [{ messageId, account, amount }] }',
  output: '{ balances, applied, duplicates }',
  concepts: ['at-least-once delivery', 'idempotent consumers', 'deduplication by id', 'effectively-once'],
  prerequisites: ['Problem 22 (idempotency keys)'],
  intuition: 'You cannot stop the broker repeating itself, but you can remember what you already did.',
  algorithm: ['For each delivery: if its id was processed, skip.', 'Else apply the credit and remember the id.'],
  pseudocode: ['for m in deliveries:', '  if m.id in done: skip', '  apply(m); done.add(m.id)'],
  solve,
  code: [
    { src: "if (!Number.isInteger(d.amount)) throw new Error(`${d.messageId}: amounts are whole cents`);", what: 'Money as integer cents.', why: 'Floating-point money accumulates rounding errors.', how: 'Refuses fractional amounts.' },
    { src: 'if (processed.has(d.messageId)) {', what: 'The duplicate check.', why: 'Redeliveries carry the same id.', how: 'A hash-set lookup.', alternative: 'Make the operation itself idempotent (e.g. "set balance to X at version V") — no set needed, but not every operation can be phrased that way.' },
    { src: 'balances[d.account] = (balances[d.account] ?? 0) + d.amount;', what: 'The side effect.', why: 'This is what must happen exactly once.', how: 'In a real system this update and the next line must commit in one transaction.' },
    { src: 'processed.add(d.messageId);', what: 'Remembers the id.', why: 'Without it the next redelivery applies again.', how: 'Atomic with the effect, or a crash between them recreates the double credit.' },
  ],
  sample: { deliveries: [d('m1', 'alice', 500), d('m2', 'bob', 200), d('m1', 'alice', 500), d('m3', 'alice', 500)] },
  cases: [
    { name: 'a redelivery is skipped', kind: 'example', input: { deliveries: [d('m1', 'alice', 500), d('m2', 'bob', 200), d('m1', 'alice', 500)] }, expected: { balances: { alice: 500, bob: 200 }, applied: 2, duplicates: ['m1'] }, why: 'Alice credited once.' },
    { name: 'equal content, different ids', kind: 'edge', input: { deliveries: [d('m1', 'alice', 500), d('m2', 'alice', 500)] }, expected: { balances: { alice: 1000 }, applied: 2, duplicates: [] }, why: 'Two genuine credits — content-based dedupe would lose one.' },
    { name: 'a burst of redeliveries after a crash', kind: 'failure', input: { deliveries: [d('a', 'x', 100), d('b', 'x', -30), d('a', 'x', 100), d('b', 'x', -30), d('a', 'x', 100)] }, expected: { balances: { x: 70 }, applied: 2, duplicates: ['a', 'b', 'a'] }, why: 'The balance is right whatever the broker repeats.' },
  ],
  invalid: [{ name: 'fractional cents', input: { deliveries: [d('m', 'a', 1.5)] }, error: 'whole cents', why: 'Money in integers.' }],
  failureScenarios: ['Recording the id in a different store from the balance means a crash between the two writes loses or duplicates the effect.', 'An unbounded processed set grows forever; trimming it opens a window for very late duplicates.'],
  alternatives: [
    { name: 'Exactly-once broker features (transactions)', tradeoff: 'Kafka transactions cover read-process-write within Kafka; effects in external systems still need idempotency.' },
    { name: 'Natural idempotency', tradeoff: 'Upserts and absolute sets need no dedupe store.' },
  ],
  complexity: { time: 'O(1) per delivery', space: 'O(distinct ids)', note: '' },
  mistakes: ['Deduplicating by content.', 'Storing the id after acknowledging.', 'Using floats for money.'],
  hints: ['What is the same about a message and its redelivery?', 'What must you remember?', 'In what order do you apply and remember?'],
  practice: ['Add a retention window for processed ids and find an input that breaks.', 'Rewrite the effect as "set balance to X at version V" and drop the set.'],
  assessment: [
    { competency: 'conceptual', prompt: 'Why is "exactly once" usually built as at-least-once plus idempotency?', answer: 'Networks and crashes make it impossible to guarantee a single delivery, but repeated deliveries can be made harmless.', why: 'Delivery semantics.' },
    { competency: 'diagnostic', prompt: 'Rare double credits happen only during deploys. Where is the bug likely?', answer: 'The processed-id write and the balance update are not atomic, so a consumer killed between them reapplies on redelivery.', why: 'Atomicity.' },
  ],
};
