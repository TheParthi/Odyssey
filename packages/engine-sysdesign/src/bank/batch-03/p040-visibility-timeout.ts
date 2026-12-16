import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type VisOp =
  | { readonly t: number; readonly op: 'receive'; readonly consumer: string }
  | { readonly t: number; readonly op: 'delete'; readonly consumer: string; readonly id: string };

export interface VisInput {
  /** Message ids, in queue order. */
  readonly messages: ReadonlyArray<string>;
  readonly visibilityTimeout: number;
  /** After this many receives without a delete, the message goes to the dead-letter queue. */
  readonly maxReceives: number;
  readonly ops: ReadonlyArray<VisOp>;
}

export type VisResult =
  | { readonly op: 'receive'; readonly id: string | null; readonly receiveCount: number }
  | { readonly op: 'delete'; readonly ok: boolean };

export interface VisOutput {
  readonly results: ReadonlyArray<VisResult>;
  readonly deadLettered: ReadonlyArray<string>;
}

export function solve(input: VisInput, rec: Recorder): VisOutput {
  if (!(input.visibilityTimeout > 0) || !Number.isInteger(input.maxReceives) || input.maxReceives < 1) throw new Error('visibilityTimeout must be positive and maxReceives a whole number ≥ 1');
  const msgs = input.messages.map((id) => ({ id, invisibleUntil: -Infinity, receives: 0, holder: null as string | null }));
  const deadLettered: string[] = [];
  const results: VisResult[] = [];
  let last = -Infinity;
  for (const o of input.ops) {
    if (o.t < last) throw new Error('Operations must be in time order');
    last = o.t;
    if (o.op === 'delete') {
      const i = msgs.findIndex((m) => m.id === o.id);
      const m = msgs[i];
      const ok = m !== undefined && m.holder === o.consumer && o.t < m.invisibleUntil;
      if (ok) msgs.splice(i, 1);
      results.push({ op: 'delete', ok });
      rec.step(`t=${String(o.t)} ${o.consumer} deletes ${o.id}: ${ok ? 'done' : 'refused — its lease expired or another consumer now holds it'}`, { remaining: msgs.map((x) => x.id) });
      continue;
    }
    let m = msgs.find((x) => o.t >= x.invisibleUntil);
    while (m !== undefined && m.receives >= input.maxReceives) {
      deadLettered.push(m.id);
      msgs.splice(msgs.indexOf(m), 1);
      rec.step(`t=${String(o.t)} ${m.id} received ${String(m.receives)} times without success → dead-letter queue`, { deadLettered: [...deadLettered] });
      m = msgs.find((x) => o.t >= x.invisibleUntil);
    }
    if (m === undefined) { results.push({ op: 'receive', id: null, receiveCount: 0 }); rec.step(`t=${String(o.t)} ${o.consumer} receives nothing (all in flight or empty)`, {}); continue; }
    m.receives++;
    m.holder = o.consumer;
    m.invisibleUntil = o.t + input.visibilityTimeout;
    results.push({ op: 'receive', id: m.id, receiveCount: m.receives });
    rec.step(`t=${String(o.t)} ${o.consumer} receives ${m.id} (receive #${String(m.receives)}), hidden until ${String(m.invisibleUntil)}`, { id: m.id, invisibleUntil: m.invisibleUntil });
  }
  return { results, deadLettered };
}

const rcv = (t: number, consumer: string): VisOp => ({ t, op: 'receive', consumer });
const del = (t: number, consumer: string, id: string): VisOp => ({ t, op: 'delete', consumer, id });

export const p040: BankProblem<VisInput, VisOutput> = {
  id: 'sd-040',
  source: { number: 40, title: 'Simulate a Queue Visibility Timeout', section: 'Communication Patterns', topics: ['Message Queues', 'Visibility Timeout', 'Simulation'], difficulty: 'Medium', access: 'free' },
  credit: credit(40, 'Simulate a Queue Visibility Timeout', 'Communication Patterns'),
  statement:
    'In a queue with visibility timeouts, receiving a message hides it from other consumers for visibilityTimeout seconds instead of removing it. The receiver deletes it when done; if it does not delete in time, the message reappears and can be received again. ' +
    'A delete succeeds only from the consumer that currently holds the message, before its timeout. A message already received maxReceives times is moved to a dead-letter queue instead of being delivered again. Simulate the operations.',
  scenario: 'A video-transcoding job takes 90 s but the queue’s visibility timeout is 30 s. Every job is processed three times by three workers and then dead-lettered, although each worker was healthy.',
  requirements: ['Receive returns the first visible message in queue order.', 'Visible again exactly at receive time + timeout.', 'Late or foreign deletes fail.', 'Dead-letter at the moment it would be received for the (maxReceives + 1)-th time.'],
  constraints: ['Operations in time order; one queue.'],
  input: '{ messages, visibilityTimeout, maxReceives, ops: (receive { t, consumer } | delete { t, consumer, id })[] }',
  output: '{ results: per op, deadLettered }',
  concepts: ['visibility timeout (lease)', 'at-least-once delivery', 'receive count and DLQ', 'work longer than the lease'],
  prerequisites: ['Problem 35 (retry outcomes)', 'Problem 36 (idempotent consumer)'],
  intuition: 'Receiving is borrowing with a deadline. Finish and delete before the deadline, or the queue assumes you died and lends the message to someone else.',
  algorithm: ['receive: find the first visible message; dead-letter it instead if it has used up its receives; otherwise hide it, record the holder, count it.', 'delete: succeed only for the current holder before the timeout.'],
  pseudocode: ['receive(t, c):', '  m = first visible', '  while m and m.receives >= max: dlq(m); m = next visible', '  m.receives++; m.holder = c; m.hiddenUntil = t + T', 'delete(t, c, id): ok = m.holder == c and t < m.hiddenUntil'],
  solve,
  code: [
    { src: 'const ok = m !== undefined && m.holder === o.consumer && o.t < m.invisibleUntil;', what: 'Validates a delete.', why: 'After the lease expires another consumer may hold the message; an old holder must not delete work in someone else’s hands.', how: 'Real queues enforce this with a receipt handle issued per receive.' },
    { src: 'let m = msgs.find((x) => o.t >= x.invisibleUntil);', what: 'The first visible message.', why: 'Hidden messages are leased to someone else.', how: 'Visible again exactly at the timeout.' },
    { src: 'while (m !== undefined && m.receives >= input.maxReceives) {', what: 'Dead-letters exhausted messages.', why: 'A message that keeps coming back is either poison or too slow; endless redelivery wastes workers.', how: 'Checked at the moment it would be handed out again.' },
    { src: 'm.invisibleUntil = o.t + input.visibilityTimeout;', what: 'Starts the lease.', why: 'Gives the consumer time to finish without others duplicating the work.', how: 'A real consumer can extend it (heartbeat) for long jobs.', alternative: 'Set a very long timeout — fewer duplicates, but a crashed worker’s message waits that long to be retried.' },
  ],
  sample: { messages: ['job1'], visibilityTimeout: 30, maxReceives: 2, ops: [rcv(0, 'w1'), rcv(10, 'w2'), rcv(30, 'w2'), del(90, 'w1', 'job1'), rcv(60, 'w3')].sort((a, b) => a.t - b.t) },
  cases: [
    { name: 'normal processing', kind: 'example', input: { messages: ['a', 'b'], visibilityTimeout: 30, maxReceives: 3, ops: [rcv(0, 'w1'), rcv(1, 'w2'), del(10, 'w1', 'a'), rcv(11, 'w1')] }, expected: { results: [{ op: 'receive', id: 'a', receiveCount: 1 }, { op: 'receive', id: 'b', receiveCount: 1 }, { op: 'delete', ok: true }, { op: 'receive', id: null, receiveCount: 0 }], deadLettered: [] }, why: 'b is still leased to w2 at 11.' },
    { name: 'job longer than the timeout', kind: 'failure', input: { messages: ['video'], visibilityTimeout: 30, maxReceives: 2, ops: [rcv(0, 'w1'), rcv(30, 'w2'), rcv(60, 'w3'), del(90, 'w1', 'video')] }, expected: { results: [{ op: 'receive', id: 'video', receiveCount: 1 }, { op: 'receive', id: 'video', receiveCount: 2 }, { op: 'receive', id: null, receiveCount: 0 }, { op: 'delete', ok: false }], deadLettered: ['video'] }, why: 'Reappears at 30, dead-lettered at 60; w1’s late delete is refused.' },
    { name: 'empty queue', kind: 'edge', input: { messages: [], visibilityTimeout: 5, maxReceives: 1, ops: [rcv(0, 'w')] }, expected: { results: [{ op: 'receive', id: null, receiveCount: 0 }], deadLettered: [] }, why: 'Nothing to give.' },
  ],
  invalid: [{ name: 'zero timeout', input: { messages: ['a'], visibilityTimeout: 0, maxReceives: 1, ops: [] }, error: 'visibilityTimeout', why: 'Every message would be visible to everyone at once.' }],
  failureScenarios: ['Timeout shorter than processing time: duplicates and eventual dead-lettering of healthy work (the failure case).', 'A consumer that crashes after the side effect but before delete causes a redelivery — consumers must be idempotent.'],
  alternatives: [
    { name: 'Lease extension (heartbeats)', tradeoff: 'Long jobs keep their lease; the consumer must keep calling the queue.' },
    { name: 'Ack-based brokers (consumer offsets)', tradeoff: 'Order per partition with offsets instead of per-message leases; a slow message blocks its partition.' },
  ],
  complexity: { time: 'O(n) per operation', space: 'O(n)', note: 'n messages; real queues index by visibility time.' },
  mistakes: ['Treating receive as remove.', 'Allowing deletes after the lease expired.', 'Setting the timeout below the processing time.'],
  hints: ['What happens to a message when it is received?', 'When does it come back?', 'Who is allowed to delete it?'],
  practice: ['Add an "extend" operation that pushes invisibleUntil forward for the current holder.', 'Find the smallest timeout for which the video job is processed exactly once.'],
  assessment: [
    { competency: 'diagnostic', prompt: 'Every long job is processed several times and then lands in the DLQ, but workers report success. Cause?', answer: 'The visibility timeout is shorter than processing time, so the message reappears and is received again; the late deletes fail.', why: 'Classic misconfiguration.' },
    { competency: 'predictive', prompt: 'Timeout 30. Received at 0, not deleted. Visible again at?', options: ['29', '30', '31', 'never'], answer: 1, why: 'At receive + timeout.' },
  ],
};
