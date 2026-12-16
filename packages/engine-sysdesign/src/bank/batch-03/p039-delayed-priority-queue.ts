import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type QueueOp =
  | { readonly op: 'enqueue'; readonly id: string; readonly priority: number; readonly availableAt: number }
  | { readonly op: 'poll'; readonly at: number };

/** One entry per poll: the message delivered, or null if none is available yet. */
export type QueueOutput = ReadonlyArray<string | null>;

interface Item { readonly id: string; readonly priority: number; readonly availableAt: number; readonly seq: number }

/** True when a should be delivered before b: higher priority, then earlier availability, then first enqueued. */
const before = (a: Item, b: Item): boolean =>
  a.priority !== b.priority ? a.priority > b.priority : a.availableAt !== b.availableAt ? a.availableAt < b.availableAt : a.seq < b.seq;

export function solve(ops: ReadonlyArray<QueueOp>, rec: Recorder): QueueOutput {
  const items: Item[] = [];
  const ids = new Set<string>();
  const out: Array<string | null> = [];
  let seq = 0;
  for (const o of ops) {
    if (o.op === 'enqueue') {
      if (ids.has(o.id)) throw new Error(`Duplicate message id ${o.id}`);
      if (!Number.isInteger(o.priority)) throw new Error(`${o.id}: priority must be a whole number`);
      ids.add(o.id);
      items.push({ id: o.id, priority: o.priority, availableAt: o.availableAt, seq: seq++ });
      rec.step(`enqueue ${o.id} (priority ${String(o.priority)}, available at ${String(o.availableAt)})`, { waiting: items.map((i) => i.id) });
      continue;
    }
    let best: Item | null = null;
    for (const it of items) if (it.availableAt <= o.at && (best === null || before(it, best))) best = it;
    if (best !== null) items.splice(items.indexOf(best), 1);
    out.push(best?.id ?? null);
    rec.step(`poll at ${String(o.at)}: ${best === null ? 'nothing available yet' : `deliver ${best.id}`} (still waiting: ${items.map((i) => i.id).join(', ') || 'none'})`, { delivered: best?.id ?? null });
  }
  return out;
}

const enq = (id: string, priority: number, availableAt: number): QueueOp => ({ op: 'enqueue', id, priority, availableAt });
const poll = (at: number): QueueOp => ({ op: 'poll', at });

export const p039: BankProblem<ReadonlyArray<QueueOp>, QueueOutput> = {
  id: 'sd-039',
  source: { number: 39, title: 'Design a Delayed Priority Queue', section: 'Communication Patterns', topics: ['Message Queues', 'Priority Queue', 'Scheduling'], difficulty: 'Medium', access: 'free' },
  credit: credit(39, 'Design a Delayed Priority Queue', 'Communication Patterns'),
  statement:
    'Messages have a priority and a time before which they must not be delivered. A poll at time t delivers (and removes) the available message (availableAt ≤ t) with the highest priority; ties go to the earliest availableAt, then to whichever was enqueued first. ' +
    'If none is available, the poll returns null. Process enqueue and poll operations in order.',
  scenario: 'A notification service schedules reminders ("send at 09:00") and also has urgent password-reset emails. A reset due now must jump ahead of a reminder due now, but no reminder may go out early.',
  requirements: ['Never deliver before availableAt.', 'Priority first, then availability time, then enqueue order.', 'Duplicate ids are refused.'],
  constraints: ['Single consumer; small queues (a linear scan is acceptable here).'],
  input: '(enqueue { id, priority, availableAt } | poll { at })[]',
  output: '(string | null)[] — one per poll',
  concepts: ['delayed delivery', 'priority queues', 'stable tie-breaking', 'starvation'],
  prerequisites: ['Heaps (conceptually)'],
  intuition: 'Two filters in order: first "is it allowed yet?", then "which allowed one matters most?".',
  algorithm: ['On poll, consider only messages with availableAt ≤ t.', 'Pick the best by priority, then availableAt, then enqueue order.', 'Remove and return it, or null.'],
  pseudocode: ['avail = [m for m in q if m.availableAt <= t]', 'best = min(avail, key = (-priority, availableAt, seq))', 'remove best; return best or null'],
  solve,
  code: [
    { src: 'a.priority !== b.priority ? a.priority > b.priority : a.availableAt !== b.availableAt ? a.availableAt < b.availableAt : a.seq < b.seq;', what: 'The full ordering rule.', why: 'Ties must be broken deterministically or delivery order looks random.', how: 'Compares priority, then time, then a sequence number assigned at enqueue.' },
    { src: 'items.push({ id: o.id, priority: o.priority, availableAt: o.availableAt, seq: seq++ });', what: 'Stores the message with its enqueue order.', why: 'The sequence number makes equal messages first-in, first-out.', how: 'seq increases with every enqueue.' },
    { src: 'for (const it of items) if (it.availableAt <= o.at && (best === null || before(it, best))) best = it;', what: 'Finds the best available message.', why: 'Delayed messages are invisible until their time.', how: 'Linear scan.', alternative: 'Two heaps: a delay heap by availableAt that moves due messages into a ready heap by priority — O(log n) per operation, what real brokers do.' },
    { src: 'if (best !== null) items.splice(items.indexOf(best), 1);', what: 'Removes the delivered message.', why: 'Each message is delivered once.', how: 'Visibility timeouts and redelivery are problem 40.' },
  ],
  sample: [enq('reminder', 1, 0), enq('reset', 9, 0), enq('later', 9, 100), poll(0), poll(0), poll(50), poll(100)],
  cases: [
    { name: 'urgent first, delayed held back', kind: 'example', input: [enq('reminder', 1, 0), enq('reset', 9, 0), enq('later', 9, 100), poll(0), poll(0), poll(50), poll(100)], expected: ['reset', 'reminder', null, 'later'], why: '"later" has top priority but is not due until 100.' },
    { name: 'ties: earlier due, then FIFO', kind: 'edge', input: [enq('b', 5, 10), enq('a', 5, 5), enq('c', 5, 5), poll(20), poll(20), poll(20)], expected: ['a', 'c', 'b'], why: 'Same priority: a and c were due first; a enqueued before c.' },
    { name: 'low priority starves under load', kind: 'failure', input: [enq('low', 0, 0), enq('h1', 5, 0), poll(1), enq('h2', 5, 1), poll(2), enq('h3', 5, 2), poll(3)], expected: ['h1', 'h2', 'h3'], why: 'A steady stream of high priority keeps "low" waiting forever — the case for ageing.' },
  ],
  invalid: [{ name: 'duplicate id', input: [enq('x', 1, 0), enq('x', 2, 0)], error: 'Duplicate', why: 'Ids identify messages.' }],
  failureScenarios: ['Starvation of low-priority work (see the failure case).', 'Clock differences between producers and the queue make "available at" fire early or late.'],
  alternatives: [
    { name: 'Separate queues per priority', tradeoff: 'Simple and common; needs a policy for how often to serve each queue.' },
    { name: 'Priority ageing', tradeoff: 'Raises priority with waiting time so nothing starves; ordering becomes time-dependent.' },
  ],
  complexity: { time: 'O(n) per poll here; O(log n) with two heaps', space: 'O(n)', note: '' },
  mistakes: ['Delivering delayed messages early.', 'Non-deterministic ties.', 'Ignoring starvation.'],
  hints: ['Filter first: which messages may go now?', 'Then order: what makes one more urgent?', 'What breaks a tie?'],
  practice: ['Implement the two-heap version and check it gives the same outputs.', 'Add ageing: +1 priority per 60 s waited.'],
  assessment: [
    { competency: 'predictive', prompt: 'A (priority 1, due 0), B (priority 7, due 10). Poll at 5?', options: ['A', 'B', 'null'], answer: 0, why: 'B is not due.' },
    { competency: 'conceptual', prompt: 'Why add an enqueue sequence number?', answer: 'To break ties deterministically (first in, first out) when priority and due time are equal.', why: 'Stable ordering.' },
  ],
};
